import { Link } from 'react-router-dom';
import type { Community, Part } from '@/types';
import { CategoryIcon, IconCar, IconExternal } from '@/components/icons';
import { PartThumb, FitmentBadge, StockBadge } from '@/components/ui';
import { bestPrice } from '@/services/inventory';
import { checkFitment } from '@/services/vehicleFitment';
import { vehicleById } from '@/data/vehicles';
import { aud } from '@/lib/format';

/** Small round avatar for a community. */
export function CommunityGlyph({ community, size = 36 }: { community: Community; size?: number }) {
  const icon = Math.round(size * 0.56);
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full border border-ink-700 bg-gradient-to-br from-ink-800 to-ink-900 text-iq-400"
      style={{ width: size, height: size }}
    >
      {community.category === 'General'
        ? <IconCar width={icon} height={icon} />
        : <CategoryIcon category={community.category} width={icon} height={icon} />}
    </div>
  );
}

/**
 * A catalogue part referenced by a post — the PARTS IQ tie-in. `compact`
 * renders an inline chip; otherwise a full card with fitment + stock + price.
 */
export function LinkedPartCard({ part, vehicleId, compact = false }: { part: Part; vehicleId?: string; compact?: boolean }) {
  const veh = vehicleId ? vehicleById(vehicleId) : undefined;
  const vq = veh ? { make: veh.make, model: veh.model, series: veh.series ?? veh.chassis } : undefined;
  const fit = vq ? checkFitment(part, vq) : null;

  if (compact) {
    return (
      <Link
        to={`/part/${part.id}`}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex max-w-full items-center gap-2 rounded-lg border border-ink-700 bg-ink-900/80 px-2 py-1 text-xs hover:border-iq-600/50"
      >
        <PartThumb part={part} size="sm" />
        <span className="min-w-0">
          <span className="block truncate font-semibold text-ink-100">{part.name.split(' — ')[0]}</span>
          <span className="font-mono text-iq-400">{part.partNumber}</span> · <span className="stat-num text-ink-200">{aud(bestPrice(part))}</span>
        </span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-900/60 p-3">
      <PartThumb part={part} size="md" />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-iq-500">Referenced part</div>
        <div className="truncate text-sm font-semibold text-ink-50">{part.name.split(' — ')[0]}</div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-iq-400">{part.partNumber}</span>
          {fit && <FitmentBadge score={fit.confidence} size="sm" />}
          <StockBadge part={part} />
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="stat-num text-sm font-bold text-ink-50">{aud(bestPrice(part))}</span>
        <Link to={`/part/${part.id}`} className="inline-flex items-center gap-1 rounded-md border border-iq-600/50 bg-iq-500/10 px-2 py-1 text-xs font-semibold text-iq-300 hover:bg-iq-500/20">
          View <IconExternal width={13} height={13} />
        </Link>
      </div>
    </div>
  );
}
