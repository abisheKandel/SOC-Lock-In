import type { PriorityTier, ScenarioCardDraft } from '../types/soc';

export type CardCheckVerdict = 'strong' | 'needs_polish' | 'accuracy_issue';

export interface CardCheckSuggestions {
  scenarioFront?: string;
  conceptName?: string;
  plainExplanation?: string;
  interviewAngle?: string;
  toolOrCommand?: string;
  suggestedTier?: PriorityTier;
  tierNote?: string;
}

export interface CardCheckResult {
  overallVerdict: CardCheckVerdict;
  summary: string;
  accuracyIssues: string[];
  strengths: string[];
  suggestedImprovements: CardCheckSuggestions;
}

export async function checkCardDraftWithGemini(
  draft: ScenarioCardDraft,
): Promise<CardCheckResult> {
  const response = await fetch('/api/cards/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });

  const payload = (await response.json().catch(() => null)) as
    | { result?: CardCheckResult; error?: string }
    | null;

  if (!response.ok || !payload?.result) {
    throw new Error(
      payload?.error || 'Could not check this card right now. Please try again.',
    );
  }

  return payload.result;
}

export function applyCardSuggestions(
  current: ScenarioCardDraft,
  suggestions: CardCheckSuggestions,
  fields?: Array<keyof CardCheckSuggestions>,
): ScenarioCardDraft {
  const next = { ...current };
  const allow = (key: keyof CardCheckSuggestions) => !fields || fields.includes(key);

  if (allow('scenarioFront') && suggestions.scenarioFront?.trim()) {
    next.scenarioFront = suggestions.scenarioFront.trim();
  }
  if (allow('conceptName') && suggestions.conceptName?.trim()) {
    next.conceptName = suggestions.conceptName.trim();
  }
  if (allow('plainExplanation') && suggestions.plainExplanation?.trim()) {
    next.plainExplanation = suggestions.plainExplanation.trim();
  }
  if (allow('interviewAngle') && suggestions.interviewAngle?.trim()) {
    next.interviewAngle = suggestions.interviewAngle.trim();
  }
  if (allow('toolOrCommand') && suggestions.toolOrCommand?.trim()) {
    next.toolOrCommand = suggestions.toolOrCommand.trim();
  }
  if (
    allow('suggestedTier') &&
    (suggestions.suggestedTier === 1 ||
      suggestions.suggestedTier === 2 ||
      suggestions.suggestedTier === 3)
  ) {
    next.tier = suggestions.suggestedTier;
  }

  return next;
}
