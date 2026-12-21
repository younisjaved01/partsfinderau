import { useMemo, useState } from 'react';
import type { Part, FitmentResult, FitmentQuestion, VehicleProfile } from '@/types';
import { useAppStore } from '@/store/AppStore';
import { parts } from '@/data/parts';
import { supplierById } from '@/data/suppliers';
import { bestPrice, totalStock } from '@/services/inventory';
import { verifyFitment, statusRank } from '@/services/fitmentVerification';
import { matchedVehicleId, matchedVehicleLabel } from '@/services/vehicleProfile';
import { questionsForResults } from '@/services/smartQuestionnaire';
import { identifyByVin } from '@/services/vehicleIdentification';
import { IdentifyVehiclePanel } from '@/components/fitment/IdentifyVehiclePanel';
import { VehicleProfileCard } from '@/components/fitment/VehicleProfileCard';
import { SmartFitmentCheck } from '@/components/fitment/SmartFitmentCheck';
import { GateModal } from '@/components/fitment/GateModal';
import { CompleteVehicleModal } from '@/components/fitment/CompleteVehicleModal';
import { CompatBadge } from '@/components/fitment/CompatBadge';
import { IconShield, IconSearch, IconCheck, IconCart, IconWrench } from '@/components/icons';
import { aud } from '@/lib/format';

interface Result {
  part: Part;
  fit: FitmentResult;
}

const DEMOS = [
  { label: 'Automatic 79 Series (VIN)', vin: 'JTERB71J700012345', query: 'trailing arm' },
  { label: 'Unknown transmission (VIN)', vin: 'JTERB71J700099999', query: 'trailing arm' },
];

function findCandidates(q: string, profile: VehicleProfile): Part[] {
  const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  const vehId = matchedVehicleId(profile);
  return parts.filter((p) => {
    const hay = `${p.name} ${p.aliases.join(' ')} ${p.partNumber} ${p.oemNumber}`.toLowerCase();
    if (!toks.every((t) => hay.includes(t))) return false;
    if (!vehId) return true;
    return (
      p.fitments.some((f) => f.vehicleId === vehId) ||
      !!p.fitment?.compatibleVehicles?.includes(vehId) ||
      !!p.fitment?.excludedVehicles?.includes(vehId)
    );
  });
}

export function Fitment() {
  const { vehicleProfile, setVehicleProfile, clearVehicleProfile, updateProfileField, addToQuote, recordOverride } = useAppStore();

  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [gate, setGate] = useState<Result | null>(null);
  const [showComplete, setShowComplete] = useState(false);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const profile = vehicleProfile;

  const results: Result[] = useMemo(() => {
    if (!profile || !submitted) return [];
    const cands = findCandidates(submitted, profile);
    return cands
      .map((part) => ({ part, fit: verifyFitment(part, profile) }))
      .sort((a, b) => statusRank[a.fit.status] - statusRank[b.fit.status] || a.part.price - b.part.price)
      .slice(0, 16);
  }, [profile, submitted]);

  const questions: FitmentQuestion[] = useMemo(() => {
    if (!profile || results.length === 0) return [];
    return questionsForResults(results.map((r) => r.part), profile).filter(
      (q) => !(q.attribute === 'side' && answers.side !== undefined),
    );
  }, [profile, results, answers]);

  const runDemo = async (vin: string, q: string) => {
    const res = await identifyByVin({ vin });
    if (res.profile) {
      setVehicleProfile(res.profile);
      setAnswers({});
      setQuery(q);
      setSubmitted(q);
    }
  };

  const search = () => {
    setSubmitted(query.trim());
    setAnswers({});
  };

  const onIdentified = (p: VehicleProfile) => {
    setVehicleProfile(p);
    setAnswers({});
  };

  const changeVehicle = () => {
    clearVehicleProfile();
    setSubmitted('');
    setAnswers({});
  };

  const onAnswer = (q: FitmentQuestion, value: string) => {
    setAnswers((a) => ({ ...a, [q.attribute]: value }));
    if (q.attribute !== 'side' && value !== '') {
      // 'body' fitment attribute maps to the profile's bodyType field.
      const field: keyof VehicleProfile = q.attribute === 'body' ? 'bodyType' : q.attribute;
      updateProfileField(field, value);
    }
  };

  const onAdd = (r: Result) => {
    if (r.fit.status === 'green') {
      addToQuote(r.part.id, 1);
      setJustAdded(r.part.id);
      setTimeout(() => setJustAdded(null), 1500);
    } else {
      setGate(r);
    }
  };

  const vehLabel = profile ? matchedVehicleLabel(profile) : '';

  return (
    <div className="space-y-5">
      <div>
        <div className="kicker">VIN-LOCK</div>
        <h1 className="font-display text-2xl font-extrabold text-ink-50">Vehicle Fitment</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-400">
          Identify the exact vehicle, then every part is checked against its verified configuration — so a
          manual-transmission part is never sold for an automatic.
        </p>
      </div>

      {!profile ? (
        <>
          <IdentifyVehiclePanel onIdentified={onIdentified} />
          <div className="card p-4">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-ink-400">
              <IconWrench width={13} height={13} /> Try the trailing-arm demo
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMOS.map((d) => (
                <button key={d.vin} onClick={() => runDemo(d.vin, d.query)} className="btn-ghost px-3 py-2 text-xs">
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <VehicleProfileCard profile={profile} onChange={changeVehicle} onVerify={() => setShowComplete(true)} />

          {/* Part search */}
          <div className="card p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-signal-green">
              <IconShield width={14} height={14} /> Vehicle verified · {vehLabel}{profile.transmission ? ` · ${profile.transmission}` : ''}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && search()}
                placeholder="Search a part for this vehicle — e.g. trailing arm, brake pads"
                className="input"
              />
              <button onClick={search} disabled={!query.trim()} className="btn-primary shrink-0 px-4">
                <IconSearch width={15} height={15} /> Find
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['trailing arm', 'brake pads', 'shock absorber', 'wheel bearing'].map((t) => (
                <button key={t} onClick={() => { setQuery(t); setSubmitted(t); setAnswers({}); }} className="pill card-hover text-xs hover:text-iq-300">{t}</button>
              ))}
            </div>
          </div>

          {questions.length > 0 && <SmartFitmentCheck questions={questions} values={answers} onAnswer={onAnswer} />}

          {/* Results */}
          {submitted && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink-50">
                  Results for “{submitted}” <span className="font-normal text-ink-400">· {results.length} found</span>
                </h2>
              </div>
              {results.length === 0 ? (
                <div className="rounded-xl border border-dashed border-ink-700 bg-ink-900/40 px-4 py-10 text-center text-sm text-ink-400">
                  No catalogue parts matched “{submitted}” for this vehicle.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {results.map((r) => <ResultRow key={r.part.id} r={r} added={justAdded === r.part.id} onAdd={() => onAdd(r)} />)}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {gate && profile && (
        <GateModal
          part={gate.part}
          fit={gate.fit}
          vehicleLabel={`${vehLabel}${profile.transmission ? ` · ${profile.transmission}` : ''}`}
          onClose={() => setGate(null)}
          onFindCompatible={() => setGate(null)}
          onOverride={(reason, employee) => {
            recordOverride({ partId: gate.part.id, partName: gate.part.name, vehicleLabel: vehLabel, status: gate.fit.status, reason, employee });
            addToQuote(gate.part.id, 1);
            setGate(null);
          }}
        />
      )}

      {showComplete && profile && (
        <CompleteVehicleModal profile={profile} onUpdateField={updateProfileField} onClose={() => setShowComplete(false)} />
      )}
    </div>
  );
}

function ResultRow({ r, added, onAdd }: { r: Result; added: boolean; onAdd: () => void }) {
  const { part, fit } = r;
  const stock = totalStock(part);
  const inStock = part.inventory.filter((x) => x.stock > 0).sort((a, b) => a.price - b.price)[0] ?? part.inventory[0];
  const supplier = inStock ? supplierById(inStock.supplierId) : undefined;
  const isGreen = fit.status === 'green';
  const isRed = fit.status === 'red';

  return (
    <div className={`card p-4 ${isGreen ? 'ring-1 ring-signal-green/30' : ''} ${isRed ? 'opacity-70' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <CompatBadge status={fit.status} />
            <span className="font-mono text-sm text-iq-400">{part.partNumber}</span>
          </div>
          <div className="mt-1 text-sm font-bold text-ink-50">{part.name.split(' — ')[0]}</div>
          <div className={`mt-1 text-xs ${isRed ? 'text-signal-red' : fit.status === 'amber' ? 'text-signal-amber' : fit.status === 'grey' ? 'text-ink-400' : 'text-signal-green'}`}>
            {fit.summary}
          </div>
          <div className="stat-num mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-400">
            <span className="font-bold text-ink-100">{aud(bestPrice(part))}</span>
            <span>Stock: {stock > 10 ? '10+' : stock}</span>
            {supplier && <span>{supplier.name}</span>}
            {inStock && <span>{inStock.warehouse}</span>}
          </div>
        </div>
        <button
          onClick={onAdd}
          disabled={added}
          className={`shrink-0 ${isGreen ? 'btn-primary' : 'btn-ghost'} px-3 py-2 text-sm disabled:opacity-50`}
          title={isRed ? 'Incompatible — opens a warning' : undefined}
        >
          {added ? <><IconCheck width={15} height={15} /> Added</> : <><IconCart width={15} height={15} /> {isGreen ? 'Add to quote' : 'Check & add'}</>}
        </button>
      </div>
    </div>
  );
}
