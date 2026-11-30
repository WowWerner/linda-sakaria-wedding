import { useEffect, useState } from 'react';
import { BookHeart, CalendarHeart, Home, MailOpen, Users } from 'lucide-react';

const items = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'couple', label: 'Couple', icon: Users },
  { id: 'story', label: 'Story', icon: BookHeart },
  { id: 'events', label: 'Events', icon: CalendarHeart },
  { id: 'rsvp', label: 'RSVP', icon: MailOpen },
];

export default function BottomNav({ visible }: { visible: boolean }) {
  const [current, setCurrent] = useState('home');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      className={`fixed bottom-4 left-1/2 z-40 -translate-x-1/2 transition-all duration-700 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-24 opacity-0'
      }`}
      style={{ transitionDelay: visible ? '1500ms' : '0ms' }}
    >
      <ul className="flex items-center gap-1 rounded-full border border-white/40 bg-stone-900/80 p-1.5 shadow-2xl backdrop-blur-md">
        {items.map(({ id, label, icon: Icon }) => {
          const active = current === id;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-label={label}
                className={`flex items-center gap-2 rounded-full px-3 py-2.5 text-[11px] uppercase tracking-[0.15em] transition-all duration-300 ${
                  active ? 'bg-ivory-50 text-stone-800' : 'text-ivory-200 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {active && <span className="hidden whitespace-nowrap sm:inline">{label}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
