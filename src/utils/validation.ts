import type { PriorityTier, ScenarioCardDraft } from '../types/soc';
import { getTopicById } from '../data/syllabus';

/**
 * Exact field bounds mirrored verbatim from firebase-blueprint.json & firestore.rules.
 */
export const FIELD_LIMITS = {
  scenarioFront: { min: 10, max: 900 },
  conceptName: { min: 2, max: 140 },
  plainExplanation: { min: 10, max: 1200 },
  interviewAngle: { min: 5, max: 700 },
  toolOrCommand: { min: 2, max: 300 },
  sessionNote: { min: 0, max: 400 },
} as const;

// Removes invisible zero-width spaces, bidi overrides, and non-printable control chars.
const INVISIBLE_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

export function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(INVISIBLE_CHARS_RE, '').trim();
}

export type CardValidationErrors = Partial<Record<keyof ScenarioCardDraft, string>>;

export function validateCardDraft(draft: ScenarioCardDraft): CardValidationErrors {
  const errors: CardValidationErrors = {};
  const safe = draft && typeof draft === 'object' ? draft : ({} as ScenarioCardDraft);

  const topicId = cleanText(safe.topicId);
  if (!getTopicById(topicId)) {
    errors.topicId = 'Select a valid syllabus topic.';
  }

  const validTiers: PriorityTier[] = [1, 2, 3];
  if (!validTiers.includes(safe.tier)) {
    errors.tier = 'Choose Priority Tier 1, 2, or 3.';
  }

  const scenarioLen = cleanText(safe.scenarioFront).length;
  if (scenarioLen < FIELD_LIMITS.scenarioFront.min) {
    errors.scenarioFront = `Write at least ${FIELD_LIMITS.scenarioFront.min} characters so the alert scenario is clear.`;
  } else if (scenarioLen > FIELD_LIMITS.scenarioFront.max) {
    errors.scenarioFront = `Keep the scenario under ${FIELD_LIMITS.scenarioFront.max} characters.`;
  }

  const conceptLen = cleanText(safe.conceptName).length;
  if (conceptLen < FIELD_LIMITS.conceptName.min) {
    errors.conceptName = `Enter a concept name (${FIELD_LIMITS.conceptName.min}+ characters).`;
  } else if (conceptLen > FIELD_LIMITS.conceptName.max) {
    errors.conceptName = `Keep the concept name under ${FIELD_LIMITS.conceptName.max} characters.`;
  }

  const explanationLen = cleanText(safe.plainExplanation).length;
  if (explanationLen < FIELD_LIMITS.plainExplanation.min) {
    errors.plainExplanation = `Write at least ${FIELD_LIMITS.plainExplanation.min} characters for the explanation or analogy.`;
  } else if (explanationLen > FIELD_LIMITS.plainExplanation.max) {
    errors.plainExplanation = `Keep the explanation under ${FIELD_LIMITS.plainExplanation.max} characters.`;
  }

  const interviewLen = cleanText(safe.interviewAngle).length;
  if (interviewLen < FIELD_LIMITS.interviewAngle.min) {
    errors.interviewAngle = `Add the interview angle (${FIELD_LIMITS.interviewAngle.min}+ characters).`;
  } else if (interviewLen > FIELD_LIMITS.interviewAngle.max) {
    errors.interviewAngle = `Keep the interview angle under ${FIELD_LIMITS.interviewAngle.max} characters.`;
  }

  const toolLen = cleanText(safe.toolOrCommand).length;
  if (toolLen < FIELD_LIMITS.toolOrCommand.min) {
    errors.toolOrCommand = `List a tool, log source, or command (${FIELD_LIMITS.toolOrCommand.min}+ characters).`;
  } else if (toolLen > FIELD_LIMITS.toolOrCommand.max) {
    errors.toolOrCommand = `Keep the tool/command under ${FIELD_LIMITS.toolOrCommand.max} characters.`;
  }

  return errors;
}

export function sanitizeCardDraft(draft: ScenarioCardDraft): ScenarioCardDraft {
  return {
    topicId: cleanText(draft?.topicId),
    tier: draft?.tier === 2 || draft?.tier === 3 ? draft.tier : 1,
    scenarioFront: cleanText(draft?.scenarioFront).slice(0, FIELD_LIMITS.scenarioFront.max),
    conceptName: cleanText(draft?.conceptName).slice(0, FIELD_LIMITS.conceptName.max),
    plainExplanation: cleanText(draft?.plainExplanation).slice(0, FIELD_LIMITS.plainExplanation.max),
    interviewAngle: cleanText(draft?.interviewAngle).slice(0, FIELD_LIMITS.interviewAngle.max),
    toolOrCommand: cleanText(draft?.toolOrCommand).slice(0, FIELD_LIMITS.toolOrCommand.max),
  };
}

export function sanitizeSessionNote(note: string): string {
  return cleanText(note).slice(0, FIELD_LIMITS.sessionNote.max);
}
