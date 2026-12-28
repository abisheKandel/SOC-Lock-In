import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { FileCheck2, Pencil, Search, Trash2 } from 'lucide-react';
import type { PriorityTier, ScenarioCard, ScenarioCardDraft } from '../types/soc';
import { getTopicById, SYLLABUS_TOPICS, TIER_METADATA } from '../data/syllabus';
import {
  type CardValidationErrors,
  FIELD_LIMITS,
  validateCardDraft,
} from '../utils/validation';
import { formatDueLabel } from '../utils/spacedRepetition';
import {
  applyCardSuggestions,
  type CardCheckResult,
  type CardCheckSuggestions,
  type CardCheckVerdict,
  checkCardDraftWithGemini,
} from '../utils/cardCheck';

interface CardEditorViewProps {
  cards: ScenarioCard[];
  now: Date;
  editingCard: ScenarioCard | null;
  presetTopicId: string | null;
  presetTier: PriorityTier | null;
  isSignedIn: boolean;
  onSaveCard: (draft: ScenarioCardDraft, existingCardId?: string) => Promise<void>;
  onDeleteCard: (cardId: string) => Promise<void>;
  onStartEdit: (card: ScenarioCard | null) => void;
  onClearPresets: () => void;
  onSignIn: () => void;
}

const EMPTY_DRAFT: ScenarioCardDraft = {
  topicId: SYLLABUS_TOPICS[0].id,
  tier: 1,
  scenarioFront: '',
  conceptName: '',
  plainExplanation: '',
  interviewAngle: '',
  toolOrCommand: '',
};

const VERDICT_META: Record<
  CardCheckVerdict,
  { label: string; textClass: string; boxClass: string }
> = {
  strong: {
    label: 'Strong card',
    textClass: 'text-[#065F46]',
    boxClass: 'bg-[#ECFDF5] border-[#B7E4D3]',
  },
  needs_polish: {
    label: 'Needs a quick polish',
    textClass: 'text-[#92400E]',
    boxClass: 'bg-[#FFFBEB] border-[#F5DEB3]',
  },
  accuracy_issue: {
    label: 'Technical accuracy issue',
    textClass: 'text-[#991B1B]',
    boxClass: 'bg-[#FEF2F2] border-[#F2C6C6]',
  },
};

const SUGGESTION_FIELDS: Array<{
  key: Exclude<keyof CardCheckSuggestions, 'suggestedTier' | 'tierNote'>;
  label: string;
  mono?: boolean;
}> = [
  { key: 'scenarioFront', label: 'Alert mini-scenario' },
  { key: 'conceptName', label: 'Concept name' },
  { key: 'plainExplanation', label: 'Plain-English explanation' },
  { key: 'interviewAngle', label: 'Interview angle' },
  { key: 'toolOrCommand', label: 'Tool / log / command', mono: true },
];

export function CardEditorView({
  cards,
  now,
  editingCard,
  presetTopicId,
  presetTier,
  isSignedIn,
  onSaveCard,
  onDeleteCard,
  onStartEdit,
  onClearPresets,
  onSignIn,
}: CardEditorViewProps) {
  const [draft, setDraft] = useState<ScenarioCardDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<CardValidationErrors>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [tierFilter, setTierFilter] = useState<'all' | '1' | '2' | '3'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [checking, setChecking] = useState<boolean>(false);
  const [checkResult, setCheckResult] = useState<CardCheckResult | null>(null);
  const [checkError, setCheckError] = useState<string>('');
  const [checkSnapshot, setCheckSnapshot] = useState<string>('');

  useEffect(() => {
    if (editingCard) {
      setDraft({
        topicId: editingCard.topicId,
        tier: editingCard.tier,
        scenarioFront: editingCard.scenarioFront,
        conceptName: editingCard.conceptName,
        plainExplanation: editingCard.plainExplanation,
        interviewAngle: editingCard.interviewAngle,
        toolOrCommand: editingCard.toolOrCommand,
      });
      setErrors({});
      setFeedback('');
      setCheckResult(null);
      setCheckError('');
    } else if (presetTopicId) {
      const topic = getTopicById(presetTopicId);
      setDraft({
        ...EMPTY_DRAFT,
        topicId: topic ? topic.id : SYLLABUS_TOPICS[0].id,
        tier: presetTier ?? topic?.tier ?? 1,
      });
      setErrors({});
      setFeedback('');
      setCheckResult(null);
      setCheckError('');
      onClearPresets();
    }
  }, [editingCard, presetTopicId, presetTier, onClearPresets]);

  const handleTopicChange = (topicId: string) => {
    const topic = getTopicById(topicId);
    setDraft((prev) => ({
      ...prev,
      topicId,
      tier: topic ? topic.tier : prev.tier,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback('');

    const validationErrors = validateCardDraft(draft);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    if (!isSignedIn) {
      onSignIn();
      return;
    }

    setSaving(true);
    try {
      await onSaveCard(draft, editingCard?.id);
      if (editingCard) {
        setFeedback(`Updated "${draft.conceptName.trim()}".`);
        onStartEdit(null);
      } else {
        setFeedback(`Saved "${draft.conceptName.trim()}" — ready in your Review queue.`);
      }
      setDraft({
        ...EMPTY_DRAFT,
        topicId: draft.topicId,
        tier: draft.tier,
      });
      setErrors({});
      setCheckResult(null);
      setCheckError('');
      setCheckSnapshot('');
    } catch {
      setFeedback('Could not save card. Please verify your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCheckWithGemini = async () => {
    setCheckError('');
    setFeedback('');
    const validationErrors = validateCardDraft(draft);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setChecking(true);
    try {
      const result = await checkCardDraftWithGemini(draft);
      setCheckResult(result);
      setCheckSnapshot(JSON.stringify(draft));
    } catch (error) {
      setCheckError(
        error instanceof Error
          ? error.message
          : 'Could not check this card right now. Please try again.',
      );
    } finally {
      setChecking(false);
    }
  };

  const applySuggestions = (fields?: Array<keyof CardCheckSuggestions>) => {
    if (!checkResult) return;
    const nextDraft = applyCardSuggestions(draft, checkResult.suggestedImprovements, fields);
    setDraft(nextDraft);
    setErrors({});
    setFeedback(
      fields && fields.length === 1
        ? 'Applied suggested update to your draft.'
        : 'Applied Gemini suggestions to your draft. Review and save when ready.',
    );
  };

  const draftEditedSinceCheck =
    checkResult !== null && checkSnapshot !== '' && JSON.stringify(draft) !== checkSnapshot;

  const hasApplicableSuggestions = Boolean(
    checkResult &&
      (SUGGESTION_FIELDS.some(({ key }) =>
        Boolean(checkResult.suggestedImprovements[key]?.trim()),
      ) ||
        (checkResult.suggestedImprovements.suggestedTier &&
          checkResult.suggestedImprovements.suggestedTier !== draft.tier)),
  );

  const filteredCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...cards]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .filter((card) => {
        if (tierFilter !== 'all' && String(card.tier) !== tierFilter) return false;
        if (!q) return true;
        const topicName = getTopicById(card.topicId)?.name ?? '';
        return (
          card.conceptName.toLowerCase().includes(q) ||
          card.scenarioFront.toLowerCase().includes(q) ||
          card.toolOrCommand.toLowerCase().includes(q) ||
          topicName.toLowerCase().includes(q)
        );
      });
  }, [cards, searchTerm, tierFilter]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-[#526071]">
          Convert today’s mistakes into active-recall SOC scenarios in under a minute
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#111827]">
          {editingCard ? 'Edit scenario card' : 'Add scenario card'}
        </h1>
      </div>

      {/* Form + Live Preview Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="lg:col-span-7 bg-white border border-[#DDE2EA] rounded-xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="card-topic"
                className="block text-xs font-medium text-[#111827] mb-1.5"
              >
                Topic
              </label>
              <select
                id="card-topic"
                value={draft.topicId}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
              >
                {([1, 2, 3] as PriorityTier[]).map((tier) => (
                  <optgroup key={tier} label={TIER_METADATA[tier].label}>
                    {SYLLABUS_TOPICS.filter((t) => t.tier === tier).map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {errors.topicId && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.topicId}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="card-tier"
                className="block text-xs font-medium text-[#111827] mb-1.5"
              >
                Priority tier
              </label>
              <select
                id="card-tier"
                value={draft.tier}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    tier: Number(e.target.value) as PriorityTier,
                  }))
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
              >
                <option value={1}>Tier 1 — Foundations</option>
                <option value={2}>Tier 2 — Core SOC Skills</option>
                <option value={3}>Tier 3 — Park for Later</option>
              </select>
              {errors.tier && <p className="mt-1 text-xs text-[#B91C1C]">{errors.tier}</p>}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="card-scenario" className="text-xs font-medium text-[#111827]">
                Front — Alert mini-scenario (2–4 sentences)
              </label>
              <span className="text-[11px] font-mono text-[#66758A] tabular-nums">
                {draft.scenarioFront.length}/{FIELD_LIMITS.scenarioFront.max}
              </span>
            </div>
            <textarea
              id="card-scenario"
              rows={3}
              value={draft.scenarioFront}
              maxLength={FIELD_LIMITS.scenarioFront.max}
              onChange={(e) => setDraft((prev) => ({ ...prev, scenarioFront: e.target.value }))}
              placeholder="A firewall alert flags an endpoint sending 800 outbound connections to port 4444 every minute. What might be happening, and what do you check first?"
              className="w-full px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#66758A] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
            />
            {errors.scenarioFront && (
              <p className="mt-1 text-xs text-[#B91C1C]">{errors.scenarioFront}</p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="card-concept" className="text-xs font-medium text-[#111827]">
                Back — Concept name
              </label>
              <span className="text-[11px] font-mono text-[#66758A] tabular-nums">
                {draft.conceptName.length}/{FIELD_LIMITS.conceptName.max}
              </span>
            </div>
            <input
              id="card-concept"
              type="text"
              value={draft.conceptName}
              maxLength={FIELD_LIMITS.conceptName.max}
              onChange={(e) => setDraft((prev) => ({ ...prev, conceptName: e.target.value }))}
              placeholder="e.g. Reverse Shell / C2 Beaconing"
              className="w-full min-h-[42px] px-3 py-2 text-sm text-[#111827] placeholder:text-[#66758A] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
            />
            {errors.conceptName && (
              <p className="mt-1 text-xs text-[#B91C1C]">{errors.conceptName}</p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="card-explanation" className="text-xs font-medium text-[#111827]">
                Plain-English explanation or analogy
              </label>
              <span className="text-[11px] font-mono text-[#66758A] tabular-nums">
                {draft.plainExplanation.length}/{FIELD_LIMITS.plainExplanation.max}
              </span>
            </div>
            <textarea
              id="card-explanation"
              rows={3}
              value={draft.plainExplanation}
              maxLength={FIELD_LIMITS.plainExplanation.max}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, plainExplanation: e.target.value }))
              }
              placeholder="Explain it as simply as you would to a classmate using a clear everyday analogy."
              className="w-full px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#66758A] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
            />
            {errors.plainExplanation && (
              <p className="mt-1 text-xs text-[#B91C1C]">{errors.plainExplanation}</p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="card-interview" className="text-xs font-medium text-[#111827]">
                Why employers care / interview angle
              </label>
              <span className="text-[11px] font-mono text-[#66758A] tabular-nums">
                {draft.interviewAngle.length}/{FIELD_LIMITS.interviewAngle.max}
              </span>
            </div>
            <textarea
              id="card-interview"
              rows={2}
              value={draft.interviewAngle}
              maxLength={FIELD_LIMITS.interviewAngle.max}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, interviewAngle: e.target.value }))
              }
              placeholder="What would a hiring manager want to hear you check or escalate?"
              className="w-full px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#66758A] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
            />
            {errors.interviewAngle && (
              <p className="mt-1 text-xs text-[#B91C1C]">{errors.interviewAngle}</p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="card-tool" className="text-xs font-medium text-[#111827]">
                Tool, log source, or command to check
              </label>
              <span className="text-[11px] font-mono text-[#66758A] tabular-nums">
                {draft.toolOrCommand.length}/{FIELD_LIMITS.toolOrCommand.max}
              </span>
            </div>
            <input
              id="card-tool"
              type="text"
              value={draft.toolOrCommand}
              maxLength={FIELD_LIMITS.toolOrCommand.max}
              onChange={(e) => setDraft((prev) => ({ ...prev, toolOrCommand: e.target.value }))}
              placeholder="e.g. ss -tulnp  |  Wireshark: tcp.port == 4444"
              className="w-full min-h-[42px] px-3 py-2 font-mono text-xs sm:text-sm text-[#111827] placeholder:text-[#66758A] placeholder:font-sans bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
            />
            {errors.toolOrCommand && (
              <p className="mt-1 text-xs text-[#B91C1C]">{errors.toolOrCommand}</p>
            )}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCheckWithGemini()}
              disabled={checking || saving}
              className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0F4C81] bg-[#EBF2F8] rounded-lg hover:bg-[#DCE9F4] transition-colors flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              <span>{checking ? 'Checking with Gemini...' : 'Check with Gemini'}</span>
            </button>
            <button
              type="submit"
              disabled={saving || checking}
              className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingCard
                  ? 'Save changes'
                  : isSignedIn
                    ? 'Save scenario card'
                    : 'Sign in to save card'}
            </button>
            {editingCard && (
              <button
                type="button"
                onClick={() => {
                  onStartEdit(null);
                  setDraft(EMPTY_DRAFT);
                  setErrors({});
                  setCheckResult(null);
                  setCheckError('');
                }}
                className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors"
              >
                Cancel edit
              </button>
            )}
          </div>

          {checkError && (
            <p
              className="p-3 rounded-lg bg-[#FEF2F2] border border-[#F2C6C6] text-xs font-medium text-[#991B1B]"
              role="alert"
            >
              {checkError}
            </p>
          )}

          {feedback && (
            <p className="text-xs font-medium text-[#047857]" role="status">
              {feedback}
            </p>
          )}
        </form>

        {/* Right Column: Live Preview + Gemini Review Feedback */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-6 space-y-4">
            <div className="text-xs text-[#526071]">
              Live preview
              <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
              {TIER_METADATA[draft.tier].shortLabel}
              <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
              {getTopicById(draft.topicId)?.name ?? 'Topic'}
            </div>

            <div className="pb-4 border-b border-[#EFF2F6]">
              <div className="text-[11px] font-medium text-[#66758A]">Front</div>
              <p className="mt-1 text-sm font-medium text-[#111827] leading-relaxed break-words [overflow-wrap:anywhere]">
                {draft.scenarioFront.trim() ||
                  'Your short alert mini-scenario will appear here.'}
              </p>
            </div>

            <div className="space-y-3">
              <div className="text-[11px] font-medium text-[#66758A]">Back</div>
              <div className="font-display text-lg font-semibold text-[#111827] break-words [overflow-wrap:anywhere]">
                {draft.conceptName.trim() || 'Concept Name'}
              </div>
              <p className="text-xs text-[#4E5D70] leading-relaxed break-words [overflow-wrap:anywhere]">
                {draft.plainExplanation.trim() || 'Plain-English explanation or analogy.'}
              </p>
              <p className="text-xs text-[#4E5D70] leading-relaxed break-words [overflow-wrap:anywhere]">
                <span className="font-medium text-[#111827]">Interview angle: </span>
                {draft.interviewAngle.trim() || 'Why hiring managers care about this concept.'}
              </p>
              <div className="p-2.5 rounded-lg bg-[#EFF2F6] font-mono text-xs text-[#111827] break-words [overflow-wrap:anywhere]">
                {draft.toolOrCommand.trim() || 'Tool / log / command to check'}
              </div>
            </div>
          </div>

          <section
            aria-label="Gemini card review"
            className="bg-white border border-[#DDE2EA] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#EFF2F6]">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Gemini review
              </h2>
              {draftEditedSinceCheck && (
                <span className="text-[11px] text-[#66758A]">
                  Edited since last check
                </span>
              )}
            </div>

            {!checkResult && !checking && (
              <p className="text-xs text-[#526071] leading-relaxed">
                Fill in your draft card and select <span className="font-medium text-[#111827]">Check with Gemini</span> to verify technical accuracy, port and log references, plain-English clarity, interview usefulness, and Priority Tier fit.
              </p>
            )}

            {checking && (
              <div className="space-y-2.5" aria-live="polite">
                <p className="text-xs text-[#526071]">
                  Checking accuracy, commands, clarity, and tier fit...
                </p>
                <div className="h-3 w-4/5 bg-[#EFF2F6] rounded animate-pulse" />
                <div className="h-3 w-full bg-[#EFF2F6] rounded animate-pulse" />
                <div className="h-3 w-2/3 bg-[#EFF2F6] rounded animate-pulse" />
              </div>
            )}

            {checkResult && !checking && (
              <div className="space-y-4 card-reveal">
                <div
                  className={`p-3.5 rounded-lg border ${VERDICT_META[checkResult.overallVerdict].boxClass}`}
                >
                  <div
                    className={`text-xs font-semibold ${VERDICT_META[checkResult.overallVerdict].textClass}`}
                  >
                    {VERDICT_META[checkResult.overallVerdict].label}
                  </div>
                  <p className="mt-1 text-xs text-[#111827] leading-relaxed">
                    {checkResult.summary}
                  </p>
                </div>

                {checkResult.accuracyIssues.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-[#991B1B]">
                      Things to fix
                    </div>
                    <ul className="mt-1.5 space-y-1.5 text-xs text-[#111827] leading-relaxed list-disc pl-4">
                      {checkResult.accuracyIssues.map((issue, idx) => (
                        <li key={idx}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {checkResult.strengths.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-[#065F46]">
                      What works well
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#4E5D70] leading-relaxed list-disc pl-4">
                      {checkResult.strengths.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {checkResult.suggestedImprovements.suggestedTier &&
                  checkResult.suggestedImprovements.suggestedTier !== draft.tier && (
                    <div className="p-3 rounded-lg bg-[#F6F7F9] border border-[#DDE2EA] flex items-center justify-between gap-3">
                      <div className="text-xs text-[#4E5D70] leading-relaxed">
                        <span className="font-medium text-[#111827]">
                          Suggested Tier {checkResult.suggestedImprovements.suggestedTier}:{' '}
                        </span>
                        {checkResult.suggestedImprovements.tierNote ||
                          'Better match for this concept.'}
                      </div>
                      <button
                        type="button"
                        onClick={() => applySuggestions(['suggestedTier'])}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#0F4C81] bg-[#EBF2F8] rounded-md hover:bg-[#DCE9F4] whitespace-nowrap shrink-0"
                      >
                        Set Tier {checkResult.suggestedImprovements.suggestedTier}
                      </button>
                    </div>
                  )}

                {hasApplicableSuggestions && (
                  <div className="pt-3 border-t border-[#EFF2F6] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#111827]">
                        Suggested improvements
                      </span>
                      <button
                        type="button"
                        onClick={() => applySuggestions()}
                        className="text-xs font-medium text-[#0F4C81] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        Apply all
                      </button>
                    </div>

                    {SUGGESTION_FIELDS.map(({ key, label, mono }) => {
                      const val = checkResult.suggestedImprovements[key];
                      if (!val || !val.trim()) return null;
                      return (
                        <div
                          key={key}
                          className="p-3 rounded-lg bg-[#F6F7F9] border border-[#DDE2EA] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#526071]">
                              {label}
                            </span>
                            <button
                              type="button"
                              onClick={() => applySuggestions([key])}
                              className="text-[11px] font-medium text-[#0F4C81] hover:underline underline-offset-4 whitespace-nowrap"
                            >
                              Use this
                            </button>
                          </div>
                          <p
                            className={`text-xs text-[#111827] leading-relaxed break-words ${
                              mono ? 'font-mono' : ''
                            }`}
                          >
                            {val}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Manage Saved Cards */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DDE2EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111827]">
              Saved scenario cards
            </h2>
            <p className="text-xs text-[#526071] tabular-nums">
              {cards.length} {cards.length === 1 ? 'card' : 'cards'} in your deck
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#66758A] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <label htmlFor="search-cards" className="sr-only">
                Search saved cards
              </label>
              <input
                id="search-cards"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search cards..."
                className="min-h-[36px] pl-8 pr-3 py-1.5 text-xs text-[#111827] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none w-48"
              />
            </div>

            <select
              aria-label="Filter saved cards by tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as 'all' | '1' | '2' | '3')}
              className="min-h-[36px] px-2.5 py-1.5 text-xs text-[#111827] bg-white border border-[#DDE2EA] rounded-lg focus:border-[#0F4C81] focus:outline-none"
            >
              <option value="all">All tiers</option>
              <option value="1">Tier 1</option>
              <option value="2">Tier 2</option>
              <option value="3">Tier 3</option>
            </select>
          </div>
        </div>

        {filteredCards.length === 0 ? (
          <div className="px-6 py-10 text-sm text-[#526071]">
            {cards.length === 0
              ? 'No scenario cards saved yet. Use the form above to add your first card.'
              : 'No cards match your search or tier filter.'}
          </div>
        ) : (
          <div className="divide-y divide-[#EFF2F6]">
            {filteredCards.map((card) => {
              const topicName = getTopicById(card.topicId)?.name ?? card.topicId;
              const isConfirming = confirmDeleteId === card.id;
              return (
                <div
                  key={card.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111827] truncate">
                      {card.conceptName}
                    </div>
                    <div className="mt-0.5 text-xs text-[#526071] tabular-nums">
                      Tier {card.tier}
                      <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
                      {topicName}
                      <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
                      {card.reviewCount > 0 ? `Confidence ${card.confidence}/5` : 'Unreviewed'}
                      <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
                      {formatDueLabel(card.nextReviewAt, now)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onStartEdit(card);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      aria-label={`Edit ${card.conceptName}`}
                      className="px-3 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteCard(card.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] transition-colors"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 text-xs text-[#526071] hover:text-[#111827]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(card.id)}
                        aria-label={`Delete ${card.conceptName}`}
                        className="p-2 text-[#66758A] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
