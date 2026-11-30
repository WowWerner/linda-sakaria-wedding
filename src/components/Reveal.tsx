import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

type Variant = 'up' | 'left' | 'right' | 'zoom' | 'flip' | 'mask';

type Props = {
  children: ReactNode;
  variant?: Variant;
  delay?: number;
  className?: string;
  as?: 'div' | 'li' | 'section';
};

export default function Reveal({ children, variant = 'up', delay = 0, className = '', as: Tag = 'div' }: Props) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('is-visible');
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties = { transitionDelay: `${delay}ms` };

  return (
    <Tag ref={ref as never} data-variant={variant} style={style} className={`reveal ${className}`}>
      {children}
    </Tag>
  );
}
