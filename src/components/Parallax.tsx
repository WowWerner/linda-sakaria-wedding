import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useScrollProgress } from '@/lib/scrollFx';

type Props = {
  children: ReactNode;
  /** Pixels of drift across the element's pass through the screen. Positive drifts up (feels further away). */
  speed?: number;
  /** Positioning classes go on the outer, measured box; the inner box is the one that moves. */
  className?: string;
};

export default function Parallax({ children, speed = 80, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref);
  return (
    <div ref={ref} className={className} aria-hidden style={{ '--speed': speed } as CSSProperties}>
      <div className="parallax-layer">{children}</div>
    </div>
  );
}
