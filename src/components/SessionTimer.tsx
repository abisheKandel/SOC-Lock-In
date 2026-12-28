import { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw } from 'lucide-react';
import type { BlockType, ScheduleMode } from '../types/soc';
import { MODE_CONFIG } from '../utils/metrics';
import { FIELD_LIMITS } from '../utils/validation';

interface SessionTimerProps {
  mode: ScheduleMode;
  activeTopicId: string;
  isSignedIn: boolean;
  onLogBlock: (payload: {
    blockType: BlockType;
    topicId: string;
    durationMinutes: number;
    countsAsSavedDay: boolean;
    notes: string;
  }) => Promise<void>;
  onRequireSignIn: () => void;
}

export function SessionTimer({
  mode,
  activeTopicId,
  isSignedIn,
  onLogBlock,
  onRequireSignIn,
}: SessionTimerProps) {
  const blocks = MODE_CONFIG[mode].blocks;
  const [selectedBlockId, setSelectedBlockId] = useState<string>(blocks[0].id);
  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) ?? blocks[0];

  const [secondsLeft, setSecondsLeft] = useState<number>(selectedBlock.defaultMinutes * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');

  // Reset block selection cleanly when schedule mode switches.
  useEffect(() => {
    const nextFirst = MODE_CONFIG[mode].blocks[0];
    setSelectedBlockId(nextFirst.id);
    setSecondsLeft(nextFirst.defaultMinutes * 60);
    setRunning(false);
    setFeedback('');
  }, [mode]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFeedback('Block timer finished. Log this block when ready.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const selectBlock = (blockId: string) => {
    const next = blocks.find((b) => b.id === blockId);
    if (!next) return;
    setSelectedBlockId(next.id);
    setSecondsLeft(next.defaultMinutes * 60);
    setRunning(false);
    setFeedback('');
  };

  const resetTimer = () => {
    setSecondsLeft(selectedBlock.defaultMinutes * 60);
    setRunning(false);
    setFeedback('');
  };

  const handleLog = async () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const elapsedSeconds = selectedBlock.defaultMinutes * 60 - secondsLeft;
    // If timer was actually run for >= 1 min, log elapsed minutes; otherwise log the block's planned length.
    const durationMinutes =
      elapsedSeconds >= 60
        ? Math.round(elapsedSeconds / 60)
        : selectedBlock.defaultMinutes;

    setSaving(true);
    setFeedback('');
    try {
      await onLogBlock({
        blockType: selectedBlock.blockType,
        topicId: activeTopicId,
        durationMinutes,
        countsAsSavedDay: !selectedBlock.isMandatoryBreak,
        notes: note,
      });
      setNote('');
      setRunning(false);
      setSecondsLeft(selectedBlock.defaultMinutes * 60);
      setFeedback(`Logged ${selectedBlock.title} (${durationMinutes} min).`);
    } catch {
      setFeedback('Could not save this block. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const totalSeconds = selectedBlock.defaultMinutes * 60;
  const progressRatio = totalSeconds > 0 ? Math.min(1, (totalSeconds - secondsLeft) / totalSeconds) : 0;

  return (
    <section className="bg-white border border-[#DDE2EA] rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#DDE2EA]">
        <h2 className="font-display text-lg font-semibold text-[#111827]">
          Study block timer
        </h2>
        <span className="text-xs text-[#526071] tabular-nums">
          {MODE_CONFIG[mode].label} · {blocks.length} blocks
        </span>
      </div>

      {/* Block selector list */}
      <div className="mt-3 divide-y divide-[#EFF2F6]">
        {blocks.map((block) => {
          const isSelected = block.id === selectedBlock.id;
          return (
            <button
              key={block.id}
              type="button"
              onClick={() => selectBlock(block.id)}
              aria-pressed={isSelected}
              className={`w-full py-2 px-3 flex items-center justify-between gap-3 text-left rounded-lg transition-colors ${
                isSelected
                  ? 'bg-[#EBF2F8] text-[#0F4C81]'
                  : 'text-[#111827] hover:bg-[#F6F7F9]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{block.title}</div>
                <div
                  className={`text-xs truncate ${
                    isSelected ? 'text-[#0F4C81]/80' : 'text-[#66758A]'
                  }`}
                >
                  {block.description}
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums whitespace-nowrap shrink-0 text-[#4E5D70]">
                {block.rangeLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Timer display */}
      <div className="mt-4 pt-4 border-t border-[#DDE2EA]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs text-[#526071]">
              {selectedBlock.isMandatoryBreak
                ? 'Step away from your screen'
                : 'Active block'}
            </div>
            <div
              data-testid="timer-display"
              className="mt-1 font-mono text-4xl sm:text-5xl font-medium tracking-tight text-[#111827] tabular-nums"
            >
              {formattedTime}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{secondsLeft === totalSeconds ? 'Start block' : 'Resume'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              aria-label="Reset block timer"
              className="p-2.5 min-h-[44px] min-w-[44px] text-[#4E5D70] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Hairline progress rail */}
        <div className="mt-4 h-1.5 w-full bg-[#EFF2F6] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#0F4C81] transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        {/* Quick wrap-up note + Log Block */}
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <label htmlFor="session-note" className="sr-only">
            Optional note for this block
          </label>
          <input
            id="session-note"
            type="text"
            value={note}
            maxLength={FIELD_LIMITS.sessionNote.max}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note (e.g. completed TryHackMe DNS room)"
            className="flex-1 min-h-[42px] px-3 py-2 text-sm text-[#111827] placeholder:text-[#66758A] bg-[#F6F7F9] border border-[#DDE2EA] rounded-lg focus:bg-white focus:border-[#0F4C81] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleLog()}
            disabled={saving}
            className="px-4 py-2 min-h-[42px] text-sm font-medium text-[#0F4C81] bg-[#EBF2F8] rounded-lg hover:bg-[#DCE9F4] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Logging...' : 'Log completed block'}</span>
          </button>
        </div>

        {feedback && (
          <p className="mt-3 text-xs font-medium text-[#047857]" role="status">
            {feedback}
          </p>
        )}
      </div>
    </section>
  );
}
