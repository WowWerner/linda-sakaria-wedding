import { useEffect, useState } from 'react';
import Parallax from '@/components/Parallax';
import Reveal from '@/components/Reveal';
import { weddingDate } from '@/data/wedding';

const getRemaining = () => {
  const diff = Math.max(0, weddingDate.getTime() - Date.now());
  return {
    Days: Math.floor(diff / 86400000),
    Hours: Math.floor((diff / 3600000) % 24),
    Minutes: Math.floor((diff / 60000) % 60),
    Seconds: Math.floor((diff / 1000) % 60),
  };
};

export default function Countdown() {
  const [time, setTime] = useState(getRemaining);

  useEffect(() => {
    const id = window.setInterval(() => setTime(getRemaining()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="relative overflow-hidden bg-navy-700 px-6 py-24 text-ivory-50 sm:py-28">
      <Parallax speed={180} className="absolute -inset-y-24 inset-x-0">
        <div
          className="h-[calc(100%+12rem)] opacity-30"
          style={{ background: 'radial-gradient(circle at 20% 20%, #5b7396, transparent 45%), radial-gradient(circle at 80% 80%, #76906b, transparent 45%)' }}
        />
      </Parallax>
      <div className="relative mx-auto max-w-3xl text-center">
        <Reveal>
          <p className="eyebrow !text-ivory-300">Until we say I do</p>
        </Reveal>
        <Reveal delay={100}>
          <h2 className="mt-3 font-script text-6xl">Counting down</h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-4 gap-3 sm:gap-6">
          {Object.entries(time).map(([label, value], i) => (
            <Reveal key={label} variant="zoom" delay={150 + i * 120}>
              <div className="rounded-2xl border border-white/15 bg-white/5 px-2 py-5 backdrop-blur-sm sm:py-7" style={{ perspective: 400 }}>
                <span key={value} className="block animate-tick font-serif text-4xl tabular-nums sm:text-6xl">
                  {String(value).padStart(2, '0')}
                </span>
                <span className="mt-2 block text-[10px] uppercase tracking-[0.3em] text-ivory-300 sm:text-xs">{label}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
