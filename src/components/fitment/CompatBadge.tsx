import type { CompatStatus } from '@/types';
import { STATUS_LABEL } from '@/services/fitmentVerification';
import { IconCheck, IconX, IconWarn } from '@/components/icons';

const META: Record<CompatStatus, { cls: string; Icon: (p: { width?: number; height?: number }) => JSX.Element }> = {
  green: { cls: 'border-signal-green/50 bg-signal-green/10 text-signal-green', Icon: IconCheck },
  red: { cls: 'border-signal-red/50 bg-signal-red/10 text-signal-red', Icon: IconX },
  amber: { cls: 'border-signal-amber/50 bg-signal-amber/10 text-signal-amber', Icon: IconWarn },
  grey: { cls: 'border-ink-600 bg-ink-800 text-ink-300', Icon: IconWarn },
};

export function CompatBadge({ status, size = 'md' }: { status: CompatStatus; size?: 'sm' | 'md' }) {
  const { cls, Icon } = META[status];
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]';
  const ic = size === 'sm' ? 11 : 13;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border font-bold uppercase tracking-wide ${pad} ${cls}`}>
      <Icon width={ic} height={ic} />
      {STATUS_LABEL[status]}
    </span>
  );
}
