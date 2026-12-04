import { useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAppStore } from '@/store/AppStore';
import { postById, communityById, commentsForPost, commentTree, flairMeta } from '@/services/forum';
import { partById } from '@/data/parts';
import { relativeTime } from '@/lib/format';
import { Card } from '@/components/ui';
import { VoteControl } from '@/components/community/VoteControl';
import { CommentThread } from '@/components/community/CommentThread';
import { CommunityGlyph, LinkedPartCard } from '@/components/community/bits';
import { IconDoc, IconBolt } from '@/components/icons';

export function PostDetail() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { state, votePost, addComment } = useAppStore();
  const [comment, setComment] = useState('');

  const post = postById(state.posts, postId ?? '');
  const community = post ? communityById(state.communities, post.communityId) : undefined;
  const part = post?.partId ? partById(post.partId) : undefined;
  const tree = useMemo(
    () => (post ? commentTree(commentsForPost(state.comments, post.id)) : []),
    [state.comments, post],
  );

  if (!post) {
    return (
      <div className="py-20 text-center">
        <div className="text-ink-300">Post not found.</div>
        <button onClick={() => navigate('/community')} className="btn-ghost mt-4">Back to The Shed</button>
      </div>
    );
  }

  const flair = flairMeta[post.flair];

  const submit = () => {
    if (!comment.trim()) return;
    addComment(post.id, comment.trim());
    setComment('');
  };

  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => navigate(-1)} className="mb-3 text-sm text-ink-400 hover:text-ink-100">← Back</button>

      <Card className="flex gap-3 p-4">
        <div className="pt-0.5">
          <VoteControl score={post.score} myVote={post.myVote} onVote={(v) => votePost(post.id, v)} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-400">
            {community && (
              <Link to={`/community/c/${community.id}`} className="flex items-center gap-1.5 font-semibold text-ink-200 hover:text-iq-300">
                <CommunityGlyph community={community} size={18} /> {community.name}
              </Link>
            )}
            <span className="text-ink-600">·</span>
            <span>{post.author}</span>
            <span className="text-ink-600">·</span>
            <span>{relativeTime(post.createdAt)}</span>
            {post.pinned && (
              <span className="flex items-center gap-1 rounded border border-signal-green/40 bg-signal-green/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-signal-green"><IconBolt width={10} height={10} /> Pinned</span>
            )}
          </div>

          <div className="mt-2 flex items-start gap-2">
            <span className={`mt-1 shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${flair.cls}`}>{flair.label}</span>
            <h1 className="font-display text-xl font-extrabold leading-tight text-ink-50">{post.title}</h1>
          </div>

          {post.body && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-200">{post.body}</p>}

          {part && <div className="mt-3"><LinkedPartCard part={part} vehicleId={post.vehicleId} /></div>}

          <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-ink-400">
            <IconDoc width={13} height={13} /> {post.commentCount} comment{post.commentCount === 1 ? '' : 's'}
          </div>
        </div>
      </Card>

      {/* Comment composer */}
      <Card className="mt-4 p-4">
        <div className="label">Add a comment</div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          placeholder="Share your experience or advice…"
          className="w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-50 placeholder:text-ink-500 outline-none focus:border-iq-500/70"
        />
        <div className="mt-2 flex justify-end">
          <button onClick={submit} disabled={!comment.trim()} className="btn-primary">Comment</button>
        </div>
      </Card>

      {/* Comments */}
      <div className="mt-4">
        <div className="kicker mb-3">{post.commentCount} comment{post.commentCount === 1 ? '' : 's'}</div>
        {tree.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink-700 bg-ink-900/40 px-4 py-10 text-center text-sm text-ink-400">
            No comments yet — start the conversation.
          </div>
        ) : (
          <CommentThread nodes={tree} postId={post.id} />
        )}
      </div>
    </div>
  );
}
