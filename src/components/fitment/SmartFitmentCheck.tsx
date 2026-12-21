import type { FitmentQuestion } from '@/types';
import { IconWarn } from '@/components/icons';

/**
 * SMART FITMENT CHECK — the dynamic clarification questionnaire. Shown only
 * when the catalogue needs information the vehicle profile does not yet confirm.
 */
export function SmartFitmentCheck({
  questions,
  values,
  onAnswer,
}: {
  questions: FitmentQuestion[];
  values: Record<string, string>;
  onAnswer: (q: FitmentQuestion, value: string) => void;
}) {
  if (questions.length === 0) return null;
  return (
    <div className="card border-signal-amber/30 bg-signal-amber/[0.03] p-4">
      <div className="flex items-center gap-2">
        <IconWarn width={16} height={16} className="text-signal-amber" />
        <span className="text-[11px] font-bold uppercase tracking-widest text-signal-amber">Smart fitment check</span>
      </div>
      <p className="mt-1 text-sm font-semibold text-ink-100">Before we confirm your part…</p>
      <p className="text-xs text-ink-400">Answer only what the VIN couldn’t confirm — we never ask you to repeat verified details.</p>

      <div className="mt-3 space-y-3">
        {questions.map((q, i) => (
          <div key={q.id}>
            <div className="mb-1.5 text-sm font-semibold text-ink-100">
              <span className="text-ink-500">Question {i + 1}:</span> {q.question}
            </div>
            <div className="flex flex-wrap gap-2">
              {q.options.map((o) => {
                const isSelected = values[q.attribute] !== undefined && values[q.attribute] === o.value;
                return (
                  <button
                    key={o.label}
                    onClick={() => onAnswer(q, o.value)}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
                      isSelected
                        ? 'border-iq-500/60 bg-iq-500/15 text-iq-200'
                        : 'border-ink-700 bg-ink-900 text-ink-200 hover:border-ink-500'
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
