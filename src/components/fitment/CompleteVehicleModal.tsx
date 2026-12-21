import { useState } from 'react';
import type { VehicleProfile } from '@/types';
import { PROFILE_FIELDS, isVerified } from '@/services/vehicleProfile';
import { IconX, IconCheck } from '@/components/icons';

const SELECTS: Partial<Record<keyof VehicleProfile, string[]>> = {
  transmission: ['Manual', 'Automatic'],
  drivetrain: ['4WD', '2WD', 'AWD'],
  bodyType: ['Dual Cab Ute', 'Wagon', 'Cab Chassis', 'Single Cab'],
};

/**
 * COMPLETE VEHICLE DETAILS — verified fields are read-only; anything missing is
 * asked for. Saving a field marks it verified and recomputes fitment.
 */
export function CompleteVehicleModal({
  profile,
  onUpdateField,
  onClose,
}: {
  profile: VehicleProfile;
  onUpdateField: (field: keyof VehicleProfile, value: string | number) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>({});

  const save = (key: keyof VehicleProfile) => {
    const v = draft[key];
    if (v === undefined || v === '') return;
    onUpdateField(key, key === 'year' ? Number(v) : v);
    setDraft((d) => ({ ...d, [key]: '' }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink-50">Complete vehicle details</h3>
          <button onClick={onClose} className="text-ink-500 hover:text-ink-200"><IconX /></button>
        </div>
        <p className="mt-1 text-xs text-ink-400">Verified details are locked. Fill anything missing to improve fitment accuracy.</p>

        <div className="mt-4 max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
          {PROFILE_FIELDS.map(({ key, label }) => {
            const value = profile[key] as string | number | undefined;
            const verified = isVerified(profile, key) && value !== undefined && value !== '';
            if (verified) {
              return (
                <div key={key} className="flex items-center justify-between gap-2 rounded-lg border border-ink-800 bg-ink-900/40 px-3 py-2 text-sm">
                  <span className="text-ink-400">{label}</span>
                  <span className="flex items-center gap-1.5 font-semibold text-ink-100">{value} <IconCheck width={14} height={14} className="text-signal-green" /></span>
                </div>
              );
            }
            const options = SELECTS[key];
            return (
              <div key={key} className="flex items-center gap-2 rounded-lg border border-signal-amber/30 bg-signal-amber/[0.03] px-3 py-2 text-sm">
                <span className="w-28 shrink-0 text-ink-300">{label}</span>
                {options ? (
                  <select value={draft[key] ?? ''} onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))} className="input appearance-none py-1.5">
                    <option value="">Select…</option>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input value={draft[key] ?? ''} onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))} className="input py-1.5" placeholder="Enter…" />
                )}
                <button onClick={() => save(key)} disabled={!draft[key]} className="btn-subtle shrink-0 px-3 py-1.5 text-xs disabled:opacity-40">Save</button>
              </div>
            );
          })}
        </div>

        <button onClick={onClose} className="btn-primary mt-4 w-full">Done</button>
      </div>
    </div>
  );
}
