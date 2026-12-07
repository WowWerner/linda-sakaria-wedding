export const couple = {
  bride: { short: 'Linda', full: 'Linda Niinyandu Iyambo', phone: '081 768 1463', tel: '+264817681463' },
  groom: { short: 'Sakaria', full: 'Sakaria Pombili Memory Shingwadja', phone: '081 208 3295', tel: '+264812083295' },
  initials: 'LS',
};

export const weddingDate = new Date('2027-07-30T10:00:00+02:00');

const mapsUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export type ScheduleEvent = {
  time: string;
  title: string;
  title2: string;
  venue: string;
  place: string;
  map: string;
};

export type ScheduleDay = {
  label: string;
  month: string;
  day: string;
  weekday: string;
  year: string;
  events: ScheduleEvent[];
  calendar: boolean;
};

export const schedule: ScheduleDay[] = [
  {
    label: 'Day One',
    month: 'July',
    day: '30',
    weekday: 'Friday',
    year: '2027',
    calendar: true,
    events: [
      {
        time: '10H00',
        title: 'Matrimonial Service',
        title2: '',
        venue: 'Okahao ELCIN Church',
        place: 'Okahao, Namibia',
        map: mapsUrl('Okahao ELCIN Church, Okahao, Namibia'),
      },
      {
        time: 'Time to be confirmed',
        title: 'Reception',
        title2: '',
        venue: 'Tate Temus Hango Iyambo Residence',
        place: 'Eyaalala Iya Kashenda (Oshukwa), Namibia',
        map: mapsUrl('Tate Temus Hango Iyambo Residence, Eyaalala Iya Kashenda (Oshukwa), Namibia'),
      },
    ],
  },
  {
    label: 'Day Two',
    month: 'Date',
    day: 'TBC',
    weekday: 'to be confirmed',
    year: '',
    calendar: false,
    events: [
      {
        time: 'Time to be confirmed',
        title: 'Celebration',
        venue: 'Mr. Teemus Shingwadja Residence',
        place: 'Okaonde 2, Onamukulo, Namibia',
        map: mapsUrl('Mr. Teemus Shingwadja Residence, Okaonde 2, Onamukulo, Namibia'),
        title2: 'THEME TO BE CONSIDERED SERIOUS & BRING ALONG YOUR DANCING SHOES',
      },
    ],
  },
];

export const calendarEvent = {
  title: 'Wedding of Linda & Sakaria (Day One)',
  start: '20270730T080000Z',
  end: '20270730T200000Z',
  location: 'Okahao ELCIN Church, Okahao, Namibia',
  details:
    '10H00: Matrimonial Service at Okahao ELCIN Church, Okahao, Namibia\nTime to be confirmed: Reception at Tate Temus Hango Iyambo Residence, Eyaalala Iya Kashenda (Oshukwa), Namibia',
};

export const dressCode = [
  {
    day: 'Day 1',
    colours: [
      { name: 'Grey', hex: '#8a8a8a' },
      { name: 'White', hex: '#ffffff' },
      { name: 'Light Grey', hex: '#d3d3d3' },
      { name: 'Black', hex: '#1c1c1c' },
    ],
  },
  {
    day: 'Day 2',
    colours: [
      { name: 'Dark Blue', hex: '#1f2d44' },
      { name: 'Sky Blue', hex: '#8ec5ea' },
      { name: 'White', hex: '#ffffff' },
    ],
  },
];
