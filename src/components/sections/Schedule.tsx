import { CalendarPlus, Clock, Download, MapPin, Navigation } from 'lucide-react';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import { calendarEvent, schedule } from '@/data/wedding';

const googleCalendarUrl = () => {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: calendarEvent.title,
    dates: `${calendarEvent.start}/${calendarEvent.end}`,
    location: calendarEvent.location,
    details: calendarEvent.details,
    ctz: 'Africa/Windhoek',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

const escapeIcs = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');

const downloadIcs = () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Linda & Sakaria//Wedding//EN',
    'BEGIN:VEVENT',
    'UID:linda-sakaria-wedding-2027@invite',
    `DTSTAMP:${calendarEvent.start}`,
    `DTSTART:${calendarEvent.start}`,
    `DTEND:${calendarEvent.end}`,
    `SUMMARY:${escapeIcs(calendarEvent.title)}`,
    `LOCATION:${escapeIcs(calendarEvent.location)}`,
    `DESCRIPTION:${escapeIcs(calendarEvent.details)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'linda-sakaria-wedding.ics';
  a.click();
  URL.revokeObjectURL(url);
};

export default function Schedule() {
  return (
    <section id="events" className="relative bg-white px-6 py-24 sm:py-32">
      <SectionHeading eyebrow="When & where" title="Celebrate with us" />
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-2">
        {schedule.map((day, di) => (
          <Reveal key={day.label} variant="flip" delay={di * 150}>
            <article className="h-full overflow-hidden rounded-[2rem] border border-ivory-300 bg-ivory-50 shadow-[0_30px_60px_-40px_rgba(47,45,42,0.4)]">
              <div className="flex items-center gap-6 border-b border-ivory-300 bg-gradient-to-br from-sage-100 to-ivory-100 px-8 py-7">
                <div className="flex w-24 shrink-0 flex-col items-center rounded-2xl bg-white py-3 shadow-sm">
                  <span className="text-[11px] uppercase tracking-[0.25em] text-sage-600">{day.month}</span>
                  <span className="font-serif text-4xl text-stone-800">{day.day}</span>
                  <span className="text-[11px] text-stone-500">{day.weekday}</span>
                </div>
                <div>
                  <h3 className="font-script text-4xl text-stone-800">{day.label}</h3>
                  {day.year && <p className="mt-1 tracking-[0.3em] text-stone-500">{day.year}</p>}
                </div>
              </div>

              <ol className="relative space-y-8 px-8 py-8">
                <span aria-hidden className="absolute bottom-10 left-[2.6rem] top-10 w-px bg-gradient-to-b from-gold-400 via-ivory-400 to-transparent" />
                {day.events.map((ev, ei) => (
                  <Reveal as="li" key={ev.title} delay={200 + ei * 150} className="relative pl-10">
                    <span className="absolute left-0 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-gold-400 bg-ivory-50">
                      <span className="h-2 w-2 rounded-full bg-gold-500" />
                    </span>
                    <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gold-600">
                      <Clock className="h-3.5 w-3.5" /> {ev.time}
                    </p>
                    <h4 className="mt-2 font-serif text-2xl text-stone-800">{ev.title}</h4>
                    <p className="mt-1 flex items-start gap-2 text-stone-600">
                      <MapPin className="mt-1 h-4 w-4 shrink-0 text-sage-500" />
                      <span>
                        {ev.venue}
                        <span className="block text-sm text-stone-500">{ev.place}</span>
                      </span>
                    </p>
                    {ev.title2 && (
                      <p className="mt-3 text-xs font-medium uppercase tracking-[0.15em] text-gold-600">{ev.title2}</p>
                    )}
                    <a href={ev.map} target="_blank" rel="noreferrer" className="btn-ghost mt-4">
                      <Navigation className="h-3.5 w-3.5" /> Take me there
                    </a>
                  </Reveal>
                ))}
              </ol>

              {day.calendar && (
                <div className="border-t border-ivory-300 px-8 py-6">
                  <p className="eyebrow mb-4">Save the date</p>
                  <div className="flex flex-wrap gap-3">
                    <a href={googleCalendarUrl()} target="_blank" rel="noreferrer" className="btn-primary">
                      <CalendarPlus className="h-4 w-4" /> Google Calendar
                    </a>
                    <button type="button" onClick={downloadIcs} className="btn-ghost">
                      <Download className="h-3.5 w-3.5" /> Apple / Outlook / other
                    </button>
                  </div>
                </div>
              )}
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
