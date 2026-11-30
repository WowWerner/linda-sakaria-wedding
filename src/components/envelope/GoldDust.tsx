import { useEffect, useRef } from 'react';

type Kind = 'spark' | 'mote';

type Particle = {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  delay: number;
  size: number;
  spin: number;
  angle: number;
  sway: number;
  phase: number;
};

const SPARK_LIFT = -55; // light rises; nothing falls
const DRAG = 2.4;
const FLASH_TIME = 0.7;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Soft round glow, pre-rendered once so each spark is a single drawImage. */
function makeSprite() {
  const size = 64;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  if (!ctx) return sprite;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 252, 238, 1)');
  g.addColorStop(0.18, 'rgba(255, 236, 178, 0.95)');
  g.addColorStop(0.45, 'rgba(222, 176, 82, 0.45)');
  g.addColorStop(1, 'rgba(200, 150, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

function burst(cx: number, cy: number, scale: number, count: number): Particle[] {
  return Array.from({ length: count }, () => {
    const kind: Kind = 'spark';
    const angle = -Math.PI / 2 + rand(-1.1, 1.1);
    const speed = rand(70, 300) * scale;
    return {
      kind,
      x: cx + rand(-6, 6),
      y: cy + rand(-10, 10),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life: rand(1.4, 2.8),
      delay: rand(0, 0.08),
      size: rand(3, 10) * scale,
      spin: rand(-9, 9),
      angle: rand(0, Math.PI),
      sway: rand(10, 40) * scale,
      phase: rand(0, Math.PI * 2),
    };
  });
}

function motes(cx: number, cy: number, w: number, h: number, count: number): Particle[] {
  return Array.from({ length: count }, () => ({
    kind: 'mote' as const,
    x: cx + (Math.random() + Math.random() - 1) * w * 0.24,
    y: cy + rand(-0.34, 0.2) * h,
    vx: 0,
    vy: -rand(10, 30),
    age: 0,
    life: rand(2.6, 4.6),
    delay: rand(0.15, 2.4),
    size: rand(5, 12),
    spin: 0,
    angle: 0,
    sway: rand(6, 18),
    phase: rand(0, Math.PI * 2),
  }));
}

function fade(p: Particle) {
  const t = p.age / p.life;
  const fadeIn = Math.min(1, p.age * (p.kind === 'mote' ? 1.6 : 10));
  return fadeIn * (1 - t * t);
}

/**
 * One-shot flash of light where the seal breaks, sparks of light drifting up out of the opening,
 * and slow motes in the beam. Draws on a DPR-capped canvas and calls onDone once everything has faded.
 */
export default function GoldDust({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      doneRef.current();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);

    const sprite = makeSprite();
    const scale = Math.min(1.2, Math.max(0.7, Math.min(w, h) / 720));
    const cx = w / 2;
    const cy = h / 2;
    const small = w < 640;
    const particles = [...burst(cx, cy, scale, small ? 50 : 80), ...motes(cx, cy, w, h, small ? 30 : 46)];

    let raf = 0;
    let last = performance.now();
    let clock = 0;

    const draw = (p: Particle) => {
      const alpha = fade(p);
      if (alpha <= 0) return;
      const twinkle = p.kind === 'spark' ? 0.75 + 0.25 * Math.sin(clock * 22 + p.phase) : 1;
      const s = p.size * (p.kind === 'mote' ? 1 : 0.6 + 0.4 * (1 - p.age / p.life));
      ctx.globalAlpha = alpha * twinkle * (p.kind === 'mote' ? 0.7 : 1);
      ctx.drawImage(sprite, p.x - s, p.y - s, s * 2, s * 2);
    };

    const step = (p: Particle, dt: number) => {
      if (p.kind === 'mote') {
        p.y += p.vy * dt;
        p.x += Math.sin(clock * 0.9 + p.phase) * p.sway * dt;
        return;
      }
      const drag = Math.exp(-DRAG * dt);
      p.vx *= drag;
      p.vy = p.vy * drag + SPARK_LIFT * dt;
      p.x += (p.vx + Math.sin(clock * 2 + p.phase) * p.sway * 0.5) * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      ctx.clearRect(0, 0, w, h);

      if (clock < FLASH_TIME) {
        // Bloom of light where the seal breaks open.
        const k = 1 - clock / FLASH_TIME;
        const r = Math.min(w, h) * (0.16 + 0.42 * (1 - k));
        ctx.globalAlpha = Math.min(1, k * 1.3);
        ctx.drawImage(sprite, cx - r, cy - r, r * 2, r * 2);
      }

      let alive = clock < FLASH_TIME;
      for (const p of particles) {
        if (clock < p.delay) {
          alive = true;
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) continue;
        alive = true;
        step(p, dt);
        draw(p);
      }
      ctx.globalAlpha = 1;

      if (alive) raf = requestAnimationFrame(tick);
      else doneRef.current();
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} className="env-dust" aria-hidden />;
}
