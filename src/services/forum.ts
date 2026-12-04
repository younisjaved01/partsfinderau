import type { Community, Post, Comment, PostFlair } from '@/types';

/**
 * FORUM SERVICE
 * ------------------------------------------------------------------
 * Pure helpers for the community forum: lookups, ranking (hot/new/top),
 * comment threading and flair styling. No data is invented here — it only
 * shapes what the store holds.
 */

export const communityById = (communities: Community[], id: string): Community | undefined =>
  communities.find((c) => c.id === id);

export const postById = (posts: Post[], id: string): Post | undefined => posts.find((p) => p.id === id);

export const postsInCommunity = (posts: Post[], communityId: string): Post[] =>
  posts.filter((p) => p.communityId === communityId);

export const commentsForPost = (comments: Comment[], postId: string): Comment[] =>
  comments.filter((c) => c.postId === postId);

export type SortMode = 'hot' | 'new' | 'top';

/** Reddit-ish hot ranking: score decayed by age, pinned posts first. */
function hotRank(post: Post): number {
  const ageHrs = (Date.now() - new Date(post.createdAt).getTime()) / 3600000;
  const sign = Math.sign(post.score);
  const order = Math.log10(Math.max(Math.abs(post.score), 1));
  return sign * order - ageHrs / 24;
}

export function sortPosts(posts: Post[], mode: SortMode): Post[] {
  const list = [...posts];
  list.sort((a, b) => {
    // Pinned always surfaces first within a community/feed.
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    if (mode === 'new') return +new Date(b.createdAt) - +new Date(a.createdAt);
    if (mode === 'top') return b.score - a.score;
    return hotRank(b) - hotRank(a);
  });
  return list;
}

export interface CommentNode extends Comment {
  replies: CommentNode[];
}

/** Build a threaded tree from a flat comment list (replies ranked by score). */
export function commentTree(comments: Comment[]): CommentNode[] {
  const nodes = new Map<string, CommentNode>();
  comments.forEach((c) => nodes.set(c.id, { ...c, replies: [] }));
  const roots: CommentNode[] = [];
  for (const node of nodes.values()) {
    if (node.parentId && nodes.has(node.parentId)) nodes.get(node.parentId)!.replies.push(node);
    else roots.push(node);
  }
  const sortRec = (list: CommentNode[]) => {
    list.sort((a, b) => b.score - a.score);
    list.forEach((n) => sortRec(n.replies));
  };
  sortRec(roots);
  return roots;
}

export const flairMeta: Record<PostFlair, { label: string; cls: string }> = {
  Discussion: { label: 'Discussion', cls: 'border-ink-600 bg-ink-800 text-ink-200' },
  Question: { label: 'Question', cls: 'border-signal-blue/45 bg-signal-blue/10 text-signal-blue' },
  Help: { label: 'Help', cls: 'border-signal-amber/45 bg-signal-amber/10 text-signal-amber' },
  Build: { label: 'Build', cls: 'border-iq-500/45 bg-iq-500/10 text-iq-300' },
  Guide: { label: 'Guide', cls: 'border-signal-green/45 bg-signal-green/10 text-signal-green' },
  'Buy/Sell': { label: 'Buy/Sell', cls: 'border-field-400/50 bg-field-500/10 text-field-300' },
  News: { label: 'News', cls: 'border-signal-red/45 bg-signal-red/10 text-signal-red' },
};

/** Compact k-formatting for member/score counts. */
export const compact = (n: number): string =>
  Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : String(n);
