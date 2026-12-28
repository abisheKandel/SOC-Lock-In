import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import type {
  AppView,
  BlockType,
  ScheduleMode,
  SessionLog,
  TopicStats,
  WeeklySummary,
} from '../types/soc';
import { getTopicById, SYLLABUS_TOPICS, TIER_METADATA } from '../data/syllabus';
import { formatMinutesLabel, MODE_CONFIG, toLocalDateKey } from '../utils/metrics';
import { SessionTimer } from './SessionTimer';
import { TopicGuidePanel } from './TopicGuidePanel';

interface TodayViewProps {
  now: Date;
  mode: ScheduleMode;
  weeklyDeepDayTarget: number;
  weeklySavedDayTarget: number;
  activeTopicId: string;
  dueCount: number;
  totalCards: number;
  summary: WeeklySummary;
  topicStats: TopicStats[];
  todaySessions: SessionLog[];
  isSignedIn: boolean;
  starterPackLoaded: boolean;
  loadingStarter: boolean;
  tier2Gated: boolean;
  tier2OverrideAcknowledged: boolean;
  onModeChange: (mode: ScheduleMode) => void;
  onActiveTopicChange: (topicId: string) => void;
  onLogBlock: (payload: {
    blockType: BlockType;
    topicId: string;
    durationMinutes: number;
    countsAsSavedDay: boolean;
    notes: string;
  }) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onStartReview: (opts?: { lowEnergy?: boolean; topicId?: string }) => void;
  onNavigate: (view: AppView) => void;
  onLoadStarterPack: () => Promise<void>;
  onSignIn: () => void;
}

const BLOCK_LABEL: Record<BlockType, string> = {
  active_recall: 'Active Recall',
  deep_concept: 'Deep Concept',
  break: 'Break',
  hands_on_lab: 'Hands-on Lab',
  wrap_up: 'Wrap-Up',
  low_energy: 'Low-Energy Session',
};

export function TodayView({
  now,
  mode,
  weeklyDeepDayTarget,
  weeklySavedDayTarget,
  activeTopicId,
  dueCount,
  totalCards,
  summary,
  topicStats,
  todaySessions,
  isSignedIn,
  starterPackLoaded,
  loadingStarter,
  tier2Gated,
  tier2OverrideAcknowledged,
  onModeChange,
  onActiveTopicChange,
  onLogBlock,
  onDeleteSession,
  onStartReview,
  onNavigate,
  onLoadStarterPack,
  onSignIn,
}: TodayViewProps) {
  const [showTopicGuide, setShowTopicGuide] = useState(false);
  const modeCfg = MODE_CONFIG[mode];
  const activeTopic = getTopicById(activeTopicId) ?? SYLLABUS_TOPICS[0];
  const activeTopicStat = topicStats.find((t) => t.topic.id === activeTopic.id);
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const todayKey = toLocalDateKey(now);

  return (
    <div className="space-y-6">
      {/* Header row with real system date + workspace mode switch */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-sm text-[#526071] tabular-nums">
            {formattedDate}
            <span className="mx-2 text-[#C5CDD9]" aria-hidden="true">·</span>
            {modeCfg.periodLabel}
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
            Today’s lock-in
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm sm:text-base text-[#4E5D70] leading-relaxed">
            {modeCfg.summary}
          </p>
        </div>

        {/* Interactive segmented mode toggle (lives inside workspace, not top bar) */}
        <div
          role="group"
          aria-label="Study schedule mode"
          className="inline-flex items-center p-1 bg-[#EFF2F6] border border-[#DDE2EA] rounded-lg self-start shrink-0"
        >
          <button
            type="button"
            onClick={() => onModeChange('holiday')}
            aria-pressed={mode === 'holiday'}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
              mode === 'holiday'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#526071] hover:text-[#111827]'
            }`}
          >
            Holiday Mode
          </button>
          <button
            type="button"
            onClick={() => onModeChange('final_year')}
            aria-pressed={mode === 'final_year'}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
              mode === 'final_year'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#526071] hover:text-[#111827]'
            }`}
          >
            Final Year Mode
          </button>
        </div>
      </div>

      {/* Truthful 4-column weekly progress strip */}
      <section
        aria-label="Weekly progress summary"
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DDE2EA] rounded-xl overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-r border-[#DDE2EA] lg:border-b-0">
          <div className="text-xs font-medium text-[#526071]">Deep days this week</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#111827] tabular-nums">
              {summary.deepDaysCount}
            </span>
            <span className="text-xs text-[#66758A] tabular-nums">/ {weeklyDeepDayTarget} target</span>
          </div>
          <div className="mt-1 text-xs text-[#66758A] tabular-nums">
            {mode === 'holiday' ? '180+ min per day' : '30+ min per day'}
          </div>
        </div>

        <div className="p-4 sm:p-5 border-b border-[#DDE2EA] lg:border-b-0 lg:border-r">
          <div className="text-xs font-medium text-[#526071]">Saved days this week</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#111827] tabular-nums">
              {summary.savedDaysCount}
            </span>
            <span className="text-xs text-[#66758A] tabular-nums">/ {weeklySavedDayTarget} target</span>
          </div>
          <div className="mt-1 text-xs text-[#66758A]">
            {summary.todayIsSavedDay ? 'Today counts as saved' : 'Not saved yet today'}
          </div>
        </div>

        <div className="p-4 sm:p-5 border-r border-[#DDE2EA]">
          <div className="text-xs font-medium text-[#526071]">Active streak</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#111827] tabular-nums">
              {summary.activeStreakDays}
            </span>
            <span className="text-xs text-[#66758A]">
              {summary.activeStreakDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#66758A] tabular-nums">
            {formatMinutesLabel(summary.totalStudyMinutes)} studied this week
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-[#526071]">Scenario cards due</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span
              className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums ${
                dueCount > 0 ? 'text-[#0F4C81]' : 'text-[#111827]'
              }`}
            >
              {dueCount}
            </span>
            <span className="text-xs text-[#66758A] tabular-nums">/ {totalCards} total</span>
          </div>
          <div className="mt-1 text-xs text-[#66758A] tabular-nums">
            {summary.totalReviewsThisWeek} reviewed this week
          </div>
        </div>
      </section>

      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Structured Block Timer + Today's Real Log */}
        <div className="lg:col-span-7 space-y-6">
          <SessionTimer
            mode={mode}
            activeTopicId={activeTopic.id}
            isSignedIn={isSignedIn}
            onLogBlock={onLogBlock}
            onRequireSignIn={onSignIn}
          />

          <section className="bg-white border border-[#DDE2EA] rounded-xl p-6">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#DDE2EA]">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Logged today
              </h2>
              <span className="text-xs font-mono text-[#526071] tabular-nums">
                {todayKey} · {formatMinutesLabel(summary.todayMinutes)} study
              </span>
            </div>

            {todaySessions.length === 0 ? (
              <p className="mt-4 text-sm text-[#526071] leading-relaxed">
                No study blocks logged yet today. Run a block above or complete 2 quick
                scenarios in Low-Energy Mode to record real progress.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[#EFF2F6]">
                {todaySessions.map((session) => {
                  const topicName = getTopicById(session.topicId)?.name ?? session.topicId;
                  const blockLabel = BLOCK_LABEL[session.blockType] ?? 'Study Block';
                  return (
                    <li
                      key={session.id}
                      className="py-3 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#111827]">
                          {blockLabel}
                          <span className="mx-2 text-[#C5CDD9]" aria-hidden="true">·</span>
                          <span className="font-mono text-xs text-[#4E5D70] tabular-nums">
                            {Number.isFinite(session.durationMinutes) && session.durationMinutes > 0
                              ? `${session.durationMinutes}m`
                              : '0m'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#526071] break-words [overflow-wrap:anywhere]">
                          {topicName}
                          {session.notes ? ` — ${session.notes}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onDeleteSession(session.id)}
                        aria-label={`Remove ${blockLabel} session`}
                        className="p-1.5 text-[#66758A] hover:text-[#B91C1C] transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Active Priority Topic + Low-Energy Fallback + Empty-Deck Helper */}
        <div className="lg:col-span-5 space-y-6">
          {/* Active Priority Topic */}
          <section className="bg-white border border-[#DDE2EA] rounded-xl p-6">
            <div className="text-xs font-medium text-[#526071]">
              {TIER_METADATA[activeTopic.tier].shortLabel}
              <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
              {activeTopic.category}
              <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
              Active focus topic
            </div>

            <h2 className="mt-2 font-display text-xl font-semibold text-[#111827]">
              {activeTopic.name}
            </h2>
            <p className="mt-2 text-sm text-[#4E5D70] leading-relaxed">
              {activeTopic.description}
            </p>

            <div className="mt-4 pt-4 border-t border-[#EFF2F6] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526071] tabular-nums">
              <span>{activeTopicStat?.totalCards ?? 0} cards</span>
              <span aria-hidden="true">·</span>
              <span>{activeTopicStat?.dueCards ?? 0} due</span>
              <span aria-hidden="true">·</span>
              <span>
                Confidence:{' '}
                {activeTopicStat?.averageConfidence !== null &&
                activeTopicStat?.averageConfidence !== undefined
                  ? `${activeTopicStat.averageConfidence.toFixed(1)} / 5`
                  : 'Not reviewed yet'}
              </span>
            </div>

            {activeTopic.tier === 2 && tier2Gated && !tier2OverrideAcknowledged && (
              <p className="mt-3 p-3 rounded-lg bg-[#FFFBEB] border border-[#F5DEB3] text-xs text-[#92400E] leading-relaxed">
                Advisory: Tier 1 foundations are not locked in yet. Consider keeping focus on
                Tier 1 first, or review your roadmap priorities.
              </p>
            )}

            <div className="mt-4">
              <label
                htmlFor="active-topic-select"
                className="block text-xs font-medium text-[#526071] mb-1.5"
              >
                Change active topic
              </label>
              <select
                id="active-topic-select"
                value={activeTopic.id}
                onChange={(e) => onActiveTopicChange(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
              >
                {([1, 2, 3] as const).map((tier) => (
                  <optgroup key={tier} label={TIER_METADATA[tier].label}>
                    {SYLLABUS_TOPICS.filter((t) => t.tier === tier).map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => onStartReview()}
                className="flex-1 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>Start review</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('editor')}
                className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors whitespace-nowrap"
              >
                Add card
              </button>
            </div>

            <div className="mt-4 pt-3 border-t border-[#EFF2F6]">
              <button
                type="button"
                onClick={() => setShowTopicGuide((prev) => !prev)}
                aria-expanded={showTopicGuide}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C81] hover:text-[#0B3A63] underline underline-offset-4"
              >
                <span>
                  {showTopicGuide
                    ? 'Hide learning guide'
                    : 'Not sure where to start? What to learn & where'}
                </span>
                {showTopicGuide ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              {showTopicGuide && (
                <div className="mt-3">
                  <TopicGuidePanel topic={activeTopic} compact />
                </div>
              )}
            </div>
          </section>

          {/* Low-Energy Fallback Rule */}
          <section className="bg-white border border-[#DDE2EA] rounded-xl p-6">
            <div className="text-xs font-medium text-[#526071]">
              Minimum viable day rule · 5–10 minutes
            </div>
            <h2 className="mt-1.5 font-display text-lg font-semibold text-[#111827]">
              Low-Energy Mode
            </h2>
            <p className="mt-1.5 text-sm text-[#4E5D70] leading-relaxed">
              Busy, tired, or distracted? Complete 2 quick alert scenarios. That counts as a{' '}
              <span className="font-medium text-[#111827]">Saved Day</span> so you preserve
              momentum without quitting.
            </p>
            <button
              type="button"
              onClick={() => onStartReview({ lowEnergy: true })}
              className="mt-4 w-full px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0F4C81] bg-[#EBF2F8] rounded-lg hover:bg-[#DCE9F4] transition-colors whitespace-nowrap"
            >
              Low-Energy Mode (Do 2 Scenarios)
            </button>
          </section>

          {/* Honest Empty State Guide / Optional Real Starter Deck */}
          {totalCards === 0 && (
            <section className="bg-white border border-[#DDE2EA] rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                {isSignedIn ? 'Build your real deck' : 'Sign in to track real progress'}
              </h2>
              <p className="mt-1.5 text-sm text-[#4E5D70] leading-relaxed">
                {isSignedIn
                  ? 'Your deck starts truthfully at 0 cards with zero fake progress. Create a Scenario Card from today’s study mistakes, or explicitly import 6 real Tier 1 SOC starter scenarios (all unreviewed).'
                  : 'All stats stay at 0 until you sign in with Google and log real cards, reviews, or study blocks. Your data syncs privately to Firestore.'}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {isSignedIn ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('editor')}
                      className="w-full px-4 py-2.5 min-h-[42px] text-sm font-medium text-white bg-[#111827] rounded-lg hover:bg-[#1F2937] transition-colors"
                    >
                      Create your first scenario card
                    </button>
                    {!starterPackLoaded && (
                      <button
                        type="button"
                        onClick={() => void onLoadStarterPack()}
                        disabled={loadingStarter}
                        className="w-full px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors disabled:opacity-60"
                      >
                        {loadingStarter
                          ? 'Loading starter scenarios...'
                          : 'Load 6 real Tier 1 starter cards'}
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full px-4 py-2.5 min-h-[42px] text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
