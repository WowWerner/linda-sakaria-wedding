import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import WaxSeal from '@/components/envelope/WaxSeal';
import { couple } from '@/data/wedding';
import '@/styles/envelope.css';

type Phase = 'sealed' | 'glowing' | 'open' | 'out';

const order: Phase[] = ['sealed', 'glowing', 'open', 'out'];

const clampHalf = (v: number) => Math.max(-0.5, Math.min(0.5, v));

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const buzz = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Some browsers throw when vibration is blocked; haptics are optional.
  }
};

/*
 * The top flap is two hinged paper segments so it can curl: the base hinges on the envelope's
 * top edge, the tip hinges on the fold line at FOLD% and lags/overshoots the base.
 * Inside faces are pre-flipped (rotateX 180deg about their centre), so their clip-paths use y' = 100 - y.
 */
const FOLD = 30;
const TIP = 52;
const foldX = (y: number) => (50 * y) / TIP;
const BASE_FRONT = `polygon(0% 0%, 100% 0%, ${100 - foldX(FOLD + 0.4)}% ${FOLD + 0.4}%, ${foldX(FOLD + 0.4)}% ${FOLD + 0.4}%)`;
const TIP_FRONT = `polygon(${foldX(FOLD)}% ${FOLD}%, ${100 - foldX(FOLD)}% ${FOLD}%, 50% ${TIP}%)`;
const BASE_INSIDE = `polygon(0% 100%, 100% 100%, ${100 - foldX(FOLD + 0.4)}% ${100 - FOLD - 0.4}%, ${foldX(FOLD + 0.4)}% ${100 - FOLD - 0.4}%)`;
const TIP_INSIDE = `polygon(${foldX(FOLD)}% ${100 - FOLD}%, ${100 - foldX(FOLD)}% ${100 - FOLD}%, 50% ${100 - TIP}%)`;
const f = (n: number) => n.toFixed(2);

/** Gold foil for the seams: banded metal that repeats along each line, plus a travelling glint. */
function FoilDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <linearGradient id="env-foil" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="16" y2="9" spreadMethod="reflect">
          <stop offset="0" stopColor="#6f521d" />
          <stop offset="0.28" stopColor="#c9a352" />
          <stop offset="0.48" stopColor="#fff3c9" />
          <stop offset="0.62" stopColor="#d6b062" />
          <stop offset="1" stopColor="#8f7034" />
        </linearGradient>
        <linearGradient id="env-glint" gradientUnits="userSpaceOnUse" x1="-30" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fffdf2" stopOpacity="1" />
          <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
          <animateTransform attributeName="gradientTransform" type="translate" values="-10 0; 140 0; 140 0" keyTimes="0; 0.55; 1" dur="5.5s" repeatCount="indefinite" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Seam({ lines, gold = true }: { lines: string[]; gold?: boolean }) {
  return (
    <svg className="env-seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {lines.map((points) => (
        <g key={points}>
          <polyline className="seam-shade" points={points} transform="translate(0 0.22)" />
          <polyline className="seam-edge" points={points} transform="translate(0 -0.1)" />
          {gold && (
            <>
              <polyline className="seam-gold" points={points} />
              <polyline className="seam-spec" points={points} transform="translate(0 -0.12)" />
              <polyline className="seam-glint" points={points} />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function EnvelopeStage({ onReady }: { onReady: () => void }) {
  const [phase, setPhase] = useState<Phase>('sealed');
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const settled = phase === 'out';
  // Phones open the card with a timed animation once scrolling starts (see .is-touch in envelope.css).
  const [touch, setTouch] = useState(false);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse) and (max-width: 767px)');
    const sync = () => setTouch(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !touch) return;
    const onScroll = () => setFull(window.scrollY - stage.offsetTop > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [touch]);

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    const pending = timers.current;
    return () => pending.forEach(window.clearTimeout);
  }, []);

  // Fallback for browsers without scroll-driven animations (see envelope.css): set --p from the scroll
  // position, linearly, so the card grows evenly with the finger.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || touch || CSS.supports?.('animation-timeline: view()')) return;
    const sticky = stage.firstElementChild as HTMLElement | null;
    let frame = 0;
    let last = '';
    const update = () => {
      frame = 0;
      // Measure against the sticky stage, not window.innerHeight: on phones innerHeight changes as
      // the address bar slides in and out.
      const distance = Math.max(1, stage.offsetHeight - (sticky?.offsetHeight ?? window.innerHeight));
      const p = Math.min(1, Math.max(0, (window.scrollY - stage.offsetTop) / distance)).toFixed(4);
      if (p === last) return;
      last = p;
      stage.style.setProperty('--p', p);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    const onResize = () => {
      last = '';
      onScroll();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [touch]);

  // Tilt + light. Before the card is out the envelope sways and follows the pointer or the phone's
  // motion sensor. Once it is out: on phones the light eases to rest and the loop stops (sensor noise
  // would otherwise restyle the whole card every frame while the guest scrolls); with a mouse it only
  // runs while the pointer moves. Pauses when off-screen.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || prefersReducedMotion()) return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let raf = 0;
    let inView = true;
    let interactive = false;
    const target = { x: 0, y: 0 };
    const current = {
      x: parseFloat(stage.style.getPropertyValue('--tx')) || 0,
      y: parseFloat(stage.style.getPropertyValue('--ty')) || 0,
    };
    const start = performance.now();

    const tick = (now: number) => {
      raf = 0;
      if (!interactive && !settled) {
        const t = (now - start) / 1000;
        target.x = Math.sin(t * 0.6) * 0.22;
        target.y = Math.cos(t * 0.45) * 0.16;
      }
      current.x += (target.x - current.x) * 0.06;
      current.y += (target.y - current.y) * 0.06;
      stage.style.setProperty('--tx', current.x.toFixed(4));
      stage.style.setProperty('--ty', current.y.toFixed(4));
      const resting = settled && Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001;
      if (!resting && inView && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (settled && e.pointerType !== 'mouse') return;
      interactive = true;
      target.x = e.clientX / window.innerWidth - 0.5;
      target.y = e.clientY / window.innerHeight - 0.5;
      wake();
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (settled || e.gamma == null || e.beta == null) return;
      interactive = true;
      target.x = clampHalf(e.gamma / 40);
      target.y = clampHalf((e.beta - 50) / 40);
    };
    if (settled && coarse) {
      target.x = 0;
      target.y = 0;
    }
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      wake();
    });

    io.observe(stage);
    wake();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('deviceorientation', onOrient);
    document.addEventListener('visibilitychange', wake);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onOrient);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [settled]);

  const open = () => {
    if (phase !== 'sealed') return;
    buzz(8);
    setPhase('glowing');
    const at = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
    at(() => {
      setPhase('open');
      buzz([16, 40, 10]);
    }, 1100);
    at(() => setPhase('out'), 2500);
    at(onReady, 3900);
  };

  const reached = (p: Phase) => order.indexOf(phase) >= order.indexOf(p);

  return (
    <section
      id="home"
      ref={stageRef}
      className={`stage ${reached('glowing') ? 'is-glowing' : ''} ${reached('open') ? 'is-open' : ''} ${reached('out') ? 'is-out' : ''} ${
        touch ? 'is-touch' : ''
      } ${touch && full ? 'is-full' : ''}`}
    >
      <div className="stage-sticky">
        <FoilDefs />
        <div className="env-rig">
          <div className="env-piece env-back" />
          <div className="env-piece env-light" aria-hidden>
            <div className="env-light-core" />
            <div className="env-light-rays" />
          </div>

          <article className="inv-card">
            <img src="/floral-corner-clear.webp" alt="" aria-hidden className="pointer-events-none absolute -left-4 -top-4 w-[50%] max-w-[360px]" />
            <img src="/floral-corner-clear.webp" alt="" aria-hidden className="pointer-events-none absolute -bottom-4 -right-4 w-[50%] max-w-[360px] rotate-180" />
            <div className="inv-frame" aria-hidden />
            <div className="inv-frame inner" aria-hidden />
            <div className="inv-sheen" aria-hidden />
            <div className="inv-foil" aria-hidden />

            {/* Laid out once at the starting card size and zoomed as the card grows, so the text never re-wraps mid-scroll. */}
            <div className="inv-content">
              <div className="flex h-full flex-col items-center justify-between px-8 py-[9%] text-center">
                <div className="flex flex-col items-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/70">
                    <span className="font-script text-2xl text-stone-800">{couple.initials}</span>
                  </span>
                  <p className="eyebrow mt-4">Dear family and friends</p>
                </div>

                <div className="flex flex-col items-center">
                  <p className="font-serif text-lg italic text-stone-500 sm:text-xl">With grateful hearts and the blessing of our families, we joyfully invite you to celebrate the beginning of our forever.

Together with our families, we invite you to witness the union of
</p>
                  <p className="eyebrow mt-2">invite you to the wedding of</p>
                  <h1 className="mt-4 font-script leading-[1.05] text-stone-800" style={{ fontSize: 'clamp(3.25rem, 9vw, 6.5rem)' }}>
                    {couple.bride.short}
                    <span className="amp block text-[0.5em] text-gold-500">&amp;</span>
                    {couple.groom.short}
                  </h1>
                  <div className="mt-5 flex items-center gap-4">
                    <span className="hidden h-px w-10 bg-gold-400 sm:block" />
                    <p className="whitespace-nowrap font-serif text-lg tracking-[0.3em] text-stone-700 sm:text-2xl sm:tracking-[0.35em]">30 &bull; 07 &bull; 2027</p>
                    <span className="hidden h-px w-10 bg-gold-400 sm:block" />
                  </div>
                  <p className="mt-3 whitespace-nowrap text-[10px] uppercase tracking-[0.2em] text-stone-500 sm:text-[11px] sm:tracking-[0.25em]">
                    Okahao ELCIN Church &middot; 10H00 AM
                  </p>
                </div>

                <a href="#intro" aria-label="Scroll to the invitation" className="flex flex-col items-center gap-1 text-stone-500 transition-colors hover:text-stone-800">
                  <span className="text-[10px] uppercase tracking-[0.35em]">Scroll</span>
                  <ChevronDown className="h-5 w-5 animate-bounce" />
                </a>
              </div>
            </div>
            <div className="inv-glint" aria-hidden />
          </article>

          <div className="env-piece env-pocket">
            <div className="env-shadow side">
              <div className="env-face left">
                <Seam lines={['0,0 51,50 0,100']} gold={false} />
              </div>
            </div>
            <div className="env-shadow side">
              <div className="env-face right">
                <Seam lines={['100,0 49,50 100,100']} gold={false} />
              </div>
            </div>
            <div className="env-shadow bottom">
              <div className="env-face bottom">
                <Seam lines={['0,100 50,48 100,100']} />
              </div>
            </div>
            <img src="/floral-corner-clear.webp" alt="" aria-hidden className="env-floral absolute -bottom-6 -left-6 w-[40vw] max-w-[300px] -scale-y-100" />
            <img src="/floral-corner-clear.webp" alt="" aria-hidden className="env-floral absolute -bottom-6 -right-6 w-[40vw] max-w-[300px] rotate-180" />
            <div className="env-names absolute inset-x-0 bottom-[19%] text-center">
              <p className="font-script text-4xl text-stone-800 sm:text-5xl">
                {couple.bride.short} <span className="amp text-gold-500">&amp;</span> {couple.groom.short}
              </p>
              <p className="mt-2 font-serif tracking-[0.4em] text-stone-600">30 &bull; 07 &bull; 2027</p>
            </div>
          </div>

          {/* Soft shadow the lifting flap casts down across the pocket and card. */}
          <div className="env-piece env-flap-shade" aria-hidden>
            <div className="env-flap-shade-tri" />
          </div>

          <div className="env-piece env-flap-wrap top">
            <div className="env-flap">
              <div className="env-flap-face front" style={{ clipPath: BASE_FRONT }}>
                <i className="env-flap-hl" />
                <Seam lines={[`0,0 ${f(foldX(FOLD + 0.4))},${FOLD + 0.4}`, `100,0 ${f(100 - foldX(FOLD + 0.4))},${FOLD + 0.4}`]} />
              </div>
              <div className="env-flap-face inside" style={{ clipPath: BASE_INSIDE }} />
              <div className="env-flap-tip" style={{ transformOrigin: `50% ${FOLD}%` }}>
                <div className="env-flap-face front" style={{ clipPath: TIP_FRONT }}>
                  <i className="env-flap-hl" />
                  <Seam lines={[`${f(foldX(FOLD))},${FOLD} 50,${TIP} ${f(100 - foldX(FOLD))},${FOLD}`]} />
                </div>
                <div className="env-flap-face inside" style={{ clipPath: TIP_INSIDE }} />
                <div className="env-flap-content">
                  <img src="/floral-sprig.webp" alt="" aria-hidden className="env-flap-deco" />
                </div>
              </div>
            </div>
          </div>

          <div className="env-piece env-seal-layer">
            <WaxSeal initials={couple.initials} />
          </div>
        </div>

        <div className="env-bloom" aria-hidden>
          <i />
        </div>

        <div className="env-hints pointer-events-none absolute inset-x-0 z-[8] flex justify-center">
          {phase === 'sealed' && (
            <span className="animate-float rounded-full border border-stone-400/50 bg-white/75 px-5 py-2.5 text-[11px] uppercase tracking-[0.35em] text-stone-700">
              Tap to view invitation
            </span>
          )}
          {phase === 'out' && (
            <span className="flex animate-tick flex-col items-center gap-1 rounded-full bg-white/80 px-5 py-2 text-[11px] uppercase tracking-[0.35em] text-stone-700">
              Scroll to open your invitation
              <ChevronDown className="h-5 w-5 animate-bounce" />
            </span>
          )}
        </div>

        {phase === 'sealed' && (
          <button type="button" onClick={open} aria-label="Tap to view invitation" className="absolute inset-0 z-10 cursor-pointer focus:outline-none" />
        )}
      </div>
    </section>
  );
}
