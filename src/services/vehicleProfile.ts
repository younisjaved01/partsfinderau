import type { VehicleProfile, VehicleQuery, FitmentAttribute } from '@/types';
import { vehicleById, vehicleLabel } from '@/data/vehicles';
import { resolveVehicleId } from './catalogue';

/**
 * VEHICLE PROFILE helpers — derive display + search values from the active,
 * verified vehicle profile. No business logic beyond shaping existing data.
 */

/** Mask a VIN for display (first 4 + last 4), e.g. "JTER ··· 2345". */
export const maskVin = (vin?: string): string | undefined =>
  vin && vin.length >= 8 ? `${vin.slice(0, 4)} ··· ${vin.slice(-4)}` : vin;

export const profileLabel = (p: VehicleProfile): string =>
  [p.make, p.model, p.series].filter(Boolean).join(' ');

/** Feed the existing search/fitment flows from the profile. */
export const profileToVehicleQuery = (p: VehicleProfile): VehicleQuery => ({
  make: p.make,
  model: p.model,
  series: p.series,
  year: p.year,
  engine: p.engine,
  transmission: p.transmission,
});

export const matchedVehicleId = (p: VehicleProfile): string | undefined =>
  p.matchedVehicleId ?? resolveVehicleId({ make: p.make, model: p.model, series: p.series });

export const matchedVehicleLabel = (p: VehicleProfile): string => {
  const id = matchedVehicleId(p);
  const v = id ? vehicleById(id) : undefined;
  return v ? vehicleLabel(v) : profileLabel(p);
};

export const isVerified = (p: VehicleProfile, field: string): boolean => p.verifiedFields.includes(field);

/** The attributes a profile knows a value for (present + non-empty). */
export const knownAttributes = (p: VehicleProfile): FitmentAttribute[] => {
  const out: FitmentAttribute[] = [];
  if (p.transmission) out.push('transmission');
  if (p.engine) out.push('engine');
  if (p.engineCode) out.push('engineCode');
  if (p.drivetrain) out.push('drivetrain');
  if (p.bodyType) out.push('body');
  if (p.series) out.push('series');
  if (p.buildDate) out.push('buildDate');
  return out;
};

/** The attribute's value on the profile, as a display string. */
export const attributeValue = (p: VehicleProfile, attr: FitmentAttribute): string | undefined => {
  switch (attr) {
    case 'transmission': return p.transmission;
    case 'engine': return p.engine;
    case 'engineCode': return p.engineCode;
    case 'drivetrain': return p.drivetrain;
    case 'body': return p.bodyType;
    case 'series': return p.series;
    case 'buildDate': return p.buildDate;
  }
};

/** Ordered field descriptors for the "Complete vehicle details" screen. */
export const PROFILE_FIELDS: { key: keyof VehicleProfile; label: string }[] = [
  { key: 'make', label: 'Make' },
  { key: 'model', label: 'Model' },
  { key: 'series', label: 'Series' },
  { key: 'year', label: 'Year' },
  { key: 'buildDate', label: 'Build date' },
  { key: 'engine', label: 'Engine' },
  { key: 'engineCode', label: 'Engine code' },
  { key: 'transmission', label: 'Transmission' },
  { key: 'drivetrain', label: 'Drivetrain' },
  { key: 'bodyType', label: 'Body type' },
  { key: 'variant', label: 'Variant' },
];

export const humanAttribute: Record<FitmentAttribute, string> = {
  transmission: 'Transmission',
  engine: 'Engine',
  engineCode: 'Engine code',
  drivetrain: 'Drivetrain',
  body: 'Body type',
  series: 'Series',
  buildDate: 'Build date',
};
