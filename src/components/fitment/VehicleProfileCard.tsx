import type { VehicleProfile } from '@/types';
import { maskVin, profileLabel, isVerified } from '@/services/vehicleProfile';
import { IconCar, IconCheck, IconWarn, IconShield } from '@/components/icons';

/**
 * The active, verified vehicle shown above the parts search. Verified fields
 * carry a tick; an unverified transmission is flagged amber because it drives
 * fitment.
 */
export function VehicleProfileCard({
  profile,
  onChange,
  onVerify,
}: {
  profile: VehicleProfile;
  onChange: () => void;
  onVerify: () => void;
}) {
  const field = (label: string, value: string | number | undefined, key: string) => {
    if (value === undefined || value === '') {
      return (
        <div key={label} className="flex items-center justify-between gap-2 border-b border-ink-800 py-1 last:border-0">
          <span className="text-ink-400">{label}</span>
          <span className="flex items-center gap-1 text-signal-amber"><IconWarn width={12} height={12} /> Not verified</span>
        </div>
      );
    }
    return (
      <div key={label} className="flex items-center justify-between gap-2 border-b border-ink-800 py-1 last:border-0">
        <span className="text-ink-400">{label}</span>
        <span className="flex items-center gap-1 font-semibold text-ink-100">
          {value}
          {isVerified(profile, key) && <IconCheck width={12} height={12} className="text-signal-green" />}
        </span>
      </div>
    );
  };

  return (
    <div className="card overflow-hidden ring-1 ring-signal-green/20">
      <div className="flex items-center gap-2 border-b border-ink-700 bg-signal-green/5 px-4 py-2">
        <IconShield width={16} height={16} className="text-signal-green" />
        <span className="text-[11px] font-bold uppercase tracking-widest text-signal-green">Vehicle identified</span>
        <span className="ml-auto rounded-md border border-ink-600 bg-ink-900 px-2 py-0.5 text-[10px] font-semibold uppercase text-ink-300">
          {profile.source}
        </span>
      </div>

      <div className="flex flex-wrap gap-4 p-4">
        <div className="min-w-[180px] flex-1">
          <div className="flex items-center gap-2">
            <div className="grid h-11 w-11 place-items-center rounded-lg border border-ink-700 bg-ink-900 text-iq-400"><IconCar width={24} height={24} /></div>
            <div>
              <div className="font-display text-xl font-extrabold leading-tight text-ink-50">{profileLabel(profile)}</div>
              <div className="stat-num text-xs text-ink-400">
                {profile.vin ? <>VIN {maskVin(profile.vin)}</> : profile.chassisNumber ? <>Chassis {profile.chassisNumber}</> : 'No VIN'}
              </div>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={onChange} className="btn-ghost px-3 py-2 text-xs">Change vehicle</button>
            <button onClick={onVerify} className="btn-subtle px-3 py-2 text-xs">Verify details</button>
          </div>
        </div>

        <div className="min-w-[240px] flex-1 text-[12.5px]">
          {field('Transmission', profile.transmission, 'transmission')}
          {field('Engine', profile.engine, 'engine')}
          {field('Build date', profile.buildDate, 'buildDate')}
          {field('Drivetrain', profile.drivetrain, 'drivetrain')}
          {field('Body', profile.bodyType, 'bodyType')}
        </div>
      </div>
    </div>
  );
}
