import { Heart } from 'lucide-react';
import Parallax from '@/components/Parallax';
import Reveal from '@/components/Reveal';
import { couple } from '@/data/wedding';

export default function ThankYou() {
  return (
    <footer className="relative overflow-hidden bg-stone-900 px-6 pb-36 pt-28 text-center text-ivory-100">
      <Parallax speed={120} className="pointer-events-none absolute -left-24 -top-24 w-80">
        <img src="/floral-corner-clear.webp" alt="" className="w-full opacity-20" />
      </Parallax>
      <Parallax speed={-120} className="pointer-events-none absolute -bottom-24 -right-24 w-80">
        <img src="/floral-corner-clear.webp" alt="" className="w-full rotate-180 opacity-20" />
      </Parallax>
      <Reveal variant="zoom">
        <h2 className="font-script text-7xl text-ivory-50 sm:text-8xl">Thank you!</h2>
      </Reveal>
      <Reveal delay={150}>
        <p className="mt-4 text-xs uppercase tracking-[0.4em] text-ivory-300">Family &amp; friends</p>
      </Reveal>
      <Reveal delay={300} variant="zoom">
        <div className="mx-auto mt-12 flex h-24 w-24 items-center justify-center rounded-full border border-gold-400/60">
          <span className="gold-text font-script text-4xl">{couple.initials}</span>
        </div>
      </Reveal>
      <Reveal delay={450}>
        <p className="mt-10 flex items-center justify-center gap-2 text-sm text-ivory-300">
          Made to Love Ya <Heart className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
        </p>
      </Reveal>
    </footer>
  );
}
