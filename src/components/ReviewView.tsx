import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Eye, RotateCcw } from 'lucide-react';
import type {
  AppView,
  ConfidenceRating,
  PriorityTier,
  ScenarioCard,
} from '../types/soc';
import { getTopicById, SYLLABUS_TOPICS, TIER_METADATA } from '../data/syllabus';
import {
  formatDueLabel,
  getPreviewIntervals,
  isCardDue,
  sortReviewQueue,
} from '../utils/spacedRepetition';
import { TopicGuidePanel } from './TopicGuidePanel';

type DeckFilter = 'due' | 'all' | 'tier1' | 'tier2' | 'tier3';

interface ReviewViewProps {
  cards: ScenarioCard[];
  now: Date;
  initialTopicId: string | null;
  initialLowEnergy: boolean;
  isSignedIn: boolean;
  starterPackLoaded: boolean;
  loadingStarter: boolean;
  tier2Gated: boolean;
  tier2OverrideAcknowledged: boolean;
  onRateCard: (
    card: ScenarioCard,
    rating: ConfidenceRating,
    studyMode: 'standard' | 'low_energy',
  ) => Promise<{ intervalDays: number }>;
  onOverrideTier2: (acknowledged: boolean) => void;
  onLoadStarterPack: () => Promise<void>;
  onNavigate: (view: AppView) => void;
  onEditCard: (card: ScenarioCard) => void;
  onClearLaunchParams: () => void;
  onSignIn: () => void;
}

export function ReviewView({
  cards,
  now,
  initialTopicId,
  initialLowEnergy,
  isSignedIn,
  starterPackLoaded,
  loadingStarter,
  tier2Gated,
  tier2OverrideAcknowledged,
  onRateCard,
  onOverrideTier2,
  onLoadStarterPack,
  onNavigate,
  onEditCard,
  onClearLaunchParams,
  onSignIn,
}: ReviewViewProps) {
  const [filter, setFilter] = useState<DeckFilter>(initialTopicId ? 'all' : 'due');
  const [topicFilter, setTopicFilter] = useState<string>(initialTopicId ?? 'all');
  const [lowEnergyActive, setLowEnergyActive] = useState<boolean>(initialLowEnergy);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [ratingBusy, setRatingBusy] = useState<boolean>(false);
  const [sessionCompletedCount, setSessionCompletedCount] = useState<number>(0);
  const [sessionCardIdsDone, setSessionCardIdsDone] = useState<string[]>([]);
  const [lastFeedback, setLastFeedback] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (initialTopicId) {
      setFilter('all');
      setTopicFilter(initialTopicId);
      setLowEnergyActive(false);
      setSessionCardIdsDone([]);
      setSessionCompletedCount(0);
      setRevealed(false);
      onClearLaunchParams();
    } else if (initialLowEnergy) {
      setFilter('due');
      setTopicFilter('all');
      setLowEnergyActive(true);
      setSessionCardIdsDone([]);
      setSessionCompletedCount(0);
      setRevealed(false);
      onClearLaunchParams();
    }
  }, [initialTopicId, initialLowEnergy, onClearLaunchParams]);

  const queue = useMemo(() => {
    const sorted = sortReviewQueue(cards, now);
    return sorted.filter((card) => {
      if (sessionCardIdsDone.includes(card.id)) return false;
      if (topicFilter !== 'all' && card.topicId !== topicFilter) return false;
      if (filter === 'due') return isCardDue(card, now);
      if (filter === 'tier1') return card.tier === 1;
      if (filter === 'tier2') return card.tier === 2;
      if (filter === 'tier3') return card.tier === 3;
      return true;
    });
  }, [cards, now, filter, topicFilter, sessionCardIdsDone]);

  // In Low-Energy Mode, if fewer than 2 cards are due right now, fall back to any unreviewed/upcoming cards so user can save the day.
  const effectiveQueue = useMemo(() => {
    if (lowEnergyActive && queue.length === 0 && sessionCompletedCount < 2) {
      return sortReviewQueue(cards, now).filter(
        (c) => !sessionCardIdsDone.includes(c.id),
      );
    }
    return queue;
  }, [lowEnergyActive, queue, sessionCompletedCount, cards, now, sessionCardIdsDone]);

  const activeCard = effectiveQueue[0] ?? null;
  const preview = activeCard ? getPreviewIntervals(activeCard, now) : null;
  const lowEnergyGoalReached = lowEnergyActive && sessionCompletedCount >= 2;
  const showTier2GateWarning =
    filter === 'tier2' && tier2Gated && !tier2OverrideAcknowledged;

  const handleRate = async (rating: ConfidenceRating) => {
    if (!activeCard || ratingBusy || !isSignedIn) return;
    setRatingBusy(true);
    setErrorMessage('');
    try {
      const result = await onRateCard(
        activeCard,
        rating,
        lowEnergyActive ? 'low_energy' : 'standard',
      );
      setSessionCardIdsDone((prev) => [...prev, activeCard.id]);
      setSessionCompletedCount((prev) => prev + 1);
      setRevealed(false);
      setShowGuide(false);
      setLastFeedback(
        `Saved "${activeCard.conceptName}" — next review in ${result.intervalDays} ${
          result.intervalDays === 1 ? 'day' : 'days'
        }.`,
      );
    } catch {
      setErrorMessage('Could not record your review. Check your connection and try again.');
    } finally {
      setRatingBusy(false);
    }
  };

  // Keyboard shortcuts: Space to reveal, 1 / 3 / 5 to rate.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName)) return;
      if (!activeCard || lowEnergyGoalReached || showTier2GateWarning) return;

      if (event.code === 'Space' && !revealed) {
        event.preventDefault();
        setRevealed(true);
      } else if (revealed && !ratingBusy) {
        if (event.key === '1') void handleRate(1);
        else if (event.key === '3') void handleRate(3);
        else if (event.key === '5') void handleRate(5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const resetSession = (nextFilter?: DeckFilter) => {
    if (nextFilter) setFilter(nextFilter);
    setSessionCardIdsDone([]);
    setSessionCompletedCount(0);
    setRevealed(false);
    setLastFeedback('');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-sm text-[#526071]">
            {lowEnergyActive
              ? `Low-Energy Mode · ${Math.min(sessionCompletedCount, 2)} of 2 scenarios completed`
              : `Scenario Card Player · ${effectiveQueue.length} in queue`}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#111827]">
            Active recall review
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setLowEnergyActive((prev) => !prev);
              setSessionCardIdsDone([]);
              setSessionCompletedCount(0);
              setRevealed(false);
            }}
            aria-pressed={lowEnergyActive}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border whitespace-nowrap transition-colors ${
              lowEnergyActive
                ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                : 'bg-white text-[#111827] border-[#C5CDD9] hover:bg-[#EFF2F6]'
            }`}
          >
            Low-Energy (2 cards)
          </button>
        </div>
      </div>

      {/* Interactive Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter scenario cards"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFF2F6] border border-[#DDE2EA] rounded-lg"
        >
          {(
            [
              { id: 'due', label: 'Due now' },
              { id: 'all', label: 'All cards' },
              { id: 'tier1', label: 'Tier 1' },
              { id: 'tier2', label: 'Tier 2' },
              { id: 'tier3', label: 'Tier 3' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setRevealed(false);
                setSessionCardIdsDone([]);
              }}
              aria-pressed={filter === tab.id}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#526071] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="review-topic-filter" className="text-xs text-[#526071] whitespace-nowrap">
            Topic
          </label>
          <select
            id="review-topic-filter"
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setRevealed(false);
              setSessionCardIdsDone([]);
            }}
            className="min-h-[38px] px-3 py-1.5 text-xs text-[#111827] bg-white border border-[#DDE2EA] rounded-lg focus:border-[#0F4C81] focus:outline-none max-w-[240px]"
          >
            <option value="all">All topics</option>
            {([1, 2, 3] as PriorityTier[]).map((tier) => (
              <optgroup key={tier} label={TIER_METADATA[tier].shortLabel}>
                {SYLLABUS_TOPICS.filter((t) => t.tier === tier).map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      {lastFeedback && (
        <p className="text-xs font-medium text-[#047857]" role="status">
          {lastFeedback}
        </p>
      )}
      {errorMessage && (
        <p className="text-xs font-medium text-[#B91C1C]" role="alert">
          {errorMessage}
        </p>
      )}

      {/* Tier 2 Gate Warning */}
      {showTier2GateWarning ? (
        <section className="bg-white border border-[#F5DEB3] rounded-xl p-8">
          <div className="text-xs font-medium text-[#92400E]">Prioritization rule</div>
          <h2 className="mt-1.5 font-display text-xl font-semibold text-[#111827]">
            Tier 1 foundations need more lock-in first
          </h2>
          <p className="mt-2 text-sm text-[#4E5D70] max-w-2xl leading-relaxed">
            Your Tier 2 cards stay accessible whenever you intentionally choose them, but
            building solid networking, Linux/Windows, and IAM instincts first makes SIEM alerts
            and attack triage click much faster.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setFilter('tier1')}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors"
            >
              Study Tier 1 instead
            </button>
            <button
              type="button"
              onClick={() => onOverrideTier2(true)}
              className="px-4 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors"
            >
              Override and open Tier 2
            </button>
          </div>
        </section>
      ) : lowEnergyGoalReached ? (
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-8 sm:p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#047857] mx-auto" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-bold text-[#111827]">
            Today is a Saved Day
          </h2>
          <p className="mt-2 text-sm text-[#4E5D70] max-w-md mx-auto leading-relaxed">
            You completed 2 real SOC mini-scenarios today. Your consistency streak and spaced
            repetition schedule are updated.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('today')}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors"
            >
              Back to Today
            </button>
            <button
              type="button"
              onClick={() => {
                setLowEnergyActive(false);
                resetSession('due');
              }}
              className="px-5 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors"
            >
              Keep reviewing
            </button>
          </div>
        </section>
      ) : !isSignedIn ? (
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-8 sm:p-10">
          <h2 className="font-display text-xl font-semibold text-[#111827]">
            Sign in to review your personal deck
          </h2>
          <p className="mt-2 text-sm text-[#4E5D70] max-w-xl leading-relaxed">
            Review history, confidence ratings (1, 3, or 5), and real next-review timestamps
            save directly to your private Firestore account so nothing disappears on refresh.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors"
          >
            Sign in with Google
          </button>
        </section>
      ) : !activeCard ? (
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-8 sm:p-10">
          <h2 className="font-display text-xl font-semibold text-[#111827]">
            {cards.length === 0
              ? 'No scenario cards yet'
              : sessionCompletedCount > 0
                ? 'Queue cleared for now'
                : 'No cards match this filter'}
          </h2>
          <p className="mt-2 text-sm text-[#4E5D70] max-w-xl leading-relaxed">
            {cards.length === 0
              ? 'Start clean with zero fake cards. Add a card from your latest Google Cybersecurity lesson or explicitly load 6 real Tier 1 SOC starter scenarios.'
              : 'Every matching card is scheduled for a future real date based on your confidence ratings. You can practice all cards early or add new scenarios from mistakes.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {cards.length === 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('editor')}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors"
                >
                  Add your first card
                </button>
                {!starterPackLoaded && (
                  <button
                    type="button"
                    onClick={() => void onLoadStarterPack()}
                    disabled={loadingStarter}
                    className="px-4 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors disabled:opacity-60"
                  >
                    {loadingStarter
                      ? 'Loading starter scenarios...'
                      : 'Load 6 real Tier 1 starter cards'}
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setTopicFilter('all');
                    resetSession('all');
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Practice all cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('editor')}
                  className="px-4 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors"
                >
                  Add scenario card
                </button>
              </>
            )}
          </div>
        </section>
      ) : (
        /* Active Scenario Card Stage */
        <article className="bg-white border border-[#DDE2EA] rounded-xl p-6 sm:p-8">
          {/* Quiet unboxed metadata line */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFF2F6]">
            <div className="text-xs text-[#526071] tabular-nums">
              <span className="font-medium text-[#111827]">
                {TIER_METADATA[activeCard.tier].shortLabel}
              </span>
              <span className="mx-2 text-[#C5CDD9]" aria-hidden="true">·</span>
              <span>{getTopicById(activeCard.topicId)?.name ?? activeCard.topicId}</span>
              <span className="mx-2 text-[#C5CDD9]" aria-hidden="true">·</span>
              <span>{formatDueLabel(activeCard.nextReviewAt, now)}</span>
              {activeCard.reviewCount > 0 && (
                <>
                  <span className="mx-2 text-[#C5CDD9]" aria-hidden="true">·</span>
                  <span>Last rating {activeCard.confidence}/5</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => onEditCard(activeCard)}
              className="text-xs font-medium text-[#526071] hover:text-[#0F4C81] underline underline-offset-4"
            >
              Edit card
            </button>
          </div>

          {/* Front — Alert Mini-Scenario */}
          <div className="mt-6">
            <div className="text-xs font-medium text-[#526071]">
              You are the SOC analyst
            </div>
            <p className="mt-2.5 text-lg sm:text-xl font-medium text-[#111827] leading-relaxed break-words [overflow-wrap:anywhere]">
              {activeCard.scenarioFront}
            </p>
            <p className="mt-3 text-sm text-[#526071]">
              Before revealing: what might be happening, and what would you check first?
            </p>
          </div>

          {!revealed ? (
            <div className="mt-8 pt-6 border-t border-[#EFF2F6] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="px-6 py-3 min-h-[44px] text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors flex items-center gap-2"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Reveal answer</span>
              </button>
              <span className="text-xs text-[#66758A]">
                Keyboard: press Space to reveal
              </span>
            </div>
          ) : (
            <div className="card-reveal mt-8 pt-6 border-t border-[#DDE2EA] space-y-5">
              <div>
                <div className="text-xs font-medium text-[#526071]">Concept</div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#111827] break-words [overflow-wrap:anywhere]">
                  {activeCard.conceptName}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="text-xs font-medium text-[#526071]">
                    Plain-English explanation / analogy
                  </div>
                  <p className="mt-1.5 text-sm text-[#111827] leading-relaxed break-words [overflow-wrap:anywhere]">
                    {activeCard.plainExplanation}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#526071]">
                    Why employers care / interview angle
                  </div>
                  <p className="mt-1.5 text-sm text-[#111827] leading-relaxed break-words [overflow-wrap:anywhere]">
                    {activeCard.interviewAngle}
                  </p>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#526071]">
                  Tool, log source, or command to check
                </div>
                <div className="mt-1.5 p-3.5 rounded-lg bg-[#EFF2F6] font-mono text-xs sm:text-sm text-[#111827] leading-relaxed break-words [overflow-wrap:anywhere]">
                  {activeCard.toolOrCommand}
                </div>
              </div>

              {(() => {
                const guideTopic = getTopicById(activeCard.topicId);
                if (!guideTopic) return null;
                return (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowGuide((prev) => !prev)}
                      aria-expanded={showGuide}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C81] hover:text-[#0B3A63] underline underline-offset-4"
                    >
                      <span>
                        {showGuide
                          ? 'Hide topic learning guide'
                          : 'Need a refresher? See what to learn & where'}
                      </span>
                      {showGuide ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                    {showGuide && (
                      <div className="mt-3">
                        <TopicGuidePanel topic={guideTopic} compact />
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Confidence Rating Buttons driving real Spaced Repetition */}
              <div className="pt-4 border-t border-[#EFF2F6]">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <span className="text-xs font-medium text-[#526071]">
                    Rate your honest recall (updates next real due date)
                  </span>
                  <span className="text-xs text-[#66758A]">Keys: 1, 3, or 5</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    disabled={ratingBusy}
                    onClick={() => void handleRate(1)}
                    className="min-h-[56px] px-4 py-3 text-left rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] hover:bg-[#FEE2E2] transition-colors disabled:opacity-60"
                  >
                    <div className="text-sm font-semibold text-[#991B1B]">1 — Lost</div>
                    <div className="mt-0.5 text-xs text-[#B91C1C]/90 tabular-nums">
                      Next review: {preview?.[1] ?? 1}d
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={ratingBusy}
                    onClick={() => void handleRate(3)}
                    className="min-h-[56px] px-4 py-3 text-left rounded-lg border border-[#F5DEB3] bg-[#FFFBEB] hover:bg-[#FEF3C7] transition-colors disabled:opacity-60"
                  >
                    <div className="text-sm font-semibold text-[#92400E]">3 — Shaky</div>
                    <div className="mt-0.5 text-xs text-[#B45309]/90 tabular-nums">
                      Next review: {preview?.[3] ?? 3}d
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={ratingBusy}
                    onClick={() => void handleRate(5)}
                    className="min-h-[56px] px-4 py-3 text-left rounded-lg border border-[#B7E4D3] bg-[#ECFDF5] hover:bg-[#D1FAE5] transition-colors disabled:opacity-60"
                  >
                    <div className="text-sm font-semibold text-[#065F46]">5 — Locked In</div>
                    <div className="mt-0.5 text-xs text-[#047857]/90 tabular-nums">
                      Next review: {preview?.[5] ?? 7}d
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
