import type {
  Part,
  VehicleProfile,
  FitmentResult,
  FitmentAttribute,
  FitmentConflict,
  PartFitmentRules,
  CompatStatus,
} from '@/types';
import { vehicleById, vehicleLabel } from '@/data/vehicles';
import { matchedVehicleId, attributeValue, humanAttribute } from './vehicleProfile';

/**
 * FITMENT VERIFICATION
 * ------------------------------------------------------------------
 * Compares a verified vehicle profile against a part's STRUCTURED fitment rules
 * and returns one of four statuses. This is deterministic rule-matching — the
 * AI never approves compatibility, and an unknown is never marked compatible.
 *
 *   GREEN  — all required attributes match verified vehicle + catalogue data
 *   RED    — a confirmed attribute conflicts with the part's requirements
 *   AMBER  — required information is missing (ask before confirming)
 *   GREY   — insufficient catalogue data to establish compatibility
 */

export const STATUS_LABEL: Record<CompatStatus, string> = {
  green: 'VERIFIED COMPATIBLE',
  red: 'INCOMPATIBLE',
  amber: 'NEEDS CONFIRMATION',
  grey: 'UNKNOWN',
};

/** The part's allowed values for an attribute, if the catalogue declares them. */
function allowedFor(rule: PartFitmentRules, attr: FitmentAttribute): string[] | undefined {
  switch (attr) {
    case 'transmission': return rule.transmissionCompatibility;
    case 'engine': return rule.engineCompatibility;
    case 'engineCode': return rule.engineCodeCompatibility;
    case 'drivetrain': return rule.drivetrainCompatibility;
    case 'body': return rule.bodyCompatibility;
    case 'series': return rule.seriesCompatibility;
    case 'buildDate': return undefined; // handled via buildDateRange
  }
}

const grey = (summary: string, reasons: string[]): FitmentResult => ({
  status: 'grey',
  label: STATUS_LABEL.grey,
  summary,
  conflicts: [],
  missing: [],
  reasons,
});

export function verifyFitment(part: Part, profile?: VehicleProfile | null): FitmentResult {
  if (!profile) return grey('Identify a vehicle to verify fitment.', ['No active vehicle profile.']);

  const rule = part.fitment;
  if (!rule || rule.dataComplete === false) {
    return grey('Catalogue fitment data is incomplete for this part.', rule?.fitmentNotes ?? [
      'The catalogue does not hold enough fitment data to verify this part — manual verification required.',
    ]);
  }

  const vehId = matchedVehicleId(profile);
  const vehName = vehId ? vehicleLabel(vehicleById(vehId)!) : [profile.make, profile.model, profile.series].filter(Boolean).join(' ');

  const conflicts: FitmentConflict[] = [];
  const missing: FitmentAttribute[] = [];
  const reasons: string[] = [];
  let incompleteData = false;

  // --- Vehicle-level gate --------------------------------------------------
  if (vehId && rule.excludedVehicles?.includes(vehId)) {
    return {
      status: 'red',
      label: STATUS_LABEL.red,
      summary: `Not compatible with the ${vehName} (excluded by the catalogue).`,
      conflicts: [],
      missing: [],
      reasons: [`This part is explicitly excluded for the ${vehName}.`],
    };
  }
  if (rule.compatibleVehicles && rule.compatibleVehicles.length) {
    if (!vehId) {
      return grey(`Cannot match the ${vehName} to the catalogue vehicle list.`, [
        'The identified vehicle could not be matched to a catalogue vehicle, so fitment cannot be confirmed.',
      ]);
    }
    if (!rule.compatibleVehicles.includes(vehId)) {
      return {
        status: 'red',
        label: STATUS_LABEL.red,
        summary: `Not catalogued for the ${vehName}.`,
        conflicts: [],
        missing: [],
        reasons: [`This part is not listed as compatible with the ${vehName}.`],
      };
    }
    reasons.push(`Catalogued for the ${vehName}.`);
  }

  // --- Year range ----------------------------------------------------------
  if (rule.yearRange && profile.year != null) {
    const { from, to } = rule.yearRange;
    if ((from != null && profile.year < from) || (to != null && profile.year > to)) {
      conflicts.push({ attribute: 'buildDate', required: `${from ?? ''}–${to ?? ''}`, vehicle: String(profile.year) });
    }
  }

  // --- Required attributes -------------------------------------------------
  for (const attr of rule.requiredAttributes ?? []) {
    const vehVal = attributeValue(profile, attr);
    if (!vehVal) {
      missing.push(attr);
      continue;
    }
    const allowed = allowedFor(rule, attr);
    if (!allowed || allowed.length === 0) {
      // Required, but the catalogue declares no constraint values → cannot verify.
      incompleteData = true;
      continue;
    }
    if (allowed.some((a) => a.toLowerCase() === vehVal.toLowerCase())) {
      reasons.push(`${humanAttribute[attr]} ${vehVal} matches the part's requirement.`);
    } else {
      conflicts.push({ attribute: attr, required: allowed.join(' / '), vehicle: vehVal });
    }
  }

  // --- Verdict -------------------------------------------------------------
  if (conflicts.length) {
    const c = conflicts[0];
    const attrName = c.attribute === 'buildDate' ? 'Year' : humanAttribute[c.attribute];
    return {
      status: 'red',
      label: STATUS_LABEL.red,
      summary: `${attrName} mismatch — this part is for ${c.required}, the vehicle is ${c.vehicle}.`,
      conflicts,
      missing,
      reasons: [...reasons, ...conflicts.map((x) => `${x.attribute === 'buildDate' ? 'Year' : humanAttribute[x.attribute]}: part requires ${x.required}, vehicle is ${x.vehicle}.`)],
    };
  }
  if (incompleteData) {
    return grey('Required fitment detail is not held in the catalogue for this part.', [
      ...reasons,
      'The catalogue is missing the compatibility values needed to verify this part — manual verification required.',
    ]);
  }
  if (missing.length) {
    return {
      status: 'amber',
      label: STATUS_LABEL.amber,
      summary: `Confirm ${missing.map((m) => humanAttribute[m].toLowerCase()).join(', ')} to verify this part.`,
      conflicts: [],
      missing,
      reasons: [...reasons, `Need to confirm: ${missing.map((m) => humanAttribute[m]).join(', ')}.`],
    };
  }
  return {
    status: 'green',
    label: STATUS_LABEL.green,
    summary: `Matches the verified configuration of the ${vehName}.`,
    conflicts: [],
    missing: [],
    reasons: reasons.length ? reasons : [`Compatible with the ${vehName}.`],
  };
}

/** Sort compatible-first (green, amber, grey, red) for result display. */
export const statusRank: Record<CompatStatus, number> = { green: 0, amber: 1, grey: 2, red: 3 };
