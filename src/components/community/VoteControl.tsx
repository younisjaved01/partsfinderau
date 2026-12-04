import type { Vote } from '@/types';
import { compact } from '@/services/forum';

/** Up/down vote arrows with the net score between them (Reddit-style). */
export function VoteControl({
  score,
  myVote,
  onVote,
  horizontal = false,
}: {
  score: number;
  myVote: Vote;
  onVote: (vote: Vote) => void;
  horizontal?: boolean;
}) {
  const up = () => onVote(myVote === 1 ? 0 : 1);
  const down = () => onVote(myVote === -1 ? 0 : -1);
  const scoreCls = myVote === 1 ? 'text-iq-400' : myVote === -1 ? 'text-signal-blue' : 'text-ink-200';

  return (
    <div className={`flex ${horizontal ? 'flex-row' : 'flex-col'} items-center gap-0.5 select-none`}>
      <button
        onClick={(e) => { e.stopPropagation(); up(); }}
        aria-label="Upvote"
        className={`grid h-6 w-6 place-items-center rounded transition-colors hover:bg-ink-700 ${myVote === 1 ? 'text-iq-400' : 'text-ink-400'}`}
      >
        <Caret dir="up" filled={myVote === 1} />
      </button>
      <span className={`stat-num text-xs font-bold ${scoreCls}`}>{compact(score)}</span>
      <button
        onClick={(e) => { e.stopPropagation(); down(); }}
        aria-label="Downvote"
        className={`grid h-6 w-6 place-items-center rounded transition-colors hover:bg-ink-700 ${myVote === -1 ? 'text-signal-blue' : 'text-ink-400'}`}
      >
        <Caret dir="down" filled={myVote === -1} />
      </button>
    </div>
  );
}

function Caret({ dir, filled }: { dir: 'up' | 'down'; filled: boolean }) {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={dir === 'down' ? 'rotate-180' : ''}>
      <path d="M12 5l7 9H5l7-9z" />
    </svg>
  );
}
