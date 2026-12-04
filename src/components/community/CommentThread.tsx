import { useState } from 'react';
import type { CommentNode } from '@/services/forum';
import { useAppStore } from '@/store/AppStore';
import { relativeTime } from '@/lib/format';
import { VoteControl } from './VoteControl';

export function CommentThread({ nodes, postId }: { nodes: CommentNode[]; postId: string }) {
  return (
    <div className="space-y-3">
      {nodes.map((n) => <CommentItem key={n.id} node={n} postId={postId} depth={0} />)}
    </div>
  );
}

function CommentItem({ node, postId, depth }: { node: CommentNode; postId: string; depth: number }) {
  const { voteComment, addComment } = useAppStore();
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState('');
  const [collapsed, setCollapsed] = useState(false);

  const submit = () => {
    if (!text.trim()) return;
    addComment(postId, text.trim(), node.id);
    setText('');
    setReplying(false);
  };

  const isMine = node.author === 'u/you';

  return (
    <div className={depth > 0 ? 'border-l border-ink-700 pl-3' : ''}>
      <div className="flex gap-2">
        <div className="pt-0.5">
          <VoteControl score={node.score} myVote={node.myVote} onVote={(v) => voteComment(node.id, v)} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-ink-400">
            <span className={`font-semibold ${isMine ? 'text-iq-300' : 'text-ink-200'}`}>{node.author}</span>
            <span className="text-ink-600">·</span>
            <span>{relativeTime(node.createdAt)}</span>
            {node.replies.length > 0 && (
              <button onClick={() => setCollapsed((c) => !c)} className="ml-1 text-ink-500 hover:text-ink-200">
                [{collapsed ? '+' : '–'}]
              </button>
            )}
          </div>
          {!collapsed && (
            <>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink-200">{node.body}</p>
              <button onClick={() => setReplying((r) => !r)} className="mt-1 text-xs font-semibold text-ink-400 hover:text-iq-300">
                {replying ? 'Cancel' : 'Reply'}
              </button>

              {replying && (
                <div className="mt-2">
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={2}
                    autoFocus
                    placeholder="Add a reply…"
                    className="w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-50 placeholder:text-ink-500 outline-none focus:border-iq-500/70"
                  />
                  <div className="mt-1 flex justify-end gap-2">
                    <button onClick={() => setReplying(false)} className="btn-ghost px-3 py-1.5 text-xs">Cancel</button>
                    <button onClick={submit} disabled={!text.trim()} className="btn-primary px-3 py-1.5 text-xs">Reply</button>
                  </div>
                </div>
              )}

              {node.replies.length > 0 && (
                <div className="mt-3 space-y-3">
                  {node.replies.map((r) => <CommentItem key={r.id} node={r} postId={postId} depth={depth + 1} />)}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
