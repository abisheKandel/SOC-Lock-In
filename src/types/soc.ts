export type PriorityTier = 1 | 2 | 3;

export type ConfidenceRating = 1 | 3 | 5;
export type StoredConfidence = 0 | 1 | 3 | 5;

export type ScheduleMode = 'holiday' | 'final_year';

export type BlockType =
  | 'active_recall'
  | 'deep_concept'
  | 'break'
  | 'hands_on_lab'
  | 'wrap_up'
  | 'low_energy';

export type StudyMode = 'standard' | 'low_energy';

export type AppView = 'today' | 'review' | 'roadmap' | 'editor';

export interface TopicResource {
  title: string;
  provider: string;
  url: string;
  cost: 'Free' | 'Free / Paid';
}

export interface TopicLearningGuide {
  whatToLearn: string[];
  whereToLearn: TopicResource[];
  handsOnPractice: string;
  estimatedTime: string;
}

export interface SyllabusTopic {
  id: string;
  tier: PriorityTier;
  category: string;
  name: string;
  description: string;
  order: number;
  keyConcepts: string[];
  certAlignment: string;
  guide: TopicLearningGuide;
}

export interface ClarityRanking {
  unclear: TopicStats[];
  clear: TopicStats[];
  unassessed: TopicStats[];
}

export interface ScenarioCard {
  id: string;
  ownerId: string;
  topicId: string;
  tier: PriorityTier;
  scenarioFront: string;
  conceptName: string;
  plainExplanation: string;
  interviewAngle: string;
  toolOrCommand: string;
  confidence: StoredConfidence;
  reviewCount: number;
  intervalDays: number;
  easeFactor: number;
  lastReviewedAt: Date | null;
  nextReviewAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScenarioCardDraft {
  topicId: string;
  tier: PriorityTier;
  scenarioFront: string;
  conceptName: string;
  plainExplanation: string;
  interviewAngle: string;
  toolOrCommand: string;
}

export interface ReviewLog {
  id: string;
  ownerId: string;
  cardId: string;
  topicId: string;
  tier: PriorityTier;
  rating: ConfidenceRating;
  previousConfidence: StoredConfidence;
  intervalDaysAssigned: number;
  dateKey: string;
  studyMode: StudyMode;
  reviewedAt: Date;
}

export interface SessionLog {
  id: string;
  ownerId: string;
  dateKey: string;
  mode: ScheduleMode;
  blockType: BlockType;
  topicId: string;
  durationMinutes: number;
  countsAsSavedDay: boolean;
  notes: string;
  completedAt: Date;
}

export interface UserSettings {
  ownerId: string;
  activeMode: ScheduleMode;
  activeTopicId: string;
  tier2OverrideAcknowledged: boolean;
  starterPackLoaded: boolean;
  weeklyDeepDayTarget: number;
  weeklySavedDayTarget: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ScheduleBlockDefinition {
  id: string;
  blockType: BlockType;
  title: string;
  defaultMinutes: number;
  rangeLabel: string;
  description: string;
  isMandatoryBreak?: boolean;
}

export interface TopicStats {
  topic: SyllabusTopic;
  totalCards: number;
  reviewedCards: number;
  dueCards: number;
  lockedCards: number;
  averageConfidence: number | null;
  status: 'not_started' | 'in_progress' | 'shaky' | 'locked_in';
}

export interface TierStats {
  tier: PriorityTier;
  label: string;
  subtitle: string;
  totalTopics: number;
  topicsWithCards: number;
  topicsReviewed: number;
  topicsLockedIn: number;
  totalCards: number;
  reviewedCards: number;
  dueCards: number;
  averageConfidence: number | null;
  completionPercent: number;
}

export interface WeeklySummary {
  weekStartKey: string;
  weekEndKey: string;
  deepDaysCount: number;
  savedDaysCount: number;
  totalStudyMinutes: number;
  totalBlocksLogged: number;
  totalReviewsThisWeek: number;
  activeStreakDays: number;
  todayMinutes: number;
  todayIsSavedDay: boolean;
  todayIsDeepDay: boolean;
}
