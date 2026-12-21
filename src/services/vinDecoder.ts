import type { VehicleProfile, VinDecodeResult } from '@/types';
import { integrations, type VinDecoderProvider } from './integrations';
import { demoVinRecords, demoChassisRecords, type DemoVinRecord } from '@/data/demoVins';

/**
 * VIN DECODER (mock provider)
 * ------------------------------------------------------------------
 * Validates and decodes a VIN or manufacturer chassis number into a vehicle
 * profile. This is intentionally a MOCK with clearly-labelled demonstration
 * records — it never fabricates a configuration from an unknown VIN. A real
 * vehicle-data provider binds to `integrations.vinDecoder` later; callers use
 * {@link decodeVin} and never change.
 *
 * This decoder is deliberately independent of the AI interpretation engine:
 * vehicle identity is a data-provider fact, not an LLM guess.
 */

/** 17-char VIN, excluding I, O and Q (ISO 3779). */
const VIN_RE = /^[A-HJ-NPR-Z0-9]{17}$/;

export const normaliseVin = (s: string): string => s.toUpperCase().replace(/[\s-]/g, '');
export const normaliseChassis = (s: string): string => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

export const isValidVin = (s: string): boolean => VIN_RE.test(normaliseVin(s));

const buildProfile = (record: DemoVinRecord, source: string): VehicleProfile => ({
  ...record,
  source,
  confidence: record.confidence,
});

class MockVinDecoder implements VinDecoderProvider {
  name = 'MockVIN (demo)';

  async decode(input: { vin?: string; chassisNumber?: string }): Promise<VinDecodeResult> {
    await new Promise((r) => setTimeout(r, 400)); // simulate a provider call

    // VIN path
    if (input.vin && input.vin.trim()) {
      const vin = normaliseVin(input.vin);
      if (!VIN_RE.test(vin)) {
        return {
          status: 'invalid',
          message:
            'That does not look like a valid 17-character VIN (letters I, O and Q are not used). Check it, or identify the vehicle manually.',
        };
      }
      const record = demoVinRecords[vin];
      if (record) return { status: 'decoded', profile: buildProfile(record, 'VIN decode (mock)'), message: 'Vehicle identified from VIN.' };
      return {
        status: 'unsupported',
        message:
          'This VIN is valid but not in the demonstration data set, so the configuration cannot be verified here. In production a vehicle-data provider would decode it. Please identify the vehicle manually.',
      };
    }

    // Chassis-number path (older imports)
    if (input.chassisNumber && input.chassisNumber.trim()) {
      const key = normaliseChassis(input.chassisNumber);
      const record = demoChassisRecords[key];
      if (record) {
        const status = record.verifiedFields.includes('transmission') ? 'decoded' : 'partial';
        return { status, profile: buildProfile(record, 'Chassis decode (mock)'), message: 'Vehicle identified from chassis number.' };
      }
      return {
        status: 'unsupported',
        message: 'This chassis number is not in the demonstration data set. Please identify the vehicle manually.',
      };
    }

    return { status: 'invalid', message: 'Enter a VIN or chassis number.' };
  }
}

const mock = new MockVinDecoder();
const active = (): VinDecoderProvider => integrations.vinDecoder ?? mock;

/** Decode a VIN or chassis number via the bound provider, else the mock. */
export const decodeVin = (input: { vin?: string; chassisNumber?: string }): Promise<VinDecodeResult> =>
  active().decode(input);

export const vinDecoderName = (): string => active().name;
