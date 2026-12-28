import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FileDown } from 'lucide-react';
import type { PriorityTier, TierStats, TopicStats } from '../types/soc';
import { TIER_METADATA } from '../data/syllabus';
import { rankTopicsByClarity } from '../utils/metrics';
import { downloadUserGuidePdf } from '../utils/userGuidePdf';
import { TopicGuidePanel } from './TopicGuidePanel';

type RoadmapMode = 'tiers' | 'clarity';

interface RoadmapViewProps {
  topicStats: TopicStats[];
  tierStats: Record<PriorityTier, TierStats>;
  activeTopicId: string;
  tier2Gate: {
    isGated: boolean;
    reason: string;
    requiredReviewedTopics: number;
    requiredConfidence: number;
  };
  tier2OverrideAcknowledged: boolean;
  onSetFocusTopic: (topicId: string) => void;
  onStudyTopic: (topicId: string) => void;
  onAddCardForTopic: (topicId: string, tier: PriorityTier) => void;
  onToggleTier2Override: (acknowledged: boolean) => void;
}

const STATUS_DISPLAY: Record<TopicStats['status'], { label: string; className: string }> = {
  not_started: { label: 'Not started', className: 'text-[#66758A]' },
  in_progress: { label: 'In progress', className: 'text-[#0F4C81]' },
  shaky: { label: 'Shaky', className: 'text-[#B45309]' },
  locked_in: { label: 'Locked in', className: 'text-[#047857]' },
};

export function RoadmapView({
  topicStats,
  tierStats,
  activeTopicId,
  tier2Gate,
  tier2OverrideAcknowledged,
  onSetFocusTopic,
  onStudyTopic,
  onAddCardForTopic,
  onToggleTier2Override,
}: RoadmapViewProps) {
  const [viewMode, setViewMode] = useState<RoadmapMode>('tiers');
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(null);

  const clarity = useMemo(() => rankTopicsByClarity(topicStats), [topicStats]);

  const recommendedTopic =
    clarity.unclear[0] ??
    topicStats.find((t) => t.topic.tier === 1 && t.dueCards > 0) ??
    topicStats.find((t) => t.topic.tier === 1 && t.status !== 'locked_in') ??
    topicStats[0];

  const toggleGuide = (topicId: string) => {
    setExpandedGuideId((prev) => (prev === topicId ? null : topicId));
  };

  const renderTopicRow = (
    row: TopicStats,
    options?: { rankNumber?: number; softLocked?: boolean },
  ) => {
    const isFocus = row.topic.id === activeTopicId;
    const isExpanded = expandedGuideId === row.topic.id;
    const statusInfo = STATUS_DISPLAY[row.status];

    return (
      <div
        key={row.topic.id}
        className={`${isFocus ? 'bg-[#F8FAFD]' : 'bg-white'} ${
          options?.softLocked ? 'opacity-85' : ''
        }`}
      >
        <div
          className={`px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
            isFocus ? 'bg-[#F8FAFD]' : 'hover:bg-[#FAFBFC]'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              {options?.rankNumber !== undefined && (
                <span className="font-mono text-xs font-semibold text-[#526071] tabular-nums">
                  #{options.rankNumber}
                </span>
              )}
              <h3 className="text-sm font-semibold text-[#111827]">{row.topic.name}</h3>
              <span className="text-xs text-[#66758A]">
                {TIER_METADATA[row.topic.tier].shortLabel}
                <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
                {row.topic.category}
                <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
                {row.topic.certAlignment}
              </span>
              {isFocus && (
                <span className="text-xs font-medium text-[#0F4C81]">Current focus</span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#526071] leading-relaxed max-w-3xl">
              {row.topic.description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-[11px] text-[#66758A]">
                Key concepts: {row.topic.keyConcepts.join(' · ')}
              </span>
              <button
                type="button"
                onClick={() => toggleGuide(row.topic.id)}
                aria-expanded={isExpanded}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] hover:text-[#0B3A63] underline underline-offset-4 whitespace-nowrap"
              >
                <span>{isExpanded ? 'Hide learn guide' : 'Learn guide'}</span>
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Fixed-width aligned stats + actions */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-6 shrink-0">
            <div className="text-xs tabular-nums grid grid-cols-3 gap-4 sm:w-[250px]">
              <div>
                <div className="text-[#66758A]">Cards</div>
                <div className="font-mono font-medium text-[#111827] whitespace-nowrap">
                  {row.totalCards}
                  {row.dueCards > 0 ? ` (${row.dueCards})` : ''}
                </div>
              </div>
              <div>
                <div className="text-[#66758A]">Confidence</div>
                <div className="font-mono font-medium text-[#111827] whitespace-nowrap">
                  {row.averageConfidence !== null
                    ? `${row.averageConfidence.toFixed(1)}/5`
                    : '—'}
                </div>
              </div>
              <div>
                <div className="text-[#66758A]">Status</div>
                <div className={`font-medium whitespace-nowrap ${statusInfo.className}`}>
                  {statusInfo.label}
                </div>
              </div>
            </div>

            <div className="flex items-center sm:justify-end gap-2 sm:w-[196px] shrink-0">
              {!isFocus && (
                <button
                  type="button"
                  onClick={() => onSetFocusTopic(row.topic.id)}
                  className="px-3 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors whitespace-nowrap"
                >
                  Set focus
                </button>
              )}
              {row.totalCards > 0 && (
                <button
                  type="button"
                  onClick={() => onStudyTopic(row.topic.id)}
                  className="px-3 py-1.5 text-xs font-medium text-[#0F4C81] bg-[#EBF2F8] rounded-lg hover:bg-[#DCE9F4] transition-colors whitespace-nowrap"
                >
                  Study
                </button>
              )}
              <button
                type="button"
                onClick={() => onAddCardForTopic(row.topic.id, row.topic.tier)}
                className="px-2.5 py-1.5 text-xs font-medium text-[#4E5D70] hover:text-[#111827] underline underline-offset-4 whitespace-nowrap"
              >
                Add card
              </button>
            </div>
          </div>
        </div>

        {isExpanded && <TopicGuidePanel topic={row.topic} />}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-sm text-[#526071]">
            Google Cybersecurity · CompTIA Security+ SY0-701 · SOC Level 1
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#111827]">
            Priority roadmap
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#4E5D70] leading-relaxed">
            Progress percentages, clarity rankings, and confidence averages come strictly from
            your real reviewed Scenario Cards — open any topic’s Learn guide to see exactly
            what to learn, where to learn it, and one practical lab.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {recommendedTopic && (
            <div className="text-sm bg-white border border-[#DDE2EA] rounded-lg px-4 py-2.5">
              <div className="text-xs text-[#526071]">
                {clarity.unclear.length > 0 ? 'Weakest topic to fix first' : 'Recommended next focus'}
              </div>
              <div className="mt-0.5 font-medium text-[#111827]">
                {recommendedTopic.topic.name}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={downloadUserGuidePdf}
            className="px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <FileDown className="w-4 h-4 text-[#0F4C81]" aria-hidden="true" />
            <span>PDF guide</span>
          </button>
        </div>
      </div>

      {/* Mode Switch: By Priority Tier vs Clear / Unclear Ranking */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Roadmap view mode"
          className="inline-flex items-center p-1 bg-[#EFF2F6] border border-[#DDE2EA] rounded-lg self-start"
        >
          <button
            type="button"
            onClick={() => setViewMode('tiers')}
            aria-pressed={viewMode === 'tiers'}
            className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              viewMode === 'tiers'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#526071] hover:text-[#111827]'
            }`}
          >
            By priority tier
          </button>
          <button
            type="button"
            onClick={() => setViewMode('clarity')}
            aria-pressed={viewMode === 'clarity'}
            className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              viewMode === 'clarity'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#526071] hover:text-[#111827]'
            }`}
          >
            Clear vs. unclear ranking
          </button>
        </div>

        <div className="text-xs text-[#526071] tabular-nums">
          {clarity.unclear.length} needs work
          <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
          {clarity.clear.length} clear
          <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
          {clarity.unassessed.length} not assessed yet
        </div>
      </div>

      {/* Tier overview summary strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 bg-white border border-[#DDE2EA] rounded-xl divide-y md:divide-y-0 md:divide-x divide-[#DDE2EA]">
        {([1, 2, 3] as PriorityTier[]).map((tier) => {
          const stats = tierStats[tier];
          return (
            <div key={tier} className="p-5 sm:p-6">
              <div className="text-xs font-medium text-[#526071]">
                {TIER_METADATA[tier].shortLabel}
                <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
                {stats.totalTopics} topics
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-3">
                <span className="font-mono text-3xl font-semibold text-[#111827] tabular-nums">
                  {stats.completionPercent}%
                </span>
                <span className="text-xs text-[#526071] tabular-nums">
                  {stats.averageConfidence !== null
                    ? `Avg ${stats.averageConfidence.toFixed(1)}/5`
                    : 'No ratings yet'}
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full bg-[#EFF2F6] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F4C81] origin-left transition-transform duration-200"
                  style={{ transform: `scaleX(${stats.completionPercent / 100})` }}
                />
              </div>
              <div className="mt-2.5 text-xs text-[#66758A] tabular-nums">
                {stats.topicsLockedIn} locked in · {stats.totalCards} cards · {stats.dueCards} due
              </div>
            </div>
          );
        })}
      </section>

      {viewMode === 'tiers' ? (
        /* By Priority Tier View */
        ([1, 2, 3] as PriorityTier[]).map((tier) => {
          const meta = TIER_METADATA[tier];
          const rows = topicStats.filter((r) => r.topic.tier === tier);
          const showGateNotice = tier === 2 && tier2Gate.isGated;
          const softLocked = tier === 2 && tier2Gate.isGated && !tier2OverrideAcknowledged;

          return (
            <section
              key={tier}
              className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-[#DDE2EA]">
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#111827]">
                      {meta.label}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#4E5D70]">{meta.guidance}</p>
                  </div>
                  <span className="text-xs font-mono text-[#526071] tabular-nums shrink-0">
                    {tierStats[tier].completionPercent}% locked in
                  </span>
                </div>

                {showGateNotice && (
                  <div className="mt-4 p-4 rounded-lg bg-[#FFFBEB] border border-[#F5DEB3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-[#92400E] leading-relaxed max-w-2xl">
                      <span className="font-semibold">
                        {tier2OverrideAcknowledged
                          ? 'Tier 2 gate overridden: '
                          : 'Tier 2 focus advisory: '}
                      </span>
                      {tier2Gate.reason}
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleTier2Override(!tier2OverrideAcknowledged)}
                      className="px-3.5 py-2 text-xs font-medium text-[#92400E] bg-white border border-[#E5C68C] rounded-lg hover:bg-[#FEF3C7] transition-colors whitespace-nowrap shrink-0"
                    >
                      {tier2OverrideAcknowledged ? 'Restore advisory gate' : 'Override gate'}
                    </button>
                  </div>
                )}
              </div>

              <div className="divide-y divide-[#EFF2F6]">
                {rows.map((row) => renderTopicRow(row, { softLocked }))}
              </div>
            </section>
          );
        })
      ) : (
        /* Clear vs. Unclear Ranking View */
        <div className="space-y-6">
          {/* 1. Needs work / Unclear */}
          <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-[#DDE2EA] flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#92400E]">
                  Needs work — Unclear topics
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#4E5D70]">
                  Reviewed topics below 4.0/5 confidence, ranked weakest first so you know what
                  to fix next.
                </p>
              </div>
              <span className="text-xs font-mono text-[#526071] tabular-nums">
                {clarity.unclear.length} ranked
              </span>
            </div>
            {clarity.unclear.length === 0 ? (
              <p className="px-6 py-6 text-sm text-[#526071]">
                No unclear topics yet. Review your Scenario Cards honestly using 1, 3, or 5 and
                any weak topics will appear here automatically.
              </p>
            ) : (
              <div className="divide-y divide-[#EFF2F6]">
                {clarity.unclear.map((row, idx) =>
                  renderTopicRow(row, { rankNumber: idx + 1 }),
                )}
              </div>
            )}
          </section>

          {/* 2. Clear / Locked In */}
          <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-[#DDE2EA] flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#065F46]">
                  Clear — Strong confidence topics
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#4E5D70]">
                  Reviewed topics averaging 4.0/5 or higher, ranked strongest first.
                </p>
              </div>
              <span className="text-xs font-mono text-[#526071] tabular-nums">
                {clarity.clear.length} ranked
              </span>
            </div>
            {clarity.clear.length === 0 ? (
              <p className="px-6 py-6 text-sm text-[#526071]">
                No topics marked Clear yet. Keep reviewing until a topic reaches an average
                confidence of 4.0/5 or higher.
              </p>
            ) : (
              <div className="divide-y divide-[#EFF2F6]">
                {clarity.clear.map((row, idx) =>
                  renderTopicRow(row, { rankNumber: idx + 1 }),
                )}
              </div>
            )}
          </section>

          {/* 3. Not assessed yet */}
          <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-[#DDE2EA] flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#111827]">
                  Not assessed yet
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#4E5D70]">
                  Topics with 0 reviewed cards stay separate so you never confuse an unstarted
                  topic with a weak one. Open any Learn guide to start cleanly.
                </p>
              </div>
              <span className="text-xs font-mono text-[#526071] tabular-nums">
                {clarity.unassessed.length} remaining
              </span>
            </div>
            {clarity.unassessed.length === 0 ? (
              <p className="px-6 py-6 text-sm text-[#047857] font-medium">
                Every syllabus topic has at least one real reviewed Scenario Card.
              </p>
            ) : (
              <div className="divide-y divide-[#EFF2F6]">
                {clarity.unassessed.map((row) => renderTopicRow(row))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
