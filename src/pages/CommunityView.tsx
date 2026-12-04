import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/AppStore';
import { communityById, postsInCommunity, sortPosts, compact, type SortMode } from '@/services/forum';
import { PostCard } from '@/components/community/PostCard';
import { CreatePostModal } from '@/components/community/CreatePostModal';
import { CommunityGlyph } from '@/components/community/bits';
import { EmptyState } from '@/components/ui';
import { IconPlus, IconBolt, IconClock, IconChart, IconUsers } from '@/components/icons';

const SORTS: { key: SortMode; label: string; icon: (p: { width?: number; height?: number }) => JSX.Element }[] = [
  { key: 'hot', label: 'Hot', icon: IconBolt },
  { key: 'new', label: 'New', icon: IconClock },
  { key: 'top', label: 'Top', icon: IconChart },
];

export function CommunityView() {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const { state, joinCommunity } = useAppStore();
  const [sort, setSort] = useState<SortMode>('hot');
  const [creating, setCreating] = useState(false);

  const community = communityById(state.communities, communityId ?? '');
  const posts = useMemo(
    () => (community ? sortPosts(postsInCommunity(state.posts, community.id), sort) : []),
    [state.posts, community, sort],
  );

  if (!community) {
    return (
      <div className="py-20 text-center">
        <div className="text-ink-300">Community not found.</div>
        <button onClick={() => navigate('/community')} className="btn-ghost mt-4">Back to The Shed</button>
      </div>
    );
  }

  return (
    <div>
      <button onClick={() => navigate('/community')} className="mb-3 text-sm text-ink-400 hover:text-ink-100">← The Shed</button>

      {/* Community header */}
      <div className="card overflow-hidden">
        <div className="relative h-20 bg-gradient-to-br from-ink-800 to-ink-950">
          <div className="absolute inset-0 bg-topo opacity-80" />
        </div>
        <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
          <div className="-mt-6"><CommunityGlyph community={community} size={56} /></div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl font-extrabold text-ink-50">{community.title}</h1>
            <div className="text-sm font-semibold text-iq-400">{community.name}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => joinCommunity(community.id)}
              className={`rounded-full border px-4 py-1.5 text-sm font-bold transition-colors ${community.joined ? 'border-ink-600 bg-ink-800 text-ink-200' : 'border-iq-500/50 bg-iq-500/10 text-iq-300 hover:bg-iq-500/20'}`}
            >
              {community.joined ? 'Joined' : 'Join'}
            </button>
            <button onClick={() => setCreating(true)} className="btn-primary"><IconPlus width={15} height={15} /> Post</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t border-ink-700 px-4 py-2 text-sm text-ink-300">
          <span className="flex items-center gap-1.5"><IconUsers width={14} height={14} className="text-ink-500" /> {compact(community.members)} members</span>
          <span className="text-ink-400">{community.description}</span>
        </div>
      </div>

      {/* Sort + posts */}
      <div className="mt-4 mb-3 flex items-center gap-1 rounded-xl border border-ink-700 bg-ink-850 p-1">
        {SORTS.map((s) => {
          const Icon = s.icon;
          return (
            <button key={s.key} onClick={() => setSort(s.key)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${sort === s.key ? 'bg-iq-500/15 text-iq-300' : 'text-ink-300 hover:bg-ink-800'}`}>
              <Icon width={15} height={15} /> {s.label}
            </button>
          );
        })}
      </div>

      {posts.length === 0 ? (
        <EmptyState title="No posts yet" subtitle="Be the first to post in this community." icon={<IconUsers width={30} height={30} />} />
      ) : (
        <div className="space-y-3">
          {posts.map((p, i) => <PostCard key={p.id} post={p} index={i} showCommunity={false} />)}
        </div>
      )}

      {creating && <CreatePostModal defaultCommunityId={community.id} onClose={() => setCreating(false)} />}
    </div>
  );
}
