import { useMemo, type CSSProperties } from 'react';

const colours = ['#f3eee4', '#e7dfd0', '#dbe2d6', '#ffffff', '#efe2c4'];

export default function Petals({ count = 18 }: { count?: number }) {
  const petals = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        size: 8 + Math.random() * 10,
        duration: 10 + Math.random() * 12,
        delay: -Math.random() * 20,
        drift: `${(Math.random() - 0.5) * 30}vw`,
        colour: colours[i % colours.length],
      })),
    [count],
  );

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {petals.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              background: p.colour,
              boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              '--drift': p.drift,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
