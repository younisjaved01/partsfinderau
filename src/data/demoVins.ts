import type { VehicleProfile } from '@/types';

/**
 * DEMONSTRATION VIN / CHASSIS RECORDS — mock data only.
 *
 * These are fabricated records for the VIN-LOCK demo. They are NOT real Toyota
 * (or other) VINs and make no actual manufacturer compatibility claim. A real
 * build connects a vehicle-data provider (Infomedia / AutoGrab / PARts
 * Australia) behind the same decoder interface; see services/vinDecoder.ts.
 */

/** A decoded record is a partial profile plus which fields the source verified. */
export type DemoVinRecord = Omit<VehicleProfile, 'source' | 'confidence'> & {
  confidence: VehicleProfile['confidence'];
};

/** 17-character VINs. */
export const demoVinRecords: Record<string, DemoVinRecord> = {
  // Supported — fully decoded, AUTOMATIC transmission (the trailing-arm scenario).
  JTERB71J700012345: {
    vin: 'JTERB71J700012345',
    make: 'Toyota',
    model: 'LandCruiser',
    series: '70 Series',
    year: 2018,
    buildDate: '03/2018',
    engine: '4.5L Diesel V8',
    engineCode: '1VD-FTV',
    transmission: 'Automatic',
    drivetrain: '4WD',
    bodyType: 'Cab Chassis',
    variant: 'GXL',
    matchedVehicleId: 'veh-lc70',
    verifiedFields: ['make', 'model', 'series', 'year', 'buildDate', 'engine', 'engineCode', 'transmission', 'drivetrain', 'bodyType', 'variant'],
    confidence: 'high',
  },
  // Supported — decodes, but the source does NOT confirm transmission (unknown).
  JTERB71J700099999: {
    vin: 'JTERB71J700099999',
    make: 'Toyota',
    model: 'LandCruiser',
    series: '70 Series',
    year: 2017,
    buildDate: '08/2017',
    engine: '4.5L Diesel V8',
    engineCode: '1VD-FTV',
    drivetrain: '4WD',
    bodyType: 'Wagon',
    matchedVehicleId: 'veh-lc70',
    // transmission intentionally omitted — the system must ask, not assume.
    verifiedFields: ['make', 'model', 'series', 'year', 'buildDate', 'engine', 'engineCode', 'drivetrain', 'bodyType'],
    confidence: 'high',
  },
  // Supported — Hilux, automatic.
  MR0FB29G201055555: {
    vin: 'MR0FB29G201055555',
    make: 'Toyota',
    model: 'Hilux',
    series: 'GUN126',
    year: 2020,
    buildDate: '05/2020',
    engine: '2.8L Diesel',
    engineCode: '1GD-FTV',
    transmission: 'Automatic',
    drivetrain: '4WD',
    bodyType: 'Dual Cab Ute',
    variant: 'SR5',
    matchedVehicleId: 'veh-hilux',
    verifiedFields: ['make', 'model', 'series', 'year', 'buildDate', 'engine', 'engineCode', 'transmission', 'drivetrain', 'bodyType', 'variant'],
    confidence: 'high',
  },
};

/** Manufacturer frame / chassis numbers (older imports), where supported. */
export const demoChassisRecords: Record<string, DemoVinRecord> = {
  // Older grey-import 80 Series — partial decode, transmission not confirmed.
  FZJ800012345: {
    chassisNumber: 'FZJ80-0012345',
    make: 'Toyota',
    model: 'LandCruiser',
    series: '80 Series',
    year: 1994,
    engine: '4.5L Petrol',
    engineCode: '1FZ-FE',
    drivetrain: '4WD',
    bodyType: 'Wagon',
    matchedVehicleId: 'veh-lc80',
    verifiedFields: ['make', 'model', 'series', 'year', 'engine', 'engineCode', 'drivetrain', 'bodyType'],
    confidence: 'medium',
  },
};

/** Plates/numbers a demo user can try. */
export const demoVinExamples = Object.keys(demoVinRecords);
export const demoChassisExamples = ['FZJ80-0012345'];
