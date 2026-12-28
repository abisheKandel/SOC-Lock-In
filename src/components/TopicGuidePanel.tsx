import { ArrowUpRight } from 'lucide-react';
import type { SyllabusTopic } from '../types/soc';

interface TopicGuidePanelProps {
  topic: SyllabusTopic;
  compact?: boolean;
}

export function TopicGuidePanel({ topic, compact = false }: TopicGuidePanelProps) {
  const { guide } = topic;

  return (
    <div
      className={`${
        compact
          ? 'p-4 rounded-lg bg-[#F6F7F9] border border-[#DDE2EA]'
          : 'px-6 py-5 bg-[#F8FAFD] border-t border-[#EFF2F6]'
      } space-y-4 card-reveal`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-xs font-semibold text-[#111827]">
          Learning guide — {topic.name}
        </div>
        <span className="text-[11px] font-mono text-[#526071] tabular-nums">
          Suggested time: {guide.estimatedTime}
        </span>
      </div>

      <div className={compact ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 gap-5'}>
        <div>
          <h4 className="text-xs font-medium text-[#526071] mb-2">
            What to learn step by step
          </h4>
          <ol className="space-y-1.5 list-decimal list-inside text-xs sm:text-sm text-[#111827] leading-relaxed">
            {guide.whatToLearn.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-medium text-[#526071] mb-2">
              Where to learn it
            </h4>
            <ul className="divide-y divide-[#E4E9F0] border border-[#DDE2EA] rounded-lg bg-white overflow-hidden">
              {guide.whereToLearn.map((resource) => (
                <li key={resource.title}>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F6F7F9] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#0F4C81] leading-snug">
                        {resource.title}
                      </div>
                      <div className="text-[11px] text-[#526071]">
                        {resource.provider}
                        <span className="mx-1.5 text-[#C5CDD9]" aria-hidden="true">·</span>
                        {resource.cost}
                      </div>
                    </div>
                    <ArrowUpRight
                      className="w-3.5 h-3.5 text-[#526071] shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-medium text-[#526071] mb-1">
              Hands-on practice task
            </h4>
            <p className="text-xs text-[#111827] leading-relaxed bg-white border border-[#DDE2EA] rounded-lg px-3.5 py-2.5">
              {guide.handsOnPractice}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
