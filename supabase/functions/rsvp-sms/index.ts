/**
 * rsvp-sms: texts a guest a confirmation through SMSPortal right after they RSVP.
 *
 * The browser sends only the new reply's id (a random UUID it generated). This function looks the
 * reply up with the service role, so guests can never choose who gets texted or what it says.
 *
 * Abuse limits: the reply must be under 15 minutes old, each reply is texted at most once, the same
 * number at most once a day, and no more than 60 texts an hour in total.
 *
 * Secrets (supabase secrets set ...):
 *   SMSPORTAL_CLIENT_ID, SMSPORTAL_API_SECRET  required (SMSPortal → API keys, REST)
 *   SMSPORTAL_SENDER_ID                        optional, max 11 chars, must be approved by SMSPortal
 *   SMSPORTAL_TEST_MODE=true                   optional, validates with SMSPortal without sending
 */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.57.4';
import { readSendResult, rsvpText, toMsisdn } from '../_shared/sms.ts';

const SEND_URL = 'https://rest.smsportal.com/v3/BulkMessages';
const FRESH_MS = 15 * 60_000;
const PER_HOUR_LIMIT = 60;
const DAY_MS = 24 * 3_600_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

type Rsvp = {
  id: string;
  name: string;
  phone: string | null;
  attending: boolean;
  guests: number;
  created_at: string;
  sms_status: string | null;
};

async function mark(db: SupabaseClient, id: string, fields: Record<string, unknown>) {
  const { error } = await db.from('rsvps').update(fields).eq('id', id);
  if (error) console.error('rsvp-sms: could not update rsvp', id, error.message);
}

async function sendSms(to: string, content: string, customerId: string) {
  const clientId = Deno.env.get('SMSPORTAL_CLIENT_ID') ?? '';
  const secret = Deno.env.get('SMSPORTAL_API_SECRET') ?? '';
  const senderId = Deno.env.get('SMSPORTAL_SENDER_ID')?.trim();
  const testMode = Deno.env.get('SMSPORTAL_TEST_MODE') === 'true';
  try {
    const res = await fetch(SEND_URL, {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`${clientId}:${secret}`)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sendOptions: { testMode, ...(senderId ? { senderId: senderId.slice(0, 11) } : {}) },
        messages: [{ destination: to, content, customerId }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await res.json().catch(() => null);
    return readSendResult(res.status, body, testMode);
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Network error' };
  }
}

/** True when this number was already texted today, or the hourly cap is reached. */
async function overLimit(db: SupabaseClient, to: string): Promise<string | null> {
  const since = new Date(Date.now() - DAY_MS).toISOString();
  const { data, error } = await db.from('rsvps').select('phone, sms_sent_at').eq('sms_status', 'sent').gte('sms_sent_at', since);
  if (error) return 'limit check failed';
  const rows = (data ?? []) as { phone: string | null; sms_sent_at: string }[];
  if (rows.some((r) => r.phone && toMsisdn(r.phone) === to)) return 'already texted this number today';
  const hourAgo = Date.now() - 3_600_000;
  if (rows.filter((r) => Date.parse(r.sms_sent_at) > hourAgo).length >= PER_HOUR_LIMIT) return 'hourly limit reached';
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  let id: unknown;
  try {
    ({ id } = await req.json());
  } catch {
    return reply({ error: 'Invalid request' }, 400);
  }
  if (typeof id !== 'string' || !UUID.test(id)) return reply({ error: 'Invalid request' }, 400);

  const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
    auth: { persistSession: false },
  });

  const { data, error } = await db
    .from('rsvps')
    .select('id, name, phone, attending, guests, created_at, sms_status')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('rsvp-sms: lookup failed', error.message);
    return reply({ error: 'Try again later' }, 500);
  }
  const rsvp = data as Rsvp | null;
  if (!rsvp) return reply({ error: 'Not found' }, 404);
  if (rsvp.sms_status) return reply({ status: rsvp.sms_status === 'sending' ? 'sent' : rsvp.sms_status });
  if (Date.now() - Date.parse(rsvp.created_at) > FRESH_MS) return reply({ error: 'Too late' }, 410);

  if (!Deno.env.get('SMSPORTAL_CLIENT_ID') || !Deno.env.get('SMSPORTAL_API_SECRET')) {
    await mark(db, id, { sms_status: 'skipped', sms_error: 'SMSPortal is not configured' });
    return reply({ status: 'skipped' });
  }

  const to = rsvp.phone ? toMsisdn(rsvp.phone) : null;
  if (!to) {
    await mark(db, id, { sms_status: 'skipped', sms_error: rsvp.phone ? 'not a mobile number' : 'no phone' });
    return reply({ status: 'skipped' });
  }

  const limited = await overLimit(db, to);
  if (limited) {
    await mark(db, id, { sms_status: 'skipped', sms_error: limited });
    return reply({ status: 'skipped' });
  }

  // Claim the reply before sending so two calls can never text twice.
  const { data: claimed } = await db.from('rsvps').update({ sms_status: 'sending' }).eq('id', id).is('sms_status', null).select('id');
  if (!claimed?.length) return reply({ status: 'sent' });

  const result = await sendSms(to, rsvpText(rsvp), id);
  if (!result.ok) {
    console.error('rsvp-sms: SMSPortal refused', id, result.error);
    await mark(db, id, { sms_status: 'failed', sms_error: result.error.slice(0, 500) });
    return reply({ status: 'failed' });
  }
  await mark(db, id, { sms_status: 'sent', sms_sent_at: new Date().toISOString(), sms_error: null });
  return reply({ status: 'sent' });
});
