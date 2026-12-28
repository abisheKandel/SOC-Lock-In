import type { ConfidenceRating, ScenarioCard } from '../types/soc';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MIN_EASE = 1.3;
const MAX_EASE = 3.5;
const MAX_INTERVAL_DAYS = 365;

export interface ReviewScheduleResult {
  confidence: ConfidenceRating;
  intervalDays: number;
  easeFactor: number;
  reviewCount: number;
  lastReviewedAt: Date;
  nextReviewAt: Date;
}

/**
 * Computes the next spaced-repetition interval strictly from the real current timestamp.
 * - 1 (Lost): brings the card back tomorrow (1 day) and lowers ease slightly.
 * - 3 (Shaky): brings it back in ~3 days (scaling slowly on repeats).
 * - 5 (Locked In): expands the interval progressively as real successful reviews accumulate.
 */
function safeDate(value: Date | undefined): Date {
  if (value instanceof Date && Number.isFinite(value.getTime())) return value;
  return new Date();
}

export function calculateNextReview(
  current: Pick<ScenarioCard, 'intervalDays' | 'easeFactor' | 'reviewCount'>,
  rating: ConfidenceRating,
  now: Date = new Date(),
): ReviewScheduleResult {
  const safeNow = safeDate(now);
  const safeRating: ConfidenceRating =
    rating === 1 || rating === 3 || rating === 5 ? rating : 1;
  const rawEase = Number(current?.easeFactor);
  const prevEase = clamp(Number.isFinite(rawEase) && rawEase > 0 ? rawEase : 2.3, MIN_EASE, MAX_EASE);
  const rawInterval = Number(current?.intervalDays);
  const prevInterval = Math.max(0, Number.isFinite(rawInterval) ? rawInterval : 0);
  const rawCount = Number(current?.reviewCount);
  const nextReviewCount = Math.max(0, Math.floor(Number.isFinite(rawCount) ? rawCount : 0)) + 1;

  let intervalDays: number;
  let easeFactor: number;

  if (safeRating === 1) {
    intervalDays = 1;
    easeFactor = clamp(Number((prevEase - 0.2).toFixed(2)), MIN_EASE, MAX_EASE);
  } else if (safeRating === 3) {
    if (prevInterval <= 1) {
      intervalDays = 3;
    } else {
      intervalDays = clamp(Math.round(prevInterval * 1.35), 3, MAX_INTERVAL_DAYS);
    }
    easeFactor = clamp(Number((prevEase - 0.05).toFixed(2)), MIN_EASE, MAX_EASE);
  } else {
    // safeRating === 5 (Locked In)
    if (prevInterval === 0) {
      intervalDays = 7;
    } else if (prevInterval === 1) {
      intervalDays = 4;
    } else if (prevInterval <= 3) {
      intervalDays = 8;
    } else {
      intervalDays = clamp(Math.round(prevInterval * prevEase), 7, MAX_INTERVAL_DAYS);
    }
    easeFactor = clamp(Number((prevEase + 0.1).toFixed(2)), MIN_EASE, MAX_EASE);
  }

  const nextReviewAt = new Date(safeNow.getTime() + intervalDays * MS_PER_DAY);

  return {
    confidence: safeRating,
    intervalDays,
    easeFactor,
    reviewCount: nextReviewCount,
    lastReviewedAt: safeNow,
    nextReviewAt,
  };
}

export function getPreviewIntervals(
  card: Pick<ScenarioCard, 'intervalDays' | 'easeFactor' | 'reviewCount'>,
  now: Date = new Date(),
): Record<ConfidenceRating, number> {
  const safeNow = safeDate(now);
  return {
    1: calculateNextReview(card, 1, safeNow).intervalDays,
    3: calculateNextReview(card, 3, safeNow).intervalDays,
    5: calculateNextReview(card, 5, safeNow).intervalDays,
  };
}

export function isCardDue(card: Pick<ScenarioCard, 'nextReviewAt'>, now: Date = new Date()): boolean {
  const dueMs = card?.nextReviewAt instanceof Date ? card.nextReviewAt.getTime() : NaN;
  if (!Number.isFinite(dueMs)) return false;
  return dueMs <= safeDate(now).getTime();
}

/**
 * Prioritizes overdue cards, then Tier 1 before Tier 2/3, then lower confidence first.
 */
export function sortReviewQueue(cards: ScenarioCard[], now: Date = new Date()): ScenarioCard[] {
  const safeNow = safeDate(now);
  return [...cards].sort((a, b) => {
    const aDue = isCardDue(a, safeNow) ? 0 : 1;
    const bDue = isCardDue(b, safeNow) ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    if (a.tier !== b.tier) return a.tier - b.tier;
    const aMs = a.nextReviewAt instanceof Date && Number.isFinite(a.nextReviewAt.getTime())
      ? a.nextReviewAt.getTime()
      : Number.MAX_SAFE_INTEGER;
    const bMs = b.nextReviewAt instanceof Date && Number.isFinite(b.nextReviewAt.getTime())
      ? b.nextReviewAt.getTime()
      : Number.MAX_SAFE_INTEGER;
    if (aMs !== bMs) return aMs - bMs;
    return a.confidence - b.confidence;
  });
}

export function formatDueLabel(nextReviewAt: Date, now: Date = new Date()): string {
  const dueMs = nextReviewAt instanceof Date ? nextReviewAt.getTime() : NaN;
  if (!Number.isFinite(dueMs)) return 'No due date';
  const diffMs = dueMs - safeDate(now).getTime();
  if (diffMs <= 0) {
    const overdueDays = Math.floor(Math.abs(diffMs) / MS_PER_DAY);
    return overdueDays >= 1 ? `Overdue ${overdueDays}d` : 'Due now';
  }
  const days = Math.ceil(diffMs / MS_PER_DAY);
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days}d`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}
