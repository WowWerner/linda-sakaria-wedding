import { Gift } from 'lucide-react';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import { giftStores } from '@/data/wedding';

export default function Gifts() {
  return (
    <section className="bg-white px-6 py-24 sm:py-28">
      <SectionHeading
        eyebrow="With gratitude"
        title="Wedding gift"
        subtitle="Your presence is the greatest gift. If you wish to bless us further, we are registered at:"
      />
      <div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
        {giftStores.map((store, i) => (
          <Reveal key={store} variant="flip" delay={i * 150}>
            <div className="group flex items-center gap-4 rounded-2xl border border-ivory-300 bg-ivory-50 p-6 transition-all duration-300 hover:border-gold-400 hover:shadow-md">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-200 text-gold-600 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110">
                <Gift className="h-5 w-5" />
              </span>
              <span className="font-serif text-xl text-stone-800">{store}</span>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal delay={300}>
        <p className="mt-8 text-center text-sm italic text-stone-500">Our gift list is being prepared. Please check back soon.</p>
      </Reveal>
    </section>
  );
}
