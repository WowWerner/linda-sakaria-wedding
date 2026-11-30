import { Suspense, lazy, useEffect, useState } from 'react';
import BottomNav from '@/components/BottomNav';
import EnvelopeStage from '@/components/EnvelopeStage';
import Petals from '@/components/Petals';
import ScrollProgress from '@/components/ScrollProgress';
import Countdown from '@/components/sections/Countdown';
import Couple from '@/components/sections/Couple';
import DressCode from '@/components/sections/DressCode';
import Gifts from '@/components/sections/Gifts';
import Intro from '@/components/sections/Intro';
import Rsvp from '@/components/sections/Rsvp';
import Schedule from '@/components/sections/Schedule';
import ThankYou from '@/components/sections/ThankYou';
import Wishes from '@/components/sections/Wishes';
import { StoryRoomProvider, loadOverlay, useStoryRoom } from '@/features/story/StoryRoomContext';

const StorySection = lazy(() => import('@/features/story/StorySection'));
const GalleryOverlay = lazy(loadOverlay);

function StoryRoomHost() {
  const { request, closeRoom } = useStoryRoom();
  if (!request) return null;
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[60] bg-[#15110d]" />}>
      <GalleryOverlay request={request} onClose={closeRoom} />
    </Suspense>
  );
}

function App() {
  const [opened, setOpened] = useState(false);
  const [wishKey, setWishKey] = useState(0);

  useEffect(() => {
    document.body.style.overflow = opened ? '' : 'hidden';
  }, [opened]);

  return (
    <StoryRoomProvider>
      {opened && <Petals count={14} />}
      <ScrollProgress visible={opened} />
      <main className="relative z-10">
        <EnvelopeStage onReady={() => setOpened(true)} />
        <Intro />
        <Couple />
        <div id="story">
          <Suspense fallback={<div className="min-h-screen" />}>
            <StorySection />
          </Suspense>
        </div>
        <Schedule />
        <Countdown />
        <Rsvp onWishPosted={() => setWishKey((k) => k + 1)} />
        <Wishes refreshKey={wishKey} />
        <Gifts />
        <DressCode />
        <ThankYou />
      </main>
      <BottomNav visible={opened} />
      <StoryRoomHost />
    </StoryRoomProvider>
  );
}

export default App;
