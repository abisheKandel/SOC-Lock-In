import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { STARTER_SCENARIO_CARDS, SYLLABUS_TOPICS } from '../data/syllabus';
import type {
  BlockType,
  ConfidenceRating,
  ReviewLog,
  ScenarioCard,
  ScenarioCardDraft,
  ScheduleMode,
  SessionLog,
  StoredConfidence,
  StudyMode,
  UserSettings,
} from '../types/soc';
import { calculateNextReview } from '../utils/spacedRepetition';
import { MODE_CONFIG, toLocalDateKey } from '../utils/metrics';
import { sanitizeCardDraft, sanitizeSessionNote } from '../utils/validation';

const PREFS_DOC_ID = 'preferences';

function makeSafeId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function toDateOrNow(val: unknown): Date {
  return toDateOrNull(val) ?? new Date();
}

export function defaultSettingsForUser(uid: string): UserSettings {
  return {
    ownerId: uid,
    activeMode: 'holiday',
    activeTopicId: SYLLABUS_TOPICS[0].id,
    tier2OverrideAcknowledged: false,
    starterPackLoaded: false,
    weeklyDeepDayTarget: MODE_CONFIG.holiday.defaultDeepDayTarget,
    weeklySavedDayTarget: MODE_CONFIG.holiday.defaultSavedDayTarget,
    createdAt: null,
    updatedAt: null,
  };
}

export async function ensureUserSettings(uid: string): Promise<UserSettings> {
  const path = `users/${uid}/settings/${PREFS_DOC_ID}`;
  const ref = doc(db, 'users', uid, 'settings', PREFS_DOC_ID);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const defaults = defaultSettingsForUser(uid);
      await setDoc(ref, {
        ownerId: uid,
        activeMode: defaults.activeMode,
        activeTopicId: defaults.activeTopicId,
        tier2OverrideAcknowledged: defaults.tier2OverrideAcknowledged,
        starterPackLoaded: defaults.starterPackLoaded,
        weeklyDeepDayTarget: defaults.weeklyDeepDayTarget,
        weeklySavedDayTarget: defaults.weeklySavedDayTarget,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return defaults;
    }
    const data = snap.data();
    return {
      ownerId: String(data.ownerId ?? uid),
      activeMode: data.activeMode === 'final_year' ? 'final_year' : 'holiday',
      activeTopicId: String(data.activeTopicId ?? SYLLABUS_TOPICS[0].id),
      tier2OverrideAcknowledged: Boolean(data.tier2OverrideAcknowledged),
      starterPackLoaded: Boolean(data.starterPackLoaded),
      weeklyDeepDayTarget: Number(data.weeklyDeepDayTarget ?? 3),
      weeklySavedDayTarget: Number(data.weeklySavedDayTarget ?? 5),
      createdAt: toDateOrNull(data.createdAt),
      updatedAt: toDateOrNull(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeSettings(
  uid: string,
  onData: (settings: UserSettings) => void,
): Unsubscribe {
  const path = `users/${uid}/settings/${PREFS_DOC_ID}`;
  const ref = doc(db, 'users', uid, 'settings', PREFS_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onData({
        ownerId: String(data.ownerId ?? uid),
        activeMode: data.activeMode === 'final_year' ? 'final_year' : 'holiday',
        activeTopicId: String(data.activeTopicId ?? SYLLABUS_TOPICS[0].id),
        tier2OverrideAcknowledged: Boolean(data.tier2OverrideAcknowledged),
        starterPackLoaded: Boolean(data.starterPackLoaded),
        weeklyDeepDayTarget: Number(data.weeklyDeepDayTarget ?? 3),
        weeklySavedDayTarget: Number(data.weeklySavedDayTarget ?? 5),
        createdAt: toDateOrNull(data.createdAt),
        updatedAt: toDateOrNull(data.updatedAt),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export function subscribeCards(
  uid: string,
  onData: (cards: ScenarioCard[]) => void,
): Unsubscribe {
  const path = `users/${uid}/cards`;
  const q = query(
    collection(db, 'users', uid, 'cards'),
    where('ownerId', '==', uid),
    limit(250),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ScenarioCard[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          topicId: String(data.topicId),
          tier: (data.tier === 2 || data.tier === 3 ? data.tier : 1) as 1 | 2 | 3,
          scenarioFront: String(data.scenarioFront ?? ''),
          conceptName: String(data.conceptName ?? ''),
          plainExplanation: String(data.plainExplanation ?? ''),
          interviewAngle: String(data.interviewAngle ?? ''),
          toolOrCommand: String(data.toolOrCommand ?? ''),
          confidence: ([0, 1, 3, 5].includes(data.confidence)
            ? data.confidence
            : 0) as StoredConfidence,
          reviewCount: Number(data.reviewCount ?? 0),
          intervalDays: Number(data.intervalDays ?? 0),
          easeFactor: Number(data.easeFactor ?? 2.3),
          lastReviewedAt: toDateOrNull(data.lastReviewedAt),
          nextReviewAt: toDateOrNow(data.nextReviewAt),
          createdAt: toDateOrNow(data.createdAt),
          updatedAt: toDateOrNow(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeReviewLogs(
  uid: string,
  onData: (logs: ReviewLog[]) => void,
): Unsubscribe {
  const path = `users/${uid}/reviewLogs`;
  const q = query(
    collection(db, 'users', uid, 'reviewLogs'),
    where('ownerId', '==', uid),
    orderBy('reviewedAt', 'desc'),
    limit(300),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const logs: ReviewLog[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          cardId: String(data.cardId),
          topicId: String(data.topicId),
          tier: (data.tier === 2 || data.tier === 3 ? data.tier : 1) as 1 | 2 | 3,
          rating: (data.rating === 1 || data.rating === 3 ? data.rating : 5) as ConfidenceRating,
          previousConfidence: ([0, 1, 3, 5].includes(data.previousConfidence)
            ? data.previousConfidence
            : 0) as StoredConfidence,
          intervalDaysAssigned: Number(data.intervalDaysAssigned ?? 1),
          dateKey: String(data.dateKey ?? toLocalDateKey()),
          studyMode: data.studyMode === 'low_energy' ? 'low_energy' : 'standard',
          reviewedAt: toDateOrNow(data.reviewedAt),
        };
      });
      onData(logs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeSessionLogs(
  uid: string,
  onData: (logs: SessionLog[]) => void,
): Unsubscribe {
  const path = `users/${uid}/sessionLogs`;
  const q = query(
    collection(db, 'users', uid, 'sessionLogs'),
    where('ownerId', '==', uid),
    orderBy('completedAt', 'desc'),
    limit(200),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const logs: SessionLog[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          dateKey: String(data.dateKey ?? toLocalDateKey()),
          mode: data.mode === 'final_year' ? 'final_year' : 'holiday',
          blockType: (data.blockType ?? 'active_recall') as BlockType,
          topicId: String(data.topicId ?? SYLLABUS_TOPICS[0].id),
          durationMinutes: Number(data.durationMinutes ?? 0),
          countsAsSavedDay: Boolean(data.countsAsSavedDay),
          notes: String(data.notes ?? ''),
          completedAt: toDateOrNow(data.completedAt),
        };
      });
      onData(logs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function updateScheduleMode(uid: string, mode: ScheduleMode): Promise<void> {
  const path = `users/${uid}/settings/${PREFS_DOC_ID}`;
  const cfg = MODE_CONFIG[mode];
  try {
    await updateDoc(doc(db, 'users', uid, 'settings', PREFS_DOC_ID), {
      activeMode: mode,
      weeklyDeepDayTarget: cfg.defaultDeepDayTarget,
      weeklySavedDayTarget: cfg.defaultSavedDayTarget,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateActiveTopic(uid: string, topicId: string): Promise<void> {
  const path = `users/${uid}/settings/${PREFS_DOC_ID}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'settings', PREFS_DOC_ID), {
      activeTopicId: topicId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTier2Override(uid: string, acknowledged: boolean): Promise<void> {
  const path = `users/${uid}/settings/${PREFS_DOC_ID}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'settings', PREFS_DOC_ID), {
      tier2OverrideAcknowledged: acknowledged,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createScenarioCard(
  uid: string,
  draft: ScenarioCardDraft,
): Promise<string> {
  const clean = sanitizeCardDraft(draft);
  const cardId = makeSafeId('card');
  const path = `users/${uid}/cards/${cardId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'cards', cardId), {
      ownerId: uid,
      topicId: clean.topicId,
      tier: clean.tier,
      scenarioFront: clean.scenarioFront,
      conceptName: clean.conceptName,
      plainExplanation: clean.plainExplanation,
      interviewAngle: clean.interviewAngle,
      toolOrCommand: clean.toolOrCommand,
      confidence: 0,
      reviewCount: 0,
      intervalDays: 0,
      easeFactor: 2.3,
      nextReviewAt: Timestamp.fromDate(new Date()),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return cardId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateScenarioCard(
  uid: string,
  cardId: string,
  draft: ScenarioCardDraft,
): Promise<void> {
  const clean = sanitizeCardDraft(draft);
  const path = `users/${uid}/cards/${cardId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'cards', cardId), {
      topicId: clean.topicId,
      tier: clean.tier,
      scenarioFront: clean.scenarioFront,
      conceptName: clean.conceptName,
      plainExplanation: clean.plainExplanation,
      interviewAngle: clean.interviewAngle,
      toolOrCommand: clean.toolOrCommand,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteScenarioCard(uid: string, cardId: string): Promise<void> {
  const path = `users/${uid}/cards/${cardId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cards', cardId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordCardReview(
  uid: string,
  card: ScenarioCard,
  rating: ConfidenceRating,
  studyMode: StudyMode,
): Promise<{ intervalDays: number; nextReviewAt: Date }> {
  const now = new Date();
  const schedule = calculateNextReview(card, rating, now);
  const logId = makeSafeId('rev');
  const batch = writeBatch(db);

  const cardRef = doc(db, 'users', uid, 'cards', card.id);
  const logRef = doc(db, 'users', uid, 'reviewLogs', logId);

  batch.update(cardRef, {
    confidence: schedule.confidence,
    reviewCount: schedule.reviewCount,
    intervalDays: schedule.intervalDays,
    easeFactor: schedule.easeFactor,
    lastReviewedAt: serverTimestamp(),
    nextReviewAt: Timestamp.fromDate(schedule.nextReviewAt),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    ownerId: uid,
    cardId: card.id,
    topicId: card.topicId,
    tier: card.tier,
    rating,
    previousConfidence: card.confidence,
    intervalDaysAssigned: schedule.intervalDays,
    dateKey: toLocalDateKey(now),
    studyMode,
    reviewedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      intervalDays: schedule.intervalDays,
      nextReviewAt: schedule.nextReviewAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/cards/${card.id}`);
  }
}

export async function logStudySession(
  uid: string,
  payload: {
    mode: ScheduleMode;
    blockType: BlockType;
    topicId: string;
    durationMinutes: number;
    countsAsSavedDay: boolean;
    notes: string;
  },
): Promise<string> {
  const sessionId = makeSafeId('ses');
  const path = `users/${uid}/sessionLogs/${sessionId}`;
  const safeDuration = Math.max(1, Math.min(300, Math.round(payload.durationMinutes)));
  try {
    await setDoc(doc(db, 'users', uid, 'sessionLogs', sessionId), {
      ownerId: uid,
      dateKey: toLocalDateKey(new Date()),
      mode: payload.mode,
      blockType: payload.blockType,
      topicId: payload.topicId,
      durationMinutes: safeDuration,
      countsAsSavedDay: payload.countsAsSavedDay,
      notes: sanitizeSessionNote(payload.notes),
      completedAt: serverTimestamp(),
    });
    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStudySession(uid: string, sessionId: string): Promise<void> {
  const path = `users/${uid}/sessionLogs/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sessionLogs', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicit user-triggered import of 6 real Tier 1 SOC starter scenario cards.
 * Every imported card starts with confidence 0 and reviewCount 0 (zero fake progress).
 */
export async function loadStarterScenarioPack(uid: string): Promise<number> {
  const batch = writeBatch(db);
  const now = Timestamp.fromDate(new Date());

  for (let i = 0; i < STARTER_SCENARIO_CARDS.length; i += 1) {
    const draft = sanitizeCardDraft(STARTER_SCENARIO_CARDS[i]);
    const cardId = makeSafeId(`starter${i + 1}`);
    const ref = doc(db, 'users', uid, 'cards', cardId);
    batch.set(ref, {
      ownerId: uid,
      topicId: draft.topicId,
      tier: draft.tier,
      scenarioFront: draft.scenarioFront,
      conceptName: draft.conceptName,
      plainExplanation: draft.plainExplanation,
      interviewAngle: draft.interviewAngle,
      toolOrCommand: draft.toolOrCommand,
      confidence: 0,
      reviewCount: 0,
      intervalDays: 0,
      easeFactor: 2.3,
      nextReviewAt: now,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, 'users', uid, 'settings', PREFS_DOC_ID), {
    starterPackLoaded: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return STARTER_SCENARIO_CARDS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/cards`);
  }
}
