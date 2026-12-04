import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@/store/AppStore';
import { sortPosts, compact, type SortMode } from '@/services/forum';
import { PostCard } from '@/components/community/PostCard';
import { CreatePostModal } from '@/components/community/CreatePostModal';
import { CommunityGlyph } from '@/components/community/bits';
import { IconPlus, IconBolt, IconClock, IconChart } from '@/components/icons';

const SORTS: { key: SortMode; label: string; icon: (p: { width?: number; height?: number }) => JSX.Element }[] = [
  { key: 'hot', label: 'Hot', icon: IconBolt },
  { key: 'new', label: 'New', icon: IconClock },
  { key: 'top', label: 'Top', icon: IconChart },
];

export function Community() {
  const { state, joinCommunity } = useAppStore();
  const [sort, setSort] = useState<SortMode>('hot');
  const [creating, setCreating] = useState(false);

  const posts = useMemo(() => sortPosts(state.posts, sort), [state.posts, sort]);
  const topCommunities = [...state.communities].sort((a, b) => b.members - a.members);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker">Community</div>
          <h1 className="font-display text-2xl font-extrabold text-ink-50">The Shed</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-400">
            The 4WD community — ask questions, share builds, call out track conditions. Posts can link
            straight to a catalogue part, so help turns into a quote in one tap.
          </p>
        </div>
        <button onClick={() => setCreating(true)} className="btn-primary"><IconPlus width={16} height={16} /> Create post</button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_300px]">
        {/* Feed */}
        <div>
          <div className="mb-3 flex items-center gap-1 rounded-xl border border-ink-700 bg-ink-850 p-1">
            {SORTS.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.key}
                  onClick={() => setSort(s.key)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${sort === s.key ? 'bg-iq-500/15 text-iq-300' : 'text-ink-300 hover:bg-ink-800'}`}
                >
                  <Icon width={15} height={15} /> {s.label}
                </button>
              );
            })}
          </div>
          <div className="space-y-3">
            {posts.map((p, i) => <PostCard key={p.id} post={p} index={i} />)}
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <div className="card p-4">
            <div className="kicker mb-2">Communities</div>
            <div className="space-y-1">
              {topCommunities.map((c) => (
                <div key={c.id} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-ink-800">
                  <CommunityGlyph community={c} size={30} />
                  <Link to={`/community/c/${c.id}`} className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink-100">{c.name}</div>
                    <div className="text-[11px] text-ink-500">{compact(c.members)} members</div>
                  </Link>
                  <button
                    onClick={() => joinCommunity(c.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${c.joined ? 'border-ink-600 bg-ink-800 text-ink-300' : 'border-iq-500/50 bg-iq-500/10 text-iq-300 hover:bg-iq-500/20'}`}
                  >
                    {c.joined ? 'Joined' : 'Join'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card bg-topo p-4">
            <div className="kicker mb-1">About</div>
            <p className="text-sm text-ink-300">
              Part of PARTS IQ. Keep it friendly, keep it on the tracks. Mention a part number or link a
              catalogue part and others can price and source it instantly.
            </p>
            <button onClick={() => setCreating(true)} className="btn-ghost mt-3 w-full">Create a post</button>
          </div>
        </aside>
      </div>

      {creating && <CreatePostModal onClose={() => setCreating(false)} />}
    </div>
  );
}
