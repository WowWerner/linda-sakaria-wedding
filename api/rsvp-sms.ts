/**
 * TEMPORARY RSVP texts on Vercel, until the Supabase `rsvp-sms` edge function is set up.
 *
 * The site calls this only after the RSVP has been saved. Keys stay on Vercel (environment variables):
 *   SMSPORTAL_CLIENT_ID, SMSPORTAL_API_SECRET   required
 *   SMSPORTAL_SENDER_ID                         optional, max 11 chars, approved by SMSPortal
 *   SMSPORTAL_TEST_MODE=true                    optional: SMSPortal checks the send but texts nobody
 * and the site is pointed here with VITE_SMS_ENDPOINT=/api/rsvp-sms.
 *
 * Without a database these limits live in memory, so they reset when Vercel recycles the function.
 * That is fine for a short demo; the Supabase version stores them properly. The message is always the
 * fixed RSVP template, so this can't be used to send arbitrary texts.
 */
import { readSendResult, rsvpText, toMsisdn } from '../supabase/functions/_shared/sms.js';

const SEND_URL = 'https://rest.smsportal.com/v3/BulkMessages';
const HOUR = 3_600_000;
const LIMITS = { perIpPerHour: 4, perNumberPerDay: 1, totalPerHour: 40 };

const lastTextTo = new Map<string, number>();
const sendsByIp = new Map<string, number[]>();
let sends: number[] = [];

const json = (body: Record<string, unknown>, status = 200) => Response.json(body, { status });

type Reply = { name: string; phone: string; attending: boolean; guests: number };

function parseReply(body: unknown): Reply | null {
  if (!body || typeof body !== 'object') return null;
  const { name, phone, attending, guests } = body as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length < 1 || name.length > 120) return null;
  if (typeof phone !== 'string' || phone.length > 30) return null;
  if (typeof attending !== 'boolean') return null;
  if (typeof guests !== 'number' || !Number.isInteger(guests) || guests < 0 || guests > 2) return null;
  return { name, phone, attending, guests };
}

function limited(ip: string, to: string, now: number): string | null {
  sends = sends.filter((t) => now - t < HOUR);
  const fromIp = (sendsByIp.get(ip) ?? []).filter((t) => now - t < HOUR);
  sendsByIp.set(ip, fromIp);
  const last = lastTextTo.get(to);
  if (last && now - last < 24 * HOUR) return 'already texted this number today';
  if (fromIp.length >= LIMITS.perIpPerHour) return 'too many from this device';
  if (sends.length >= LIMITS.totalPerHour) return 'hourly limit reached';
  return null;
}

function record(ip: string, to: string, now: number) {
  sends = [...sends, now];
  sendsByIp.set(ip, [...(sendsByIp.get(ip) ?? []), now]);
  lastTextTo.set(to, now);
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return json({ error: 'Forbidden' }, 403);

  const clientId = process.env.SMSPORTAL_CLIENT_ID;
  const secret = process.env.SMSPORTAL_API_SECRET;
  if (!clientId || !secret) return json({ status: 'skipped' });

  const reply = parseReply(await request.json().catch(() => null));
  if (!reply) return json({ error: 'Invalid request' }, 400);
  const to = toMsisdn(reply.phone);
  if (!to) return json({ status: 'skipped' });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const why = limited(ip, to, now);
  if (why) {
    console.error('rsvp-sms (vercel): skipped,', why);
    return json({ status: 'skipped' });
  }
  record(ip, to, now);

  const testMode = process.env.SMSPORTAL_TEST_MODE === 'true';
  const senderId = process.env.SMSPORTAL_SENDER_ID?.trim();
  try {
    const res = await fetch(SEND_URL, {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`${clientId}:${secret}`)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sendOptions: { testMode, ...(senderId ? { senderId: senderId.slice(0, 11) } : {}) },
        messages: [{ destination: to, content: rsvpText(reply) }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = readSendResult(res.status, await res.json().catch(() => null), testMode);
    if (!result.ok) {
      console.error('rsvp-sms (vercel): SMSPortal refused:', result.error);
      return json({ status: 'failed' });
    }
    return json({ status: 'sent' });
  } catch (err) {
    console.error('rsvp-sms (vercel): send failed:', err instanceof Error ? err.message : err);
    return json({ status: 'failed' });
  }
}
