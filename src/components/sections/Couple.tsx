import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import TiltCard from '@/components/TiltCard';
import { couple } from '@/data/wedding';

const people = [
  { role: 'The Bride', ...couple.bride, variant: 'left' as const },
  { role: 'The Groom', ...couple.groom, variant: 'right' as const },
];

export default function Couple() {
  return (
    <section id="couple" className="bg-white px-6 py-24 sm:py-32">
      <SectionHeading eyebrow="Two hearts, one love" title="The Bride & Groom" />
      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-[1fr_auto_1fr] md:items-center">
        {people.map((p, i) => (
          <div key={p.short} className="contents">
            {i === 1 && (
              <Reveal variant="zoom">
                <p className="text-center font-script text-6xl text-gold-500">&amp;</p>
              </Reveal>
            )}
            <Reveal variant={p.variant}>
              <TiltCard>
                <article className="group relative overflow-hidden rounded-[2rem] border border-ivory-300 bg-ivory-100 p-10 text-center transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(47,45,42,0.35)]">
                  <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border border-gold-300 bg-ivory-50 transition-transform duration-700 group-hover:scale-105">
                    <span className="font-script text-6xl text-stone-800">{p.short[0]}</span>
                  </div>
                  <p className="eyebrow mt-8">{p.role}</p>
                  <h3 className="mt-2 font-script text-5xl text-stone-800">{p.short}</h3>
                  <p className="mt-3 font-serif text-lg text-stone-500">{p.full}</p>
                </article>
              </TiltCard>
            </Reveal>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-20 max-w-xl text-center">
        <Reveal>
          <p className="font-script text-4xl text-sage-700">With love,</p>
        </Reveal>
        <Reveal delay={150}>
          <p className="mt-4 font-serif text-2xl leading-snug text-stone-700">
            Joyfully request the pleasure of your company on our wedding day.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
