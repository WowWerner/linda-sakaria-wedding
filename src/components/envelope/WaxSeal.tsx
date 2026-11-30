/**
 * Jagged crack across the wax, left to right (% of the seal box), dipping where the flap's point sits.
 * When the envelope opens the seal breaks along it: the top piece stays stuck to the flap and lifts away
 * with the paper, the bottom piece stays on the envelope.
 */
const CRACK: [number, number][] = [
  [0, 46],
  [9, 50],
  [19, 47],
  [29, 54],
  [39, 51],
  [50, 59],
  [60, 52],
  [70, 56],
  [81, 49],
  [91, 52],
  [100, 47],
];

const pt = ([x, y]: [number, number]) => `${x}% ${y}%`;
const TOP = `polygon(0% 0%, 100% 0%, ${[...CRACK].reverse().map(pt).join(', ')})`;
const BOTTOM = `polygon(${CRACK.map(pt).join(', ')}, 100% 100%, 0% 100%)`;
const CRACK_POINTS = CRACK.map(([x, y]) => `${x},${y}`).join(' ');

function Wax({ clip, initials }: { clip: string; initials: string }) {
  return (
    <div className="seal-piece" style={{ clipPath: clip }}>
      <img src="/wax-seal-ivory.webp" alt="" aria-hidden className="h-full w-full object-contain" draggable={false} />
      <div className="seal-gilt" />
      <span className="seal-mark">{initials}</span>
    </div>
  );
}

/** Ivory wax seal that glows, cracks along a jagged seam and breaks apart with the paper. */
export default function WaxSeal({ initials }: { initials: string }) {
  return (
    <div className="seal">
      <div className="seal-halo" />
      <div className="seal-ring" />
      <div className="seal-body">
        {/* Bottom piece: stays on the envelope. Its broken edge catches the light. */}
        <div className="seal-half bottom">
          <Wax clip={BOTTOM} initials={initials} />
          <svg className="seal-break-edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <polyline points={CRACK_POINTS} />
          </svg>
        </div>
        {/* Top piece: hinged like the flap (and its curl), so it rides up and back with the paper. */}
        <div className="seal-half top">
          <div className="seal-curl">
            <Wax clip={TOP} initials={initials} />
          </div>
        </div>
        <svg className="seal-crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polyline points={CRACK_POINTS} pathLength={100} />
        </svg>
      </div>
    </div>
  );
}
