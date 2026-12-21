import { useMemo, useState } from 'react';
import type { VehicleProfile } from '@/types';
import { identifyByVin, buildManualProfile } from '@/services/vehicleIdentification';
import { vehicles, makes } from '@/data/vehicles';
import { demoVinExamples, demoChassisExamples } from '@/data/demoVins';
import { IconCar, IconSearch, IconWarn, IconHash } from '@/components/icons';

/** Identify the exact vehicle — by VIN/chassis (decoder) or manual entry. */
export function IdentifyVehiclePanel({ onIdentified }: { onIdentified: (p: VehicleProfile) => void }) {
  const [tab, setTab] = useState<'vin' | 'manual'>('vin');
  const [mode, setMode] = useState<'vin' | 'chassis'>('vin');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  const identify = async () => {
    if (!value.trim()) return;
    setBusy(true);
    setMsg(null);
    const res = await identifyByVin(mode === 'vin' ? { vin: value } : { chassisNumber: value });
    setBusy(false);
    if (res.profile && (res.status === 'decoded' || res.status === 'partial')) {
      onIdentified(res.profile);
    } else {
      setMsg({ kind: 'error', text: res.message });
    }
  };

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <IconCar width={18} height={18} className="text-iq-400" />
        <h2 className="font-display text-lg font-bold text-ink-50">Identify your vehicle</h2>
      </div>
      <p className="mt-1 text-sm text-ink-400">Lock in the exact vehicle first — then every part is checked against its verified configuration.</p>

      <div className="mt-4 flex gap-1 rounded-lg border border-ink-700 bg-ink-900 p-1">
        {(['vin', 'manual'] as const).map((t) => (
          <button key={t} onClick={() => { setTab(t); setMsg(null); }} className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${tab === t ? 'bg-iq-500 text-ink-950' : 'text-ink-300 hover:text-ink-50'}`}>
            {t === 'vin' ? 'By VIN / chassis' : 'Manual entry'}
          </button>
        ))}
      </div>

      {tab === 'vin' ? (
        <div className="mt-4">
          <div className="mb-2 flex gap-1 text-[11px]">
            {(['vin', 'chassis'] as const).map((m) => (
              <button key={m} onClick={() => { setMode(m); setValue(''); setMsg(null); }} className={`rounded-md border px-2 py-1 font-semibold ${mode === m ? 'border-iq-500/50 bg-iq-500/10 text-iq-300' : 'border-ink-700 text-ink-400 hover:text-ink-200'}`}>
                {m === 'vin' ? '17-char VIN' : 'Chassis / frame no.'}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={value}
              onChange={(e) => setValue(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && identify()}
              placeholder={mode === 'vin' ? 'Enter VIN or chassis number' : 'e.g. FZJ80-0012345'}
              className="input font-mono uppercase"
              maxLength={mode === 'vin' ? 20 : 24}
            />
            <button onClick={identify} disabled={busy || !value.trim()} className="btn-primary shrink-0 px-4">
              {busy ? '…' : <><IconSearch width={15} height={15} /> Identify vehicle</>}
            </button>
          </div>
          <div className="mt-2 text-[11px] text-ink-500">
            Demo {mode === 'vin' ? 'VINs' : 'chassis numbers'} — try:{' '}
            {(mode === 'vin' ? demoVinExamples : demoChassisExamples).map((v) => (
              <button key={v} onClick={() => setValue(v)} className="mx-0.5 font-mono text-iq-400 hover:underline">{v}</button>
            ))}
          </div>

          {msg && (
            <div className="mt-3 rounded-lg border border-signal-amber/40 bg-signal-amber/5 p-3 text-sm text-signal-amber">
              <div className="flex items-start gap-2"><IconWarn width={15} height={15} className="mt-0.5 shrink-0" /><span>{msg.text}</span></div>
              <button onClick={() => { setTab('manual'); setMsg(null); }} className="btn-ghost mt-2 px-3 py-1.5 text-xs">Identify manually instead</button>
            </div>
          )}
        </div>
      ) : (
        <ManualForm onSubmit={onIdentified} />
      )}
    </div>
  );
}

function ManualForm({ onSubmit }: { onSubmit: (p: VehicleProfile) => void }) {
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [series, setSeries] = useState('');
  const [year, setYear] = useState('');
  const [engine, setEngine] = useState('');
  const [engineCode, setEngineCode] = useState('');
  const [transmission, setTransmission] = useState('');
  const [drivetrain, setDrivetrain] = useState('');
  const [bodyType, setBodyType] = useState('');
  const [variant, setVariant] = useState('');
  const [buildDate, setBuildDate] = useState('');

  const modelOptions = useMemo(() => Array.from(new Set(vehicles.filter((v) => !make || v.make === make).map((v) => v.model))), [make]);
  const seriesOptions = useMemo(
    () => Array.from(new Set(vehicles.filter((v) => (!make || v.make === make) && (!model || v.model === model) && v.series).map((v) => v.series as string))),
    [make, model],
  );
  const resolved = vehicles.find((v) => v.make === make && v.model === model && (!series || v.series === series));

  const submit = () => {
    if (!make || !model) return;
    onSubmit(buildManualProfile({
      make, model,
      series: series || undefined,
      year: year ? Number(year) : undefined,
      engine: engine || undefined,
      engineCode: engineCode || undefined,
      transmission: transmission || undefined,
      drivetrain: drivetrain || undefined,
      bodyType: bodyType || undefined,
      variant: variant || undefined,
      buildDate: buildDate || undefined,
    }));
  };

  return (
    <div className="mt-4 space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Sel label="Make *" value={make} onChange={(v) => { setMake(v); setModel(''); setSeries(''); }} options={makes} />
        <Sel label="Model *" value={model} onChange={(v) => { setModel(v); setSeries(''); }} options={modelOptions} disabled={!make} />
        <Sel label="Series" value={series} onChange={setSeries} options={seriesOptions} disabled={seriesOptions.length === 0} />
        <Inp label="Year" value={year} onChange={setYear} placeholder={resolved ? `${resolved.yearFrom}–${resolved.yearTo}` : 'YYYY'} />
        <Sel label="Engine" value={engine} onChange={setEngine} options={resolved?.engines ?? []} disabled={!resolved} />
        <Inp label="Engine code" value={engineCode} onChange={setEngineCode} placeholder="e.g. 1VD-FTV" />
        <Sel label="Transmission" value={transmission} onChange={setTransmission} options={['Manual', 'Automatic']} />
        <Sel label="Drivetrain" value={drivetrain} onChange={setDrivetrain} options={['4WD', '2WD', 'AWD']} />
        <Sel label="Body type" value={bodyType} onChange={setBodyType} options={['Dual Cab Ute', 'Wagon', 'Cab Chassis', 'Single Cab']} />
        <Inp label="Build date" value={buildDate} onChange={setBuildDate} placeholder="MM/YYYY" />
        <Inp label="Variant" value={variant} onChange={setVariant} placeholder="e.g. GXL" />
      </div>
      <button onClick={submit} disabled={!make || !model} className="btn-primary mt-1 w-full">
        <IconHash width={15} height={15} /> Set vehicle
      </button>
      <p className="text-[11px] text-ink-500">Only enter what you know — the fitment check never assumes a value you leave blank.</p>
    </div>
  );
}

function Sel({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (v: string) => void; options: string[]; disabled?: boolean }) {
  return (
    <div>
      <label className="label">{label}</label>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="input appearance-none py-2 disabled:opacity-40">
        <option value="">—</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function Inp({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input py-2" />
    </div>
  );
}
