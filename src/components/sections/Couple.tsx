import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import TiltCard from '@/components/TiltCard';
import { couple } from '@/data/wedding';

const people = [
  { role: 'The Bride', ...couple.bride },
  { role: 'The Groom', ...couple.groom },
];

export default function Couple() {
  return (
    <section id="couple" className="bg-white px-5 py-24 sm:px-6 sm:py-32">
      <SectionHeading eyebrow="Two hearts, one love" title="The Bride & Groom" />

      <Reveal variant="zoom" className="mx-auto max-w-4xl">
        <TiltCard strength={0.45}>
          <article className="couple-card">
            <span aria-hidden className="couple-divider" />
            <span aria-hidden className="couple-amp">
              &amp;
            </span>
            {people.map((p) => (
              <div key={p.short} className="couple-half">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border border-gold-300 bg-ivory-50 shadow-[inset_0_2px_6px_rgba(184,149,75,0.12)] sm:h-32 sm:w-32">
                  <span className="font-script text-6xl text-stone-800">{p.short[0]}</span>
                </div>
                <p className="eyebrow mt-7">{p.role}</p>
                <h3 className="mt-2 font-script text-5xl text-stone-800 sm:text-6xl">{p.short}</h3>
                <p className="mt-3 max-w-[16rem] font-serif text-lg leading-snug text-stone-500">{p.full}</p>
              </div>
            ))}
          </article>
        </TiltCard>
      </Reveal>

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
