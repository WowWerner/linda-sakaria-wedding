/**
 * Shared by the RSVP form (to check the number before sending) and the `rsvp-sms` edge function.
 * Plain TypeScript with no imports, so it runs in the browser, in Deno and in the unit tests.
 */

/** Keep in step with src/data/wedding.ts. */
export const WEDDING = {
  couple: 'Linda & Sakaria',
  when: 'Fri 30 Jul 2027, 10H00',
  where: 'Okahao ELCIN Church',
};

const HOME_COUNTRY = '264'; // Namibia

/**
 * Turns what a guest types into the international digits SMSPortal expects (E.164 without "+").
 * Local Namibian numbers are assumed: "081 234 5678" → "264812345678". Namibian numbers must be
 * mobiles (08x), since landlines cannot receive texts. Returns null when it cannot be a real mobile.
 */
export function toMsisdn(input: string): string | null {
  const compact = input.trim().replace(/[\s\-().]/g, '');
  if (!/^\+?\d+$/.test(compact)) return null;

  let digits: string;
  if (compact.startsWith('+')) digits = compact.slice(1);
  else if (compact.startsWith('00')) digits = compact.slice(2);
  else if (compact.startsWith('0')) digits = HOME_COUNTRY + compact.slice(1);
  else if (compact.length === 9) digits = HOME_COUNTRY + compact;
  else digits = compact;

  if (digits.length < 10 || digits.length > 15) return null;
  if (digits.startsWith(HOME_COUNTRY) && (digits.length !== 12 || digits[3] !== '8')) return null;
  return digits;
}

/** First name in plain characters, so the message stays a single 160-character SMS. */
function firstName(name: string) {
  const first = name.trim().split(/\s+/)[0] ?? '';
  const plain = first
    .normalize('NFKD')
    .replace(/[^A-Za-z'-]/g, '')
    .slice(0, 20);
  return plain || 'there';
}

export type RsvpForText = { name: string; attending: boolean; guests: number };

export function rsvpText({ name, attending, guests }: RsvpForText): string {
  const who = firstName(name);
  if (!attending) {
    return `Hi ${who}, thank you for letting us know. You will be missed! With love, ${WEDDING.couple}`;
  }
  const seats = guests === 1 ? '1 seat' : `${guests} seats`;
  return `Hi ${who}! Your RSVP for ${WEDDING.couple}'s wedding is in: ${seats} for you, ${WEDDING.when}, ${WEDDING.where}. See you there!`;
}

type Fault = { status?: string; errorMessage?: string };
type SendBody = {
  messages?: number;
  errorReport?: { faults?: Fault[] };
  errors?: { errorMessage?: string; errorCode?: string }[];
  sendResponse?: SendBody;
};

const brief = (v: unknown) => {
  try {
    return JSON.stringify(v).slice(0, 300);
  } catch {
    return String(v).slice(0, 300);
  }
};

/**
 * SMSPortal can answer HTTP 200 and still reject the number (it reports that in errorReport.faults),
 * so success means: no HTTP error, no faults, no errors, and at least one message queued.
 */
export function readSendResult(status: number, body: unknown, testMode: boolean): { ok: true } | { ok: false; error: string } {
  if (status >= 400) return { ok: false, error: `HTTP ${status}: ${brief(body)}` };
  const top = (body ?? {}) as SendBody;
  const res = top.sendResponse ?? top;
  const fault = res.errorReport?.faults?.[0];
  if (fault) return { ok: false, error: `${fault.status ?? ''} ${fault.errorMessage ?? ''}`.trim() || 'Rejected' };
  const err = top.errors?.[0];
  if (err) return { ok: false, error: err.errorCode ?? err.errorMessage ?? 'Error' };
  if (!testMode && typeof res.messages === 'number' && res.messages < 1) return { ok: false, error: 'No message was queued' };
  return { ok: true };
}
