import type {
  ClarityRanking,
  PriorityTier,
  ReviewLog,
  ScenarioCard,
  ScheduleBlockDefinition,
  ScheduleMode,
  SessionLog,
  SyllabusTopic,
  TierStats,
  TopicStats,
  WeeklySummary,
} from '../types/soc';
import { SYLLABUS_TOPICS, TIER_METADATA } from '../data/syllabus';
import { isCardDue } from './spacedRepetition';

export const HOLIDAY_BLOCKS: ScheduleBlockDefinition[] = [
  {
    id: 'h-recall',
    blockType: 'active_recall',
    title: 'Block 1 — Active Recall',
    defaultMinutes: 35,
    rangeLabel: '30–45 min',
    description: 'Work through 5–8 due Scenario Concept Cards before opening notes.',
  },
  {
    id: 'h-deep',
    blockType: 'deep_concept',
    title: 'Block 2 — Deep Concept Revision',
    defaultMinutes: 90,
    rangeLabel: '90 min',
    description: 'Focus strictly on 1–2 syllabus topics (Google cert or core notes).',
  },
  {
    id: 'h-break',
    blockType: 'break',
    title: 'Mandatory Break',
    defaultMinutes: 20,
    rangeLabel: '15–30 min',
    description: 'Step away from the screen completely. Walk, hydrate, reset focus.',
    isMandatoryBreak: true,
  },
  {
    id: 'h-lab',
    blockType: 'hands_on_lab',
    title: 'Block 3 — Hands-on Proof / Lab',
    defaultMinutes: 90,
    rangeLabel: '90 min',
    description: 'Apply concepts in a Google lab, TryHackMe room, Wireshark, or Linux CLI.',
  },
  {
    id: 'h-wrap',
    blockType: 'wrap_up',
    title: 'Block 4 — Mistake Conversion & Wrap-Up',
    defaultMinutes: 35,
    rangeLabel: '30–45 min',
    description: 'Turn today’s mistakes into 2–3 new Scenario Cards and pick tomorrow’s focus.',
  },
];

export const FINAL_YEAR_BLOCKS: ScheduleBlockDefinition[] = [
  {
    id: 'f-recall',
    blockType: 'active_recall',
    title: 'Active Recall Warm-Up',
    defaultMinutes: 10,
    rangeLabel: '10 min',
    description: 'Clear 2–4 due Scenario Cards to keep recall sharp between classes.',
  },
  {
    id: 'f-concept',
    blockType: 'deep_concept',
    title: 'Focused Concept Review',
    defaultMinutes: 25,
    rangeLabel: '20–30 min',
    description: 'Revise one narrow SOC concept without overloading coursework weeks.',
  },
  {
    id: 'f-lab',
    blockType: 'hands_on_lab',
    title: 'Short Practical Check',
    defaultMinutes: 15,
    rangeLabel: '15–20 min',
    description: 'Inspect one log snippet, PCAP filter, or CLI exercise.',
  },
  {
    id: 'f-wrap',
    blockType: 'wrap_up',
    title: 'Quick Card Capture',
    defaultMinutes: 5,
    rangeLabel: '5 min',
    description: 'Add 1 Scenario Card from anything that felt shaky today.',
  },
];

export const MODE_CONFIG: Record<
  ScheduleMode,
  {
    label: string;
    periodLabel: string;
    cadenceLabel: string;
    defaultDeepDayTarget: number;
    defaultSavedDayTarget: number;
    deepDayMinutesThreshold: number;
    blocks: ScheduleBlockDefinition[];
    summary: string;
  }
> = {
  holiday: {
    label: 'Holiday Mode',
    periodLabel: 'Now – May',
    cadenceLabel: '3–4 Deep Days / week · ~4.5h study + break',
    defaultDeepDayTarget: 3,
    defaultSavedDayTarget: 5,
    deepDayMinutesThreshold: 180,
    blocks: HOLIDAY_BLOCKS,
    summary:
      'Structured anti-boredom blocks to build strong Tier 1 & 2 readiness before final year begins.',
  },
  final_year: {
    label: 'Final Year Mode',
    periodLabel: 'June Onward',
    cadenceLabel: '3–4 days / week · 30–60 min',
    defaultDeepDayTarget: 3,
    defaultSavedDayTarget: 4,
    deepDayMinutesThreshold: 30,
    blocks: FINAL_YEAR_BLOCKS,
    summary:
      'Sustainable pace designed to preserve SOC sharpness alongside university deadlines without guilt.',
  },
};

/**
 * Formats a Date into local YYYY-MM-DD so days match the user's real wall clock.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateKey(dateKey: unknown): dateKey is string {
  if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}

export function parseLocalDateKey(dateKey: string): Date {
  if (!isValidDateKey(dateKey)) {
    return new Date(NaN);
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Returns Monday..Sunday date keys for the real week containing `now`.
 */
export function getWeekRange(now: Date = new Date()): { startKey: string; endKey: string } {
  const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return {
    startKey: toLocalDateKey(monday),
    endKey: toLocalDateKey(sunday),
  };
}

export function calculateStreakDays(savedDateKeys: Set<string>, now: Date = new Date()): number {
  if (savedDateKeys.size === 0) return 0;

  const todayKey = toLocalDateKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  // Streak continues if today OR yesterday is logged; otherwise it's truthfully 0.
  let cursor: Date;
  if (savedDateKeys.has(todayKey)) {
    cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (savedDateKeys.has(yesterdayKey)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (savedDateKeys.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return streak;
}

export function calculateWeeklySummary(
  sessions: SessionLog[],
  reviews: ReviewLog[],
  mode: ScheduleMode,
  now: Date = new Date(),
): WeeklySummary {
  const { startKey, endKey } = getWeekRange(now);
  const todayKey = toLocalDateKey(now);
  const threshold = MODE_CONFIG[mode].deepDayMinutesThreshold;

  const minutesByDay = new Map<string, number>();
  const savedDateKeys = new Set<string>();
  const reviewsByDay = new Map<string, number>();

  for (const rev of reviews) {
    if (!isValidDateKey(rev.dateKey)) continue;
    reviewsByDay.set(rev.dateKey, (reviewsByDay.get(rev.dateKey) ?? 0) + 1);
    if (rev.studyMode === 'low_energy' && (reviewsByDay.get(rev.dateKey) ?? 0) >= 2) {
      savedDateKeys.add(rev.dateKey);
    }
  }

  let totalStudyMinutes = 0;
  let totalBlocksLogged = 0;

  for (const session of sessions) {
    if (!isValidDateKey(session.dateKey)) continue;
    const rawDuration = Number(session.durationMinutes);
    const safeMinutes =
      Number.isFinite(rawDuration) && rawDuration > 0 ? Math.min(rawDuration, 1440) : 0;
    const countsAsStudy = session.blockType !== 'break';
    if (countsAsStudy && safeMinutes > 0) {
      minutesByDay.set(
        session.dateKey,
        (minutesByDay.get(session.dateKey) ?? 0) + safeMinutes,
      );
    }
    if (session.countsAsSavedDay) {
      savedDateKeys.add(session.dateKey);
    }

    if (session.dateKey >= startKey && session.dateKey <= endKey) {
      if (countsAsStudy && safeMinutes > 0) {
        totalStudyMinutes += safeMinutes;
      }
      totalBlocksLogged += 1;
    }
  }

  // Completing 2+ real reviews in a day also counts as a Saved Day automatically.
  for (const [dateKey, count] of reviewsByDay.entries()) {
    if (count >= 2) {
      savedDateKeys.add(dateKey);
    }
  }

  // Evaluate Deep Days strictly inside the current week.
  let deepDaysCount = 0;
  let savedDaysCount = 0;

  const monday = parseLocalDateKey(startKey);
  for (let i = 0; i < 7; i += 1) {
    const dayDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const key = toLocalDateKey(dayDate);
    const mins = minutesByDay.get(key) ?? 0;
    if (mins >= threshold) {
      deepDaysCount += 1;
      savedDateKeys.add(key);
    }
    if (savedDateKeys.has(key)) {
      savedDaysCount += 1;
    }
  }

  const totalReviewsThisWeek = reviews.filter(
    (r) => r.dateKey >= startKey && r.dateKey <= endKey,
  ).length;

  const todayMinutes = minutesByDay.get(todayKey) ?? 0;
  const todayIsDeepDay = todayMinutes >= threshold;
  const todayIsSavedDay = savedDateKeys.has(todayKey);

  return {
    weekStartKey: startKey,
    weekEndKey: endKey,
    deepDaysCount,
    savedDaysCount,
    totalStudyMinutes,
    totalBlocksLogged,
    totalReviewsThisWeek,
    activeStreakDays: calculateStreakDays(savedDateKeys, now),
    todayMinutes,
    todayIsSavedDay,
    todayIsDeepDay,
  };
}

export function calculateTopicStats(
  cards: ScenarioCard[],
  now: Date = new Date(),
  topics: SyllabusTopic[] = SYLLABUS_TOPICS,
): TopicStats[] {
  return topics.map((topic) => {
    const linked = cards.filter((c) => c.topicId === topic.id);
    const reviewed = linked.filter(
      (c) =>
        Number.isFinite(c.reviewCount) &&
        c.reviewCount > 0 &&
        (c.confidence === 1 || c.confidence === 3 || c.confidence === 5),
    );
    const due = linked.filter((c) => isCardDue(c, now));
    const locked = reviewed.filter((c) => c.confidence === 5);

    const avg =
      reviewed.length > 0
        ? Number((reviewed.reduce((acc, c) => acc + c.confidence, 0) / reviewed.length).toFixed(1))
        : null;

    let status: TopicStats['status'] = 'not_started';
    if (reviewed.length === 0 && linked.length > 0) {
      status = 'in_progress';
    } else if (avg !== null) {
      if (avg >= 4.2) status = 'locked_in';
      else if (avg >= 2.5) status = 'shaky';
      else status = 'in_progress';
    }

    return {
      topic,
      totalCards: linked.length,
      reviewedCards: reviewed.length,
      dueCards: due.length,
      lockedCards: locked.length,
      averageConfidence: avg,
      status,
    };
  });
}

export function calculateTierStats(
  topicStats: TopicStats[],
): Record<PriorityTier, TierStats> {
  const build = (tier: PriorityTier): TierStats => {
    const rows = topicStats.filter((row) => row.topic.tier === tier);
    const totalTopics = rows.length;
    const topicsWithCards = rows.filter((r) => r.totalCards > 0).length;
    const topicsReviewed = rows.filter((r) => r.reviewedCards > 0).length;
    const topicsLockedIn = rows.filter((r) => r.status === 'locked_in').length;
    const totalCards = rows.reduce((sum, r) => sum + r.totalCards, 0);
    const reviewedCards = rows.reduce((sum, r) => sum + r.reviewedCards, 0);
    const dueCards = rows.reduce((sum, r) => sum + r.dueCards, 0);

    const weightedSum = rows.reduce(
      (sum, r) => sum + (r.averageConfidence !== null ? r.averageConfidence * r.reviewedCards : 0),
      0,
    );
    const averageConfidence =
      reviewedCards > 0 ? Number((weightedSum / reviewedCards).toFixed(1)) : null;

    // Completion reflects truthful locked-in topics / total topics (0% until real reviews lock in).
    const completionPercent =
      totalTopics > 0 ? Math.round((topicsLockedIn / totalTopics) * 100) : 0;

    return {
      tier,
      label: TIER_METADATA[tier].label,
      subtitle: TIER_METADATA[tier].subtitle,
      totalTopics,
      topicsWithCards,
      topicsReviewed,
      topicsLockedIn,
      totalCards,
      reviewedCards,
      dueCards,
      averageConfidence,
      completionPercent,
    };
  };

  return {
    1: build(1),
    2: build(2),
    3: build(3),
  };
}

/**
 * Tier 2 advisory gate: stays locked until at least 60% of Tier 1 topics have a reviewed card
 * AND Tier 1 average confidence is at least 3.5.
 */
export function evaluateTier2Gate(tier1: TierStats): {
  isGated: boolean;
  reason: string;
  requiredReviewedTopics: number;
  requiredConfidence: number;
} {
  const requiredReviewedTopics = Math.ceil(tier1.totalTopics * 0.6);
  const requiredConfidence = 3.5;
  const hasTopicCoverage = tier1.topicsReviewed >= requiredReviewedTopics;
  const hasConfidence = (tier1.averageConfidence ?? 0) >= requiredConfidence;

  if (hasTopicCoverage && hasConfidence) {
    return {
      isGated: false,
      reason: 'Tier 1 foundations meet the readiness threshold.',
      requiredReviewedTopics,
      requiredConfidence,
    };
  }

  return {
    isGated: true,
    reason: `Review at least ${requiredReviewedTopics} of ${tier1.totalTopics} Tier 1 topics and reach ${requiredConfidence.toFixed(1)}/5 average confidence before focusing heavily on Tier 2.`,
    requiredReviewedTopics,
    requiredConfidence,
  };
}

export function getRecommendedTopicId(
  topicStats: TopicStats[],
  tier2Unlocked: boolean,
): string {
  const tiers: PriorityTier[] = tier2Unlocked ? [1, 2, 3] : [1];

  for (const tier of tiers) {
    const dueTopic = topicStats.find((t) => t.topic.tier === tier && t.dueCards > 0);
    if (dueTopic) return dueTopic.topic.id;

    const shakyTopic = topicStats.find(
      (t) => t.topic.tier === tier && (t.status === 'shaky' || t.status === 'in_progress'),
    );
    if (shakyTopic) return shakyTopic.topic.id;

    const unstartedTopic = topicStats.find((t) => t.topic.tier === tier && t.status === 'not_started');
    if (unstartedTopic) return unstartedTopic.topic.id;
  }

  return SYLLABUS_TOPICS[0].id;
}

export function formatMinutesLabel(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0m';
  const rounded = Math.round(minutes);
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Ranks topics strictly from real reviewed card confidence scores.
 * - unclear: reviewed topics with avg confidence < 4.0 (weakest first, then Tier priority)
 * - clear: reviewed topics with avg confidence >= 4.0 (strongest first, then more reviewed cards)
 * - unassessed: topics with 0 reviewed cards (never labeled weak or clear; sorted by Tier then order)
 */
export function rankTopicsByClarity(topicStats: TopicStats[]): ClarityRanking {
  const unclear: TopicStats[] = [];
  const clear: TopicStats[] = [];
  const unassessed: TopicStats[] = [];

  for (const row of topicStats) {
    if (row.reviewedCards === 0 || row.averageConfidence === null) {
      unassessed.push(row);
    } else if (row.averageConfidence >= 4.0) {
      clear.push(row);
    } else {
      unclear.push(row);
    }
  }

  unclear.sort((a, b) => {
    const confDiff = (a.averageConfidence ?? 0) - (b.averageConfidence ?? 0);
    if (confDiff !== 0) return confDiff;
    if (a.topic.tier !== b.topic.tier) return a.topic.tier - b.topic.tier;
    if (b.dueCards !== a.dueCards) return b.dueCards - a.dueCards;
    return a.topic.order - b.topic.order;
  });

  clear.sort((a, b) => {
    const confDiff = (b.averageConfidence ?? 0) - (a.averageConfidence ?? 0);
    if (confDiff !== 0) return confDiff;
    if (b.reviewedCards !== a.reviewedCards) return b.reviewedCards - a.reviewedCards;
    if (a.topic.tier !== b.topic.tier) return a.topic.tier - b.topic.tier;
    return a.topic.order - b.topic.order;
  });

  unassessed.sort((a, b) => {
    if (a.topic.tier !== b.topic.tier) return a.topic.tier - b.topic.tier;
    return a.topic.order - b.topic.order;
  });

  return { unclear, clear, unassessed };
}

