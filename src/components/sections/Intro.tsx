import { Heart } from 'lucide-react';
import Parallax from '@/components/Parallax';
import Reveal from '@/components/Reveal';
import { couple } from '@/data/wedding';

export default function Intro() {
  return (
    <section id="intro" className="relative overflow-hidden px-6 py-24 sm:py-32">
      <Parallax speed={140} className="pointer-events-none absolute -right-20 -top-10 w-72 sm:w-96">
        <img src="/floral-corner-clear.webp" alt="" className="w-full rotate-90 opacity-60" />
      </Parallax>
      <Parallax speed={-90} className="pointer-events-none absolute -bottom-16 -left-24 w-56 sm:w-72">
        <img src="/floral-corner-clear.webp" alt="" className="w-full -rotate-90 opacity-40" />
      </Parallax>
      <div className="relative mx-auto max-w-2xl text-center">
        <Reveal>
          <p className="eyebrow">As we exchange our vows and begin a beautiful new chapter of love, commitment and togetherness</p>
        </Reveal>
        <Reveal delay={150}>
          <h2 className="mt-4 font-script text-6xl text-stone-800 sm:text-7xl">
            {couple.bride.short}
            <span className="amp text-gold-500">&amp;</span> {couple.groom.short}
          </h2>
        </Reveal>

        <Reveal variant="zoom" delay={300} className="my-14 flex justify-center">
          <div className="relative flex h-40 w-40 items-center justify-center">
            <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-spinSlow text-gold-500">
              <defs>
                <path id="ring" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" />
              </defs>
              <text className="fill-current font-sans text-[11px] uppercase tracking-[0.42em]">
                <textPath href="#ring">Linda  &amp; Sakaria &bull; 30 July 2027 &bull;</textPath>
              </text>
            </svg>
            <div className="flex h-24 w-24 items-center justify-center rounded-full border border-gold-400 bg-ivory-50 shadow-inner">
              <span className="font-script text-4xl text-stone-800">{couple.initials}</span>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <p className="flex items-center justify-center gap-2 font-serif text-2xl italic text-sage-700">
            <Heart className="h-4 w-4 fill-sage-500 text-sage-500" /> We've found love
          </p>
        </Reveal>
        <Reveal delay={150} variant="flip">
          <blockquote className="mx-auto mt-6 max-w-lg font-serif text-2xl leading-snug text-stone-700 sm:text-3xl">
            &ldquo;He who finds a wife finds a good thing, and obtains favour from the Lord.&rdquo;
          </blockquote>
        </Reveal>
        <Reveal delay={300}>
          <p className="mt-5 text-xs uppercase tracking-[0.35em] text-gold-600">Proverbs 18:22</p>
        </Reveal>
      </div>
    </section>
  );
}
