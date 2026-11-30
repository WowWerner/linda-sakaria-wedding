import { useRef } from 'react';
import { Gem } from 'lucide-react';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import { storyCopy } from '@/data/story';
import { useScrollProgress } from '@/lib/scrollFx';
import { story, storyYears } from './story';
import ChapterBlock from './timeline/ChapterBlock';
import GalleryDoor from './timeline/GalleryDoor';
import './story.css';

export default function StorySection() {
  const spineRef = useRef<HTMLDivElement>(null);
  useScrollProgress(spineRef, 'through', '--tp');
  const { photos, chapters } = story;

  return (
    <section className="relative overflow-hidden px-5 py-24 sm:px-6 sm:py-32">
      <SectionHeading
        eyebrow={storyCopy.eyebrow}
        title={storyCopy.title}
        subtitle={
          <>
            {photos.length} photographs &middot; {storyYears()} years &middot; one love. Scroll through our chapters, or step inside the
            gallery and walk through them.
          </>
        }
      />

      <div ref={spineRef} className="story-timeline">
        <div className="story-spine" aria-hidden>
          <span className="story-spine-fill" />
          <span className="story-spine-head" />
        </div>

        <ol className="relative">
          {chapters.map((c, i) => (
            <ChapterBlock key={c.id} chapter={c} index={i} />
          ))}

          <li className="story-finale">
            <span className="story-node is-finale" aria-hidden>
              <Gem className="h-4 w-4" />
            </span>
            <Reveal variant="zoom">
              <p className="eyebrow !text-gold-600">Chapter {chapters.length + 1}</p>
              <p className="mt-4 font-serif text-3xl tracking-[0.3em] text-stone-800 sm:text-4xl">{storyCopy.finaleDate}</p>
              <h3 className="mt-2 font-script text-6xl text-stone-800 sm:text-7xl">{storyCopy.finaleTitle}</h3>
              <p className="mt-3 font-serif text-xl italic text-stone-500">{storyCopy.finaleLine}</p>
              <a href="#rsvp" className="btn-ghost mt-8">
                Reply to our invitation
              </a>
            </Reveal>
          </li>
        </ol>
      </div>

      <Reveal variant="zoom" className="mx-auto mt-20 max-w-5xl">
        <GalleryDoor />
      </Reveal>
    </section>
  );
}
