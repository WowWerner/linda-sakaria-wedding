import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, MessageSquareText, Minus, Phone, Plus, Send } from 'lucide-react';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import { couple } from '@/data/wedding';
import { supabase } from '@/lib/supabase';
import { uuid } from '@/lib/uuid';
import { toMsisdn } from '../../../supabase/functions/_shared/sms';

type Props = { onWishPosted: () => void };
type SmsState = 'none' | 'sending' | 'sent';

type SavedReply = { id: string; name: string; phone: string; attending: boolean; guests: number };

const SMS_ENDPOINT = import.meta.env.VITE_SMS_ENDPOINT;

/** Temporary path: the Vercel function, which is given the reply itself (there is no database lookup). */
async function viaEndpoint(url: string, { name, phone, attending, guests }: SavedReply) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone, attending, guests }),
  });
  return res.ok ? ((await res.json()) as { status?: string }) : null;
}

/** Supabase path: the edge function looks the reply up by id, so the browser cannot choose who is texted. */
async function viaSupabase(id: string) {
  const { data, error } = await supabase.functions.invoke<{ status?: string }>('rsvp-sms', { body: { id } });
  return error ? null : data;
}

/** Asks for a confirmation text for a saved reply. Quietly gives up after 12s or on any error. */
async function requestText(reply: SavedReply): Promise<boolean> {
  const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 12_000));
  const call = SMS_ENDPOINT ? viaEndpoint(SMS_ENDPOINT, reply) : viaSupabase(reply.id);
  const res = await Promise.race([call, timeout]).catch(() => null);
  return res?.status === 'sent';
}

/** Tap-to-call for guests who would rather reply by phone. */
function PhoneReply() {
  return (
    <Reveal delay={150}>
      <div className="mx-auto mt-10 max-w-xl text-center">
        <p className="eyebrow">Rather reply by phone?</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[couple.bride, couple.groom].map((p) => (
            <a
              key={p.tel}
              href={`tel:${p.tel}`}
              className="group flex items-center justify-center gap-3 rounded-2xl border border-ivory-300 bg-ivory-50 px-5 py-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-sage-400 hover:shadow-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-100 text-sage-700 transition-colors group-hover:bg-sage-600 group-hover:text-white">
                <Phone className="h-4 w-4" />
              </span>
              <span className="text-left">
                <span className="block font-script text-2xl leading-none text-stone-800">{p.short}</span>
                <span className="mt-1 block text-sm tracking-wide text-stone-600">{p.phone}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </Reveal>
  );
}

export default function Rsvp({ onWishPosted }: Props) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [attending, setAttending] = useState<boolean | null>(null);
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const [sms, setSms] = useState<SmsState>('none');
  const [smsTo, setSmsTo] = useState('');

  const reset = () => {
    setStatus('idle');
    setName('');
    setPhone('');
    setMessage('');
    setAttending(null);
    setGuests(1);
    setSms('none');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please enter your name.');
    if (attending === null) return setError('Please let us know if you can attend.');
    const mobile = phone.trim();
    if (mobile && !toMsisdn(mobile)) return setError('Please check your mobile number, e.g. 081 234 5678.');
    setError('');
    setStatus('sending');

    const id = uuid();
    const { error: rsvpError } = await supabase.from('rsvps').insert({
      id,
      name: name.trim(),
      phone: phone.trim() || null,
      attending,
      guests: attending ? guests : 0,
    });
    if (rsvpError) {
      setStatus('idle');
      setError('We could not send your reply. Please try again.');
      return;
    }

    if (message.trim()) {
      const { error: wishError } = await supabase.from('wishes').insert({ name: name.trim(), message: message.trim() });
      if (!wishError) onWishPosted();
    }
    setStatus('sent');

    if (mobile) {
      setSmsTo(mobile);
      setSms('sending');
      const sent = await requestText({ id, name: name.trim(), phone: mobile, attending, guests: attending ? guests : 0 });
      setSms(sent ? 'sent' : 'none');
    }
  };

  if (status === 'sent') {
    return (
      <section id="rsvp" className="bg-white px-6 py-24 sm:py-32">
        <div className="mx-auto max-w-lg animate-tick rounded-[2rem] border border-ivory-300 bg-ivory-50 p-10 text-center shadow-xl">
          <CheckCircle2 className="mx-auto h-14 w-14 text-sage-500" strokeWidth={1.25} />
          <h2 className="mt-6 font-script text-5xl text-stone-800">Thank you, {name.trim().split(' ')[0]}</h2>
          <p className="mt-4 text-stone-600">
            {attending ? 'We can not wait to celebrate with you!' : 'You will be missed. Thank you for letting us know.'}
          </p>
          {sms !== 'none' && (
            <p className="mt-5 flex items-center justify-center gap-2 text-sm text-sage-700" role="status">
              {sms === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquareText className="h-4 w-4" />}
              {sms === 'sending' ? 'Sending you a confirmation text…' : `Confirmation text sent to ${smsTo}`}
            </p>
          )}
          <button type="button" className="btn-ghost mt-8" onClick={reset}>
            Send another reply
          </button>
        </div>
      </section>
    );
  }

  return (
    <section id="rsvp" className="bg-white px-6 py-24 sm:py-32">
      <SectionHeading eyebrow="Kindly reply" title="RSVP" subtitle="Please let us know if you can join us. Up to 2 guests per RSVP." />
      <Reveal variant="up">
        <form
          onSubmit={submit}
          className="mx-auto max-w-xl space-y-5 rounded-[2rem] border border-ivory-300 bg-ivory-50 p-6 shadow-[0_30px_60px_-40px_rgba(47,45,42,0.4)] sm:p-10"
        >
          <div>
            <label htmlFor="name" className="eyebrow mb-2 block">Full name</label>
            <input id="name" className="field" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label htmlFor="phone" className="eyebrow mb-2 block">Mobile number (optional)</label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              className="field"
              value={phone}
              maxLength={30}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081 000 0000"
              aria-describedby="phone-hint"
            />
            <p id="phone-hint" className="mt-1.5 text-xs text-stone-500">
              We will text you a confirmation of your reply.
            </p>
          </div>

          <fieldset>
            <legend className="eyebrow mb-2 block">Will you attend?</legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                { v: true, label: 'Joyfully accept' },
                { v: false, label: 'Regretfully decline' },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  onClick={() => setAttending(o.v)}
                  className={`rounded-xl border px-4 py-3 text-sm transition-all duration-300 ${
                    attending === o.v
                      ? 'scale-[1.02] border-sage-600 bg-sage-600 text-white shadow-md'
                      : 'border-ivory-400 bg-white/70 text-stone-700 hover:border-sage-400'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className={`grid transition-all duration-500 ${attending ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className="overflow-hidden">
              <p className="eyebrow mb-2">Number of guests</p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  aria-label="Fewer guests"
                  onClick={() => setGuests((g) => Math.max(1, g - 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-ivory-400 bg-white transition hover:border-stone-700"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span key={guests} className="w-8 animate-tick text-center font-serif text-3xl text-stone-800">{guests}</span>
                <button
                  type="button"
                  aria-label="More guests"
                  onClick={() => setGuests((g) => Math.min(2, g + 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-ivory-400 bg-white transition hover:border-stone-700"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="message" className="eyebrow mb-2 block">A wish for the couple (optional)</label>
            <textarea
              id="message"
              rows={4}
              maxLength={600}
              className="field resize-none"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share your love and blessings..."
            />
          </div>

          {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

          <button type="submit" disabled={status === 'sending'} className="btn-primary w-full">
            {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {status === 'sending' ? 'Sending' : 'Send RSVP'}
          </button>
        </form>
      </Reveal>
      <PhoneReply />
    </section>
  );
}
