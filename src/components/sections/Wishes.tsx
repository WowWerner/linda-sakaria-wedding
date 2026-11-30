import { useEffect, useState } from 'react';
import { Quote } from 'lucide-react';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import { supabase } from '@/lib/supabase';

type Wish = { id: string; name: string; message: string; created_at: string };

export default function Wishes({ refreshKey }: { refreshKey: number }) {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    supabase
      .from('wishes')
      .select('id, name, message, created_at')
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !Array.isArray(data)) return setState('error');
        setWishes(data as Wish[]);
        setState('ready');
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <section className="bg-sage-100/50 px-6 py-24 sm:py-28">
      <SectionHeading eyebrow="Love notes" title="Recent wishes" />
      <div className="mx-auto max-w-5xl">
        {state === 'loading' && <p className="text-center text-stone-500">Loading wishes...</p>}
        {state === 'error' && <p className="text-center text-rose-700">We could not load the wishes right now.</p>}
        {state === 'ready' && wishes.length === 0 && (
          <p className="text-center font-serif text-xl italic text-stone-500">No wishes yet. Be the first to write one above.</p>
        )}
        {state === 'ready' && wishes.length > 0 && (
          <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-6 [scrollbar-width:thin]">
            {wishes.map((w, i) => (
              <Reveal key={w.id} variant="right" delay={Math.min(i, 4) * 120} className="w-[85%] shrink-0 snap-center sm:w-80">
                <article className="h-full rounded-3xl bg-ivory-50 p-7 shadow-sm transition-transform duration-500 hover:-translate-y-1 hover:shadow-lg">
                  <Quote className="h-6 w-6 text-gold-400" />
                  <p className="mt-4 whitespace-pre-line font-serif text-lg leading-relaxed text-stone-700">{w.message}</p>
                  <p className="mt-6 text-xs uppercase tracking-[0.25em] text-sage-700">{w.name}</p>
                  <p className="mt-1 text-xs text-stone-400">
                    {new Date(w.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
