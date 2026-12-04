import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import type { PostFlair } from '@/types';
import { useAppStore } from '@/store/AppStore';
import { vehicles, vehicleLabel } from '@/data/vehicles';
import { browseCatalogue } from '@/services/catalogue';
import { IconX } from '@/components/icons';

const FLAIRS: PostFlair[] = ['Discussion', 'Question', 'Help', 'Build', 'Guide', 'Buy/Sell', 'News'];

export function CreatePostModal({ defaultCommunityId, onClose }: { defaultCommunityId?: string; onClose: () => void }) {
  const navigate = useNavigate();
  const { state, createPost } = useAppStore();

  const [communityId, setCommunityId] = useState(defaultCommunityId ?? state.communities[0]?.id ?? '');
  const [flair, setFlair] = useState<PostFlair>('Discussion');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [partId, setPartId] = useState('');

  const partOptions = useMemo(() => {
    if (!vehicleId) return [];
    const v = vehicles.find((x) => x.id === vehicleId);
    if (!v) return [];
    return browseCatalogue({ vehicle: { make: v.make, model: v.model, series: v.series ?? v.chassis } })
      .map((p) => ({ id: p.id, label: `${p.partNumber} · ${p.name.split(' — ')[0]}` }));
  }, [vehicleId]);

  const canPost = communityId && title.trim().length > 2;

  const submit = () => {
    if (!canPost) return;
    const post = createPost({
      communityId,
      title: title.trim(),
      body: body.trim(),
      flair,
      vehicleId: vehicleId || undefined,
      partId: partId || undefined,
    });
    onClose();
    navigate(`/community/post/${post.id}`);
  };

  const field = 'w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-50 placeholder:text-ink-500 outline-none focus:border-iq-500/70';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="card my-8 w-full max-w-xl"
      >
        <div className="flex items-center justify-between border-b border-ink-700 px-5 py-3">
          <div>
            <div className="kicker">Community</div>
            <h2 className="font-display text-lg font-bold text-ink-50">Create a post</h2>
          </div>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-100"><IconX /></button>
        </div>

        <div className="space-y-3 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Community</label>
              <select value={communityId} onChange={(e) => setCommunityId(e.target.value)} className={field}>
                {state.communities.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.title}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Flair</label>
              <select value={flair} onChange={(e) => setFlair(e.target.value as PostFlair)} className={field}>
                {FLAIRS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Title *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="An interesting, specific title" className={field} />
          </div>
          <div>
            <label className="label">Body</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Share the details…" className={field} />
          </div>

          <div className="rounded-lg border border-ink-700 bg-ink-900/50 p-3">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-widest text-ink-400">Reference a part (optional)</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select value={vehicleId} onChange={(e) => { setVehicleId(e.target.value); setPartId(''); }} className={field}>
                <option value="">No vehicle</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{vehicleLabel(v)}</option>)}
              </select>
              <select value={partId} onChange={(e) => setPartId(e.target.value)} disabled={!vehicleId} className={`${field} disabled:opacity-50`}>
                <option value="">{vehicleId ? `No part — ${partOptions.length} available` : 'Pick a vehicle first'}</option>
                {partOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-ink-700 px-5 py-3">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={submit} disabled={!canPost} className="btn-primary">Post</button>
        </div>
      </motion.div>
    </div>
  );
}
