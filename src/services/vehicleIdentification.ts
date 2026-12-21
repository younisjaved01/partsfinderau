import type { VehicleProfile, VinDecodeResult } from '@/types';
import { decodeVin } from './vinDecoder';
import { resolveVehicleId } from './catalogue';

/**
 * VEHICLE IDENTIFICATION
 * ------------------------------------------------------------------
 * Orchestrates identifying the exact working vehicle — by VIN/chassis (via the
 * decoder provider) or by manual entry. Keeps provider decoding separate from
 * the AI engine, and never forces the user to re-enter VIN-verified fields.
 */

/** Identify by VIN or chassis number. Ensures a catalogue match id when possible. */
export async function identifyByVin(input: { vin?: string; chassisNumber?: string }): Promise<VinDecodeResult> {
  const result = await decodeVin(input);
  if (result.profile && !result.profile.matchedVehicleId) {
    result.profile.matchedVehicleId = resolveVehicleId({
      make: result.profile.make,
      model: result.profile.model,
      series: result.profile.series,
    });
  }
  return result;
}

export interface ManualVehicleInput {
  make: string;
  model: string;
  series?: string;
  year?: number;
  buildDate?: string;
  engine?: string;
  engineCode?: string;
  transmission?: string;
  drivetrain?: string;
  bodyType?: string;
  variant?: string;
}

/**
 * Build a profile from manual entry. Every field the user actually provides is
 * recorded as verified (a human confirmation), so the fitment engine can act on
 * it — but nothing is assumed for a field left blank.
 */
export function buildManualProfile(input: ManualVehicleInput): VehicleProfile {
  const verifiedFields: string[] = [];
  (Object.keys(input) as (keyof ManualVehicleInput)[]).forEach((k) => {
    const v = input[k];
    if (v !== undefined && v !== '' && v !== null) verifiedFields.push(k);
  });

  return {
    make: input.make,
    model: input.model,
    series: input.series || undefined,
    year: input.year || undefined,
    buildDate: input.buildDate || undefined,
    engine: input.engine || undefined,
    engineCode: input.engineCode || undefined,
    transmission: input.transmission || undefined,
    drivetrain: input.drivetrain || undefined,
    bodyType: input.bodyType || undefined,
    variant: input.variant || undefined,
    source: 'Manual entry',
    confidence: 'medium',
    verifiedFields,
    matchedVehicleId: resolveVehicleId({ make: input.make, model: input.model, series: input.series }),
  };
}
