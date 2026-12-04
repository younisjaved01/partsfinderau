import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import type { Post } from '@/types';
import { useAppStore } from '@/store/AppStore';
import { communityById, flairMeta } from '@/services/forum';
import { partById } from '@/data/parts';
import { relativeTime } from '@/lib/format';
import { IconDoc, IconBolt } from '@/components/icons';
import { VoteControl } from './VoteControl';
import { CommunityGlyph, LinkedPartCard } from './bits';

export function PostCard({ post, index = 0, showCommunity = true }: { post: Post; index?: number; showCommunity?: boolean }) {
  const navigate = useNavigate();
  const { state, votePost } = useAppStore();
  const community = communityById(state.communities, post.communityId);
  const flair = flairMeta[post.flair];
  const part = post.partId ? partById(post.partId) : undefined;

  return (
    <motion.article
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.025, 0.15) }}
      onClick={() => navigate(`/community/post/${post.id}`)}
      className="card card-hover flex cursor-pointer gap-3 p-3"
    >
      <div className="pt-0.5">
        <VoteControl score={post.score} myVote={post.myVote} onVote={(v) => votePost(post.id, v)} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-400">
          {showCommunity && community && (
            <Link
              to={`/community/c/${community.id}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1.5 font-semibold text-ink-200 hover:text-iq-300"
            >
              <CommunityGlyph community={community} size={18} />
              {community.name}
            </Link>
          )}
          <span className="text-ink-600">·</span>
          <span>{post.author}</span>
          <span className="text-ink-600">·</span>
          <span>{relativeTime(post.createdAt)}</span>
          {post.pinned && (
            <span className="flex items-center gap-1 rounded border border-signal-green/40 bg-signal-green/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-signal-green">
              <IconBolt width={10} height={10} /> Pinned
            </span>
          )}
        </div>

        <div className="mt-1 flex items-start gap-2">
          <span className={`mt-0.5 shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${flair.cls}`}>{flair.label}</span>
          <h3 className="font-display text-base font-bold leading-snug text-ink-50">{post.title}</h3>
        </div>

        <p className="mt-1 line-clamp-2 text-sm text-ink-300">{post.body}</p>

        {part && (
          <div className="mt-2">
            <LinkedPartCard part={part} vehicleId={post.vehicleId} compact />
          </div>
        )}

        <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-ink-400">
          <IconDoc width={13} height={13} />
          {post.commentCount} comment{post.commentCount === 1 ? '' : 's'}
        </div>
      </div>
    </motion.article>
  );
}
