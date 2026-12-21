import { useState } from 'react';
import type { Part, FitmentResult } from '@/types';
import { CompatBadge } from './CompatBadge';
import { IconX, IconWarn, IconArrowRight } from '@/components/icons';

/**
 * Compatibility gate shown before a part can be added to a quote/order.
 *  - RED  → hard block, offer to find a compatible part.
 *  - AMBER/GREY → require a manual verification (employee + reason) that is
 *    recorded as an override before the part can proceed.
 */
export function GateModal({
  part,
  fit,
  vehicleLabel,
  onClose,
  onFindCompatible,
  onOverride,
}: {
  part: Part;
  fit: FitmentResult;
  vehicleLabel: string;
  onClose: () => void;
  onFindCompatible: () => void;
  onOverride: (reason: string, employee: string) => void;
}) {
  const [employee, setEmployee] = useState('YOUNIS SHAIKH');
  const [reason, setReason] = useState('');
  const isRed = fit.status === 'red';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconWarn width={20} height={20} className={isRed ? 'text-signal-red' : 'text-signal-amber'} />
            <h3 className="font-display text-lg font-bold text-ink-50">
              {isRed ? 'Wrong part for this vehicle' : 'Fitment not verified'}
            </h3>
          </div>
          <button onClick={onClose} className="text-ink-500 hover:text-ink-200"><IconX /></button>
        </div>

        <div className="mt-3 rounded-lg border border-ink-700 bg-ink-900/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm text-iq-400">{part.partNumber}</span>
            <CompatBadge status={fit.status} size="sm" />
          </div>
          <div className="mt-1 text-sm font-semibold text-ink-100">{part.name.split(' — ')[0]}</div>
          <div className="mt-2 text-sm text-ink-300">{fit.summary}</div>
          {fit.reasons.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-xs text-ink-400">
              {fit.reasons.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          )}
          <div className="mt-2 text-xs text-ink-500">Identified vehicle: <span className="text-ink-300">{vehicleLabel}</span></div>
        </div>

        {isRed ? (
          <div className="mt-4 flex gap-2">
            <button onClick={onFindCompatible} className="btn-primary flex-1">
              Find compatible part <IconArrowRight width={15} height={15} />
            </button>
            <button onClick={onClose} className="btn-ghost">Close</button>
          </div>
        ) : (
          <div className="mt-4">
            <p className="text-xs text-ink-400">
              This part cannot be confirmed for the vehicle. To proceed anyway, record a manual verification — it is logged with your name, reason and time.
            </p>
            <div className="mt-2 grid gap-2">
              <div>
                <label className="label">Employee</label>
                <input value={employee} onChange={(e) => setEmployee(e.target.value)} className="input py-2" />
              </div>
              <div>
                <label className="label">Reason for override *</label>
                <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Confirmed automatic with customer by phone" className="input py-2" />
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => onFindCompatible()} className="btn-ghost flex-1">Answer the check instead</button>
              <button onClick={() => onOverride(reason.trim(), employee.trim() || 'Unknown')} disabled={!reason.trim()} className="btn-primary flex-1">
                Override &amp; add
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
