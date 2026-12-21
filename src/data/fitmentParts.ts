import type { Part, InventoryRecord } from '@/types';

/**
 * DEMONSTRATION fitment parts — the real trailing-arm counter mistake, modelled.
 *
 * These are fabricated catalogue records (MOCK-TA00x). They carry explicit,
 * structured fitment rules so the fitment-verification engine can prove a part
 * compatible or incompatible without any guessing. Not real part numbers or
 * manufacturer compatibility claims.
 */

const inv = (supplierId: string, warehouse: string, stock: number, price: number): InventoryRecord => ({
  supplierId,
  warehouse,
  stock,
  price,
  leadTime: stock > 0 ? 'Next day' : 'Backorder 5–7 days',
  quality: 'oem',
});

const LC70_YEARS = { from: 2007, to: 2024 };

export const fitmentDemoParts: Part[] = [
  {
    id: 'demo-trailing-arm-manual',
    partNumber: 'MOCK-TA001',
    oemNumber: 'MOCK-OE-TA-MAN',
    name: 'Rear Trailing Arm — Manual Transmission — Toyota LandCruiser 70 Series',
    brandId: 'br-oem-toy',
    category: 'Suspension',
    description:
      'Rear trailing arm for the Toyota LandCruiser 70 Series. Specified for MANUAL transmission models only. Demonstration record for VIN-LOCK fitment verification.',
    aliases: ['trailing arm', 'trailing arms', 'trailing-arm', 'rear trailing arm', 'radius arm'],
    fitments: [
      { vehicleId: 'veh-lc70', yearFrom: 2007, yearTo: 2024, position: 'rear', side: 'left-right', confidence: 0.96 },
    ],
    yearFrom: 2007,
    yearTo: 2024,
    position: 'rear',
    side: 'left-right',
    specs: { Material: 'Forged steel', Finish: 'Powder-coated', Transmission: 'Manual only' },
    price: 345,
    inventory: [inv('sup-outback', 'Brisbane, QLD', 6, 345), inv('sup-torque', 'Melbourne, VIC', 3, 352)],
    image: 'suspension',
    alternativeIds: [],
    crossReferences: [],
    fitment: {
      compatibleVehicles: ['veh-lc70'],
      transmissionCompatibility: ['Manual'],
      requiredAttributes: ['transmission'],
      side: 'left-right',
      position: 'rear',
      yearRange: LC70_YEARS,
      fitmentNotes: ['Fits MANUAL transmission models only.'],
      dataComplete: true,
    },
  },
  {
    id: 'demo-trailing-arm-auto',
    partNumber: 'MOCK-TA002',
    oemNumber: 'MOCK-OE-TA-AUT',
    name: 'Rear Trailing Arm — Automatic Transmission — Toyota LandCruiser 70 Series',
    brandId: 'br-oem-toy',
    category: 'Suspension',
    description:
      'Rear trailing arm for the Toyota LandCruiser 70 Series. Specified for AUTOMATIC transmission models only. Demonstration record for VIN-LOCK fitment verification.',
    aliases: ['trailing arm', 'trailing arms', 'trailing-arm', 'rear trailing arm', 'radius arm'],
    fitments: [
      { vehicleId: 'veh-lc70', yearFrom: 2007, yearTo: 2024, position: 'rear', side: 'left-right', confidence: 0.96 },
    ],
    yearFrom: 2007,
    yearTo: 2024,
    position: 'rear',
    side: 'left-right',
    specs: { Material: 'Forged steel', Finish: 'Powder-coated', Transmission: 'Automatic only' },
    price: 358,
    inventory: [inv('sup-outback', 'Brisbane, QLD', 8, 358), inv('sup-desert', 'Perth, WA', 4, 365)],
    image: 'suspension',
    alternativeIds: [],
    crossReferences: [],
    fitment: {
      compatibleVehicles: ['veh-lc70'],
      transmissionCompatibility: ['Automatic'],
      requiredAttributes: ['transmission'],
      side: 'left-right',
      position: 'rear',
      yearRange: LC70_YEARS,
      fitmentNotes: ['Fits AUTOMATIC transmission models only.'],
      dataComplete: true,
    },
  },
  {
    id: 'demo-trailing-arm-unverified',
    partNumber: 'MOCK-TA003',
    oemNumber: 'MOCK-OE-TA-UNV',
    name: 'Rear Trailing Arm — Aftermarket (fitment unverified) — LandCruiser 70 Series',
    brandId: 'br-apex',
    category: 'Suspension',
    description:
      'Aftermarket rear trailing arm listed for the LandCruiser 70 Series, but the catalogue does not yet hold the transmission/variant fitment data. Demonstration record for the GREY "unknown" state.',
    aliases: ['trailing arm', 'trailing arms', 'trailing-arm', 'rear trailing arm'],
    fitments: [
      { vehicleId: 'veh-lc70', yearFrom: 2007, yearTo: 2024, position: 'rear', side: 'left-right', confidence: 0.6, note: 'Verify fitment before ordering' },
    ],
    yearFrom: 2007,
    yearTo: 2024,
    position: 'rear',
    side: 'left-right',
    specs: { Material: 'Steel' },
    price: 289,
    inventory: [inv('sup-nationwide', 'Sydney, NSW', 5, 289)],
    image: 'suspension',
    alternativeIds: [],
    crossReferences: [],
    fitment: {
      compatibleVehicles: ['veh-lc70'],
      requiredAttributes: [],
      yearRange: LC70_YEARS,
      fitmentNotes: ['Catalogue fitment data incomplete — manual verification required.'],
      dataComplete: false,
    },
  },
];
