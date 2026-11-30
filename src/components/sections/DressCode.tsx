import { useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import { dressCode } from '@/data/wedding';

const query = (name: string) => encodeURIComponent(`${name} colour wedding guest outfit ideas`);

export default function DressCode() {
  const [active, setActive] = useState<string | null>(null);

  return (
    <section className="px-6 py-24 sm:py-28">
      <SectionHeading
        eyebrow="What to wear"
        title="Dress code"
        subtitle="We'd love to see you in these colours. The palette is just for inspiration, so wear what makes you feel your best."
      />
      <Reveal>
        <p className="mb-10 text-center text-xs uppercase tracking-[0.3em] text-gold-600">Tap a colour for outfit ideas</p>
      </Reveal>
      <div className="mx-auto grid max-w-3xl gap-12 md:grid-cols-2">
        {dressCode.map((group) => (
          <div key={group.day} className="text-center">
            <Reveal>
              <h3 className="font-script text-4xl text-stone-800">{group.day}</h3>
            </Reveal>
            <ul className="mt-6 flex flex-wrap justify-center gap-5">
              {group.colours.map((c, i) => {
                const id = `${group.day}-${c.name}`;
                const isActive = active === id;
                return (
                  <Reveal as="li" key={id} variant="zoom" delay={i * 100} className="relative">
                    <button type="button" onClick={() => setActive(isActive ? null : id)} className="group flex flex-col items-center gap-2" aria-expanded={isActive}>
                      <span
                        className={`block h-16 w-16 rounded-full border border-stone-300 shadow-inner ring-offset-4 ring-offset-ivory-50 transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 ${
                          isActive ? 'ring-2 ring-gold-500' : ''
                        }`}
                        style={{ background: c.hex }}
                      />
                      <span className="text-xs uppercase tracking-[0.15em] text-stone-600">{c.name}</span>
                    </button>
                    {isActive && (
                      <div className="absolute left-1/2 top-full z-10 mt-3 w-44 -translate-x-1/2 rounded-xl border border-ivory-300 bg-white p-3 text-left shadow-xl">
                        <button type="button" aria-label="Close" onClick={() => setActive(null)} className="absolute right-2 top-2 text-stone-400 hover:text-stone-700">
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-stone-500">Ideas for {c.name}</p>
                        <a className="flex items-center gap-2 py-1 text-sm text-stone-700 hover:text-sage-700" target="_blank" rel="noreferrer" href={`https://www.pinterest.com/search/pins/?q=${query(c.name)}`}>
                          <ExternalLink className="h-3.5 w-3.5" /> Pinterest
                        </a>
                        <a className="flex items-center gap-2 py-1 text-sm text-stone-700 hover:text-sage-700" target="_blank" rel="noreferrer" href={`https://www.google.com/search?tbm=isch&q=${query(c.name)}`}>
                          <ExternalLink className="h-3.5 w-3.5" /> Google
                        </a>
                      </div>
                    )}
                  </Reveal>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
