import type { Part, VehicleProfile, FitmentQuestion, FitmentAttribute, PartFitmentRules } from '@/types';
import { attributeValue } from './vehicleProfile';

/**
 * SMART QUESTIONNAIRE
 * ------------------------------------------------------------------
 * Generates the minimum set of clarification questions needed to resolve
 * fitment for the parts being searched — only attributes a part actually
 * requires AND that the verified profile does not already provide. VIN-verified
 * information is never re-asked.
 */

const QUESTION_TEXT: Record<FitmentAttribute, string> = {
  transmission: 'Which transmission does the vehicle have?',
  engine: 'Which engine does the vehicle have?',
  engineCode: 'Which engine code does the vehicle have?',
  drivetrain: 'Which drivetrain does the vehicle have?',
  body: 'Which body type is the vehicle?',
  series: 'Which series is the vehicle?',
  buildDate: 'What is the vehicle build date?',
};

const DEFAULT_OPTIONS: Partial<Record<FitmentAttribute, string[]>> = {
  transmission: ['Manual', 'Automatic'],
  drivetrain: ['4WD', '2WD', 'AWD'],
};

const ATTR_ORDER: FitmentAttribute[] = ['transmission', 'drivetrain', 'engine', 'engineCode', 'series', 'body', 'buildDate'];

function allowedFor(rule: PartFitmentRules, attr: FitmentAttribute): string[] | undefined {
  switch (attr) {
    case 'transmission': return rule.transmissionCompatibility;
    case 'engine': return rule.engineCompatibility;
    case 'engineCode': return rule.engineCodeCompatibility;
    case 'drivetrain': return rule.drivetrainCompatibility;
    case 'body': return rule.bodyCompatibility;
    case 'series': return rule.seriesCompatibility;
    case 'buildDate': return undefined;
  }
}

/**
 * Build the questions needed to clear up fitment across the given results.
 * Returns an empty list when nothing needs asking.
 */
export function questionsForResults(parts: Part[], profile: VehicleProfile, includeSide = true): FitmentQuestion[] {
  const questions: FitmentQuestion[] = [];

  // Vehicle attributes: required by some part AND missing on the profile.
  for (const attr of ATTR_ORDER) {
    if (attributeValue(profile, attr)) continue; // already verified — never re-ask
    const requiringParts = parts.filter((p) => p.fitment?.requiredAttributes?.includes(attr));
    if (requiringParts.length === 0) continue;

    const union = new Set<string>();
    for (const p of requiringParts) {
      for (const v of allowedFor(p.fitment!, attr) ?? []) union.add(v);
    }
    const values = union.size ? Array.from(union) : DEFAULT_OPTIONS[attr];
    if (!values || values.length === 0) continue; // no options to present

    questions.push({
      id: `q-${attr}`,
      attribute: attr,
      question: QUESTION_TEXT[attr],
      options: [...values.map((v) => ({ label: v, value: v })), { label: 'Not sure', value: '' }],
    });
  }

  // Side preference (customer choice, not a vehicle attribute) when relevant.
  if (includeSide && parts.some((p) => p.side === 'left' || p.side === 'right' || p.side === 'left-right')) {
    questions.push({
      id: 'q-side',
      attribute: 'side',
      question: 'Which side do you need?',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Right', value: 'right' },
        { label: 'Both', value: 'both' },
        { label: 'Not sure', value: '' },
      ],
    });
  }

  return questions;
}
