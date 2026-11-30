import { useEffect, useRef } from 'react';

/** Hairline of gold across the top that fills as the guest reads down the invitation. */
export default function ScrollProgress({ visible }: { visible: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      el.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div aria-hidden className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] transition-opacity duration-700 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      <div
        ref={ref}
        className="h-full origin-left bg-gradient-to-r from-gold-600 via-gold-300 to-gold-500 shadow-[0_0_8px_rgba(225,203,152,0.8)]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
