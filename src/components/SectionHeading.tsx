import type { ReactNode } from 'react';
import Reveal from '@/components/Reveal';

type Props = {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
};

export default function SectionHeading({ eyebrow, title, subtitle }: Props) {
  return (
    <div className="mx-auto mb-12 max-w-xl text-center">
      {eyebrow && (
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
        </Reveal>
      )}
      <Reveal delay={100} variant="mask">
        <h2 className="mt-3 font-serif text-4xl text-stone-800 sm:text-5xl">
          {typeof title === 'string'
            ? title.split(' ').map((word, i) => (
                <span key={i}>
                  {i > 0 && ' '}
                  <span className="word-mask">
                    <span style={{ transitionDelay: `${120 + i * 90}ms` }}>{word}</span>
                  </span>
                </span>
              ))
            : title}
        </h2>
      </Reveal>
      <Reveal delay={200} variant="zoom">
        <div className="mx-auto mt-5 flex items-center justify-center gap-3">
          <span className="h-px w-12 bg-gold-400" />
          <span className="h-1.5 w-1.5 rotate-45 bg-gold-400" />
          <span className="h-px w-12 bg-gold-400" />
        </div>
      </Reveal>
      {subtitle && (
        <Reveal delay={300}>
          <p className="mt-5 text-[15px] text-stone-500">{subtitle}</p>
        </Reveal>
      )}
    </div>
  );
}
