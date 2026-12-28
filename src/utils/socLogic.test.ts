import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateNextReview,
  formatDueLabel,
  isCardDue,
  sortReviewQueue,
} from './spacedRepetition';
import {
  calculateStreakDays,
  calculateTierStats,
  calculateTopicStats,
  calculateWeeklySummary,
  evaluateTier2Gate,
  formatMinutesLabel,
  isValidDateKey,
  parseLocalDateKey,
  rankTopicsByClarity,
  toLocalDateKey,
} from './metrics';
import { sanitizeCardDraft, validateCardDraft } from './validation';
import type { ReviewLog, ScenarioCard, SessionLog } from '../types/soc';

function makeCard(overrides: Partial<ScenarioCard> = {}): ScenarioCard {
  const now = new Date('2026-12-26T12:00:00Z');
  return {
    id: 'card-1',
    ownerId: 'user-1',
    topicId: 'net-tcp-udp-ip',
    tier: 1,
    scenarioFront: 'Internal host fires 1000 SYN packets toward port 445 on multiple subnets.',
    conceptName: 'SYN Port Scanning',
    plainExplanation: 'Sending SYN without completing the handshake probes open ports quickly.',
    interviewAngle: 'Differentiate authorized scanners from lateral reconnaissance.',
    toolOrCommand: 'tcp.flags.syn == 1 && tcp.flags.ack == 0',
    confidence: 0,
    reviewCount: 0,
    intervalDays: 0,
    easeFactor: 2.3,
    lastReviewedAt: null,
    nextReviewAt: now,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

test('spaced repetition schedules 1 (Lost) to 1 day and lowers ease', () => {
  const now = new Date('2026-12-26T10:00:00Z');
  const next = calculateNextReview(
    { intervalDays: 7, easeFactor: 2.3, reviewCount: 2 },
    1,
    now,
  );
  assert.equal(next.intervalDays, 1);
  assert.equal(next.confidence, 1);
  assert.equal(next.reviewCount, 3);
  assert.equal(next.easeFactor, 2.1);
  assert.equal(next.nextReviewAt.getTime() - now.getTime(), 24 * 60 * 60 * 1000);
});

test('spaced repetition expands interval progressively on repeated 5 (Locked In)', () => {
  const now = new Date('2026-12-26T10:00:00Z');
  const first = calculateNextReview(
    { intervalDays: 0, easeFactor: 2.3, reviewCount: 0 },
    5,
    now,
  );
  assert.equal(first.intervalDays, 7);

  const second = calculateNextReview(first, 5, now);
  assert.ok(second.intervalDays > first.intervalDays);
  assert.ok(second.easeFactor > first.easeFactor);
});

test('spaced repetition schedules 3 (Shaky) to 3 days initially and scales gently', () => {
  const now = new Date('2026-12-26T10:00:00Z');
  const first = calculateNextReview(
    { intervalDays: 0, easeFactor: 2.3, reviewCount: 0 },
    3,
    now,
  );
  assert.equal(first.intervalDays, 3);
  const second = calculateNextReview(first, 3, now);
  assert.equal(second.intervalDays, 4);
});

test('zero-data state produces truthful 0 metrics and null confidence averages', () => {
  const now = new Date('2026-12-26T10:00:00Z');
  const summary = calculateWeeklySummary([], [], 'holiday', now);
  assert.equal(summary.deepDaysCount, 0);
  assert.equal(summary.savedDaysCount, 0);
  assert.equal(summary.totalStudyMinutes, 0);
  assert.equal(summary.activeStreakDays, 0);
  assert.equal(summary.totalReviewsThisWeek, 0);

  const topicStats = calculateTopicStats([], now);
  const tierStats = calculateTierStats(topicStats);
  assert.equal(tierStats[1].averageConfidence, null);
  assert.equal(tierStats[1].completionPercent, 0);
  assert.equal(tierStats[1].totalCards, 0);

  const gate = evaluateTier2Gate(tierStats[1]);
  assert.equal(gate.isGated, true);
});

test('streak stays active on consecutive real dates and resets to 0 when broken', () => {
  const today = new Date(2026, 11, 26); // Dec 26 2026 local
  const saved = new Set([
    toLocalDateKey(new Date(2026, 11, 26)),
    toLocalDateKey(new Date(2026, 11, 25)),
    toLocalDateKey(new Date(2026, 11, 24)),
  ]);
  assert.equal(calculateStreakDays(saved, today), 3);

  const stale = new Set([toLocalDateKey(new Date(2026, 11, 23))]);
  assert.equal(calculateStreakDays(stale, today), 0);
});

test('completing 2 real reviews in one day marks a Saved Day automatically', () => {
  const today = new Date(2026, 11, 26, 14, 0, 0);
  const dateKey = toLocalDateKey(today);
  const reviews: ReviewLog[] = [
    {
      id: 'r1',
      ownerId: 'u1',
      cardId: 'c1',
      topicId: 'net-tcp-udp-ip',
      tier: 1,
      rating: 3,
      previousConfidence: 0,
      intervalDaysAssigned: 3,
      dateKey,
      studyMode: 'low_energy',
      reviewedAt: today,
    },
    {
      id: 'r2',
      ownerId: 'u1',
      cardId: 'c2',
      topicId: 'os-linux-cli',
      tier: 1,
      rating: 5,
      previousConfidence: 0,
      intervalDaysAssigned: 7,
      dateKey,
      studyMode: 'low_energy',
      reviewedAt: today,
    },
  ];
  const summary = calculateWeeklySummary([], reviews, 'holiday', today);
  assert.equal(summary.todayIsSavedDay, true);
  assert.equal(summary.savedDaysCount, 1);
  assert.equal(summary.deepDaysCount, 0);
  assert.equal(summary.activeStreakDays, 1);
});

test('deep day threshold respects holiday vs final_year schedule modes', () => {
  const today = new Date(2026, 11, 26, 14, 0, 0);
  const dateKey = toLocalDateKey(today);
  const sessions: SessionLog[] = [
    {
      id: 's1',
      ownerId: 'u1',
      dateKey,
      mode: 'final_year',
      blockType: 'deep_concept',
      topicId: 'net-tcp-udp-ip',
      durationMinutes: 45,
      countsAsSavedDay: true,
      notes: '',
      completedAt: today,
    },
  ];
  const holidaySummary = calculateWeeklySummary(sessions, [], 'holiday', today);
  const finalYearSummary = calculateWeeklySummary(sessions, [], 'final_year', today);
  assert.equal(holidaySummary.todayIsDeepDay, false);
  assert.equal(finalYearSummary.todayIsDeepDay, true);
});

test('sortReviewQueue puts due Tier 1 cards ahead of future Tier 2 cards', () => {
  const now = new Date('2026-12-26T12:00:00Z');
  const future = new Date('2026-12-30T12:00:00Z');
  const past = new Date('2026-12-25T12:00:00Z');
  const c1 = makeCard({ id: 'tier2-due', tier: 2, nextReviewAt: past });
  const c2 = makeCard({ id: 'tier1-future', tier: 1, nextReviewAt: future });
  const c3 = makeCard({ id: 'tier1-due', tier: 1, nextReviewAt: past });

  assert.equal(isCardDue(c3, now), true);
  assert.equal(isCardDue(c2, now), false);

  const sorted = sortReviewQueue([c1, c2, c3], now);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['tier1-due', 'tier2-due', 'tier1-future'],
  );
});

test('validateCardDraft enforces blueprint character limits and valid topic', () => {
  const bad = validateCardDraft({
    topicId: 'fake-topic',
    tier: 1,
    scenarioFront: 'short',
    conceptName: 'x',
    plainExplanation: 'too short',
    interviewAngle: 'no',
    toolOrCommand: 'a',
  });
  assert.ok(bad.topicId);
  assert.ok(bad.scenarioFront);
  assert.ok(bad.conceptName);
  assert.ok(bad.plainExplanation);
  assert.ok(bad.interviewAngle);
  assert.ok(bad.toolOrCommand);

  const good = validateCardDraft({
    topicId: 'net-tcp-udp-ip',
    tier: 1,
    scenarioFront: 'A firewall logs repeated SYN floods from an internal workstation.',
    conceptName: 'TCP SYN Scan',
    plainExplanation: 'Uncompleted handshakes reveal open ports without logging full sessions.',
    interviewAngle: 'Explain checking whether it is an approved vulnerability scan first.',
    toolOrCommand: 'tcp.flags.syn == 1 && tcp.flags.ack == 0',
  });
  assert.deepEqual(good, {});
});

test('rankTopicsByClarity leaves all topics unassessed when zero cards are reviewed', () => {
  const now = new Date('2026-12-28T10:00:00Z');
  const stats = calculateTopicStats([], now);
  const ranked = rankTopicsByClarity(stats);
  assert.equal(ranked.clear.length, 0);
  assert.equal(ranked.unclear.length, 0);
  assert.equal(ranked.unassessed.length, stats.length);
  assert.equal(ranked.unassessed[0].topic.tier, 1);
});

test('rankTopicsByClarity puts weakest reviewed topic first and strongest clear topic first', () => {
  const now = new Date('2026-12-28T10:00:00Z');
  const cards: ScenarioCard[] = [
    makeCard({ id: 'c1', topicId: 'net-tcp-udp-ip', tier: 1, confidence: 5, reviewCount: 2 }),
    makeCard({ id: 'c2', topicId: 'os-linux-cli', tier: 1, confidence: 1, reviewCount: 1 }),
    makeCard({ id: 'c3', topicId: 'net-dns-http', tier: 1, confidence: 3, reviewCount: 1 }),
    makeCard({ id: 'c4a', topicId: 'soc-siem-logs', tier: 2, confidence: 5, reviewCount: 1 }),
    makeCard({ id: 'c4b', topicId: 'soc-siem-logs', tier: 2, confidence: 3, reviewCount: 1 }),
    makeCard({ id: 'c5', topicId: 'os-windows-basics', tier: 1, confidence: 0, reviewCount: 0 }),
  ];
  const stats = calculateTopicStats(cards, now);
  const ranked = rankTopicsByClarity(stats);

  assert.deepEqual(
    ranked.unclear.map((t) => t.topic.id),
    ['os-linux-cli', 'net-dns-http'],
  );
  assert.deepEqual(
    ranked.clear.map((t) => t.topic.id),
    ['net-tcp-udp-ip', 'soc-siem-logs'],
  );
  assert.ok(ranked.unassessed.some((t) => t.topic.id === 'os-windows-basics'));
});

test('validateCardDraft rejects prototype keys, zero-width text, and null fields safely', () => {
  for (const protoKey of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    const res = validateCardDraft({
      topicId: protoKey,
      tier: 1,
      scenarioFront: 'Valid alert scenario describing anomalous outbound traffic.',
      conceptName: 'Beacon',
      plainExplanation: 'Regular periodic requests back to an external server.',
      interviewAngle: 'Shows detection of command-and-control intervals.',
      toolOrCommand: 'ss -tulnp',
    });
    assert.ok(res.topicId, `Expected ${protoKey} to be rejected`);
  }

  const invisible = validateCardDraft({
    topicId: 'net-tcp-udp-ip',
    tier: 1,
    scenarioFront: '\u200B'.repeat(20),
    conceptName: '\uFEFF'.repeat(5),
    plainExplanation: '\u200C\u200D'.repeat(10),
    interviewAngle: '\u2060'.repeat(10),
    toolOrCommand: '\u202E'.repeat(5),
  });
  assert.ok(invisible.scenarioFront);
  assert.ok(invisible.conceptName);
  assert.ok(invisible.plainExplanation);
  assert.ok(invisible.interviewAngle);
  assert.ok(invisible.toolOrCommand);

  const nullDraft = validateCardDraft({
    topicId: null,
    tier: 1.5,
    scenarioFront: null,
    conceptName: 123,
    plainExplanation: undefined,
    interviewAngle: {},
    toolOrCommand: [],
  } as unknown as Parameters<typeof validateCardDraft>[0]);
  assert.ok(nullDraft.topicId);
  assert.ok(nullDraft.tier);
  assert.ok(nullDraft.scenarioFront);
  assert.ok(nullDraft.conceptName);
  assert.ok(nullDraft.plainExplanation);
  assert.ok(nullDraft.interviewAngle);
  assert.ok(nullDraft.toolOrCommand);

  const cleaned = sanitizeCardDraft({
    topicId: ' net-tcp-udp-ip\u200B ',
    tier: 2,
    scenarioFront: '\u200BValid scenario text with hidden marks\uFEFF',
    conceptName: 'DNS\u200B Tunnel',
    plainExplanation: 'Explanation\u202E text stays clean.',
    interviewAngle: 'Interview angle',
    toolOrCommand: 'tcpdump -i eth0',
  });
  assert.equal(cleaned.topicId, 'net-tcp-udp-ip');
  assert.equal(cleaned.conceptName, 'DNS Tunnel');
  assert.equal(cleaned.scenarioFront, 'Valid scenario text with hidden marks');
});

test('spaced repetition guards invalid ratings, NaN fields, and Invalid Date', () => {
  const badRating = calculateNextReview(
    { intervalDays: NaN, easeFactor: NaN, reviewCount: -3 },
    99 as unknown as 1,
    new Date('invalid'),
  );
  assert.equal(badRating.confidence, 1);
  assert.equal(badRating.intervalDays, 1);
  assert.equal(badRating.reviewCount, 1);
  assert.ok(Number.isFinite(badRating.nextReviewAt.getTime()));

  assert.equal(formatDueLabel(new Date('invalid')), 'No due date');
  assert.equal(isCardDue({ nextReviewAt: new Date('invalid') }), false);
});

test('metrics reject impossible dateKeys, NaN/negative durations, and corrupted confidence', () => {
  assert.equal(isValidDateKey('2026-12-28'), true);
  assert.equal(isValidDateKey('bad-date'), false);
  assert.equal(isValidDateKey('2026-13-99'), false);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.ok(Number.isNaN(parseLocalDateKey('2026-13-99').getTime()));

  const now = new Date('2026-12-28T12:00:00');
  const messySessions: SessionLog[] = [
    {
      id: 's1',
      ownerId: 'u',
      dateKey: '2026-12-28',
      mode: 'holiday',
      blockType: 'deep_concept',
      topicId: 'net-tcp-udp-ip',
      durationMinutes: NaN,
      countsAsSavedDay: false,
      notes: '',
      completedAt: now,
    },
    {
      id: 's2',
      ownerId: 'u',
      dateKey: '2026-12-28',
      mode: 'holiday',
      blockType: 'hands_on_lab',
      topicId: 'net-tcp-udp-ip',
      durationMinutes: -45,
      countsAsSavedDay: false,
      notes: '',
      completedAt: now,
    },
    {
      id: 's3',
      ownerId: 'u',
      dateKey: '2026-13-99',
      mode: 'holiday',
      blockType: 'hands_on_lab',
      topicId: 'net-tcp-udp-ip',
      durationMinutes: 180,
      countsAsSavedDay: true,
      notes: '',
      completedAt: now,
    },
    {
      id: 's4',
      ownerId: 'u',
      dateKey: '2026-12-28',
      mode: 'holiday',
      blockType: 'active_recall',
      topicId: 'net-tcp-udp-ip',
      durationMinutes: 35,
      countsAsSavedDay: true,
      notes: '',
      completedAt: now,
    },
  ];
  const summary = calculateWeeklySummary(messySessions, [], 'holiday', now);
  assert.equal(summary.totalStudyMinutes, 35);
  assert.equal(summary.todayMinutes, 35);
  assert.equal(summary.deepDaysCount, 0);
  assert.equal(summary.savedDaysCount, 1);

  assert.equal(formatMinutesLabel(NaN), '0m');
  assert.equal(formatMinutesLabel(-15), '0m');

  const corruptedCards: ScenarioCard[] = [
    makeCard({ id: 'bad-conf', topicId: 'net-tcp-udp-ip', confidence: 99 as unknown as 5, reviewCount: 2 }),
  ];
  const stats = calculateTopicStats(corruptedCards, now);
  const netRow = stats.find((r) => r.topic.id === 'net-tcp-udp-ip');
  assert.equal(netRow?.reviewedCards, 0);
  assert.equal(netRow?.averageConfidence, null);
});


