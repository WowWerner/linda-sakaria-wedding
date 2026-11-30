import { useState } from 'react';
import { Heart, Laugh, PartyPopper, Sparkles, type LucideIcon } from 'lucide-react';
import { REACTION_IDS, tallyOf, toggleReaction, useReactions, type ReactionId } from '@/features/story/reactions';

const META: Record<ReactionId, { label: string; icon: LucideIcon }> = {
  love: { label: 'Love', icon: Heart },
  haha: { label: 'Haha', icon: Laugh },
  wow: { label: 'Beautiful', icon: Sparkles },
  cheers: { label: 'Cheers', icon: PartyPopper },
};

type Props = { photoId: string; compact?: boolean };

/** Four quiet line icons; tap to react, tap again to take it back. */
export default function ReactionBar({ photoId, compact = false }: Props) {
  const state = useReactions();
  const [popped, setPopped] = useState<ReactionId | null>(null);
  // Hide rather than show dead buttons if the reactions database isn't reachable or set up yet.
  if (state.status === 'error') return null;

  return (
    <div className={`flex items-center ${compact ? 'gap-1' : 'gap-1.5'}`} role="group" aria-label="React to this photo">
      {REACTION_IDS.map((id) => {
        const { label, icon: Icon } = META[id];
        const { total, mine } = tallyOf(state, photoId, id);
        return (
          <button
            key={id}
            type="button"
            aria-pressed={mine}
            aria-label={`${label}${total ? `, ${total}` : ''}`}
            title={label}
            onClick={() => {
              setPopped(mine ? null : id);
              void toggleReaction(photoId, id);
            }}
            className={`reaction-btn ${compact ? 'is-compact' : ''} ${mine ? 'is-mine' : ''}`}
          >
            <Icon key={popped === id ? `${id}-pop` : id} className={`h-[18px] w-[18px] ${popped === id && mine ? 'reaction-pop' : ''}`} strokeWidth={1.6} fill={mine && id === 'love' ? 'currentColor' : 'none'} />
            {total > 0 && <span className="min-w-[0.75rem] text-xs tabular-nums">{total}</span>}
          </button>
        );
      })}
    </div>
  );
}
