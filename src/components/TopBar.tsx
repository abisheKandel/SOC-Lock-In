import type { AppView } from '../types/soc';
import { CalendarCheck2, Layers, Map, PlusCircle } from 'lucide-react';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  isSignedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  authBusy: boolean;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof CalendarCheck2 }> = [
  { id: 'today', label: 'Today', icon: CalendarCheck2 },
  { id: 'review', label: 'Review', icon: Layers },
  { id: 'roadmap', label: 'Roadmap', icon: Map },
  { id: 'editor', label: 'Add Card', icon: PlusCircle },
];

export function TopBar({
  activeView,
  onSelectView,
  isSignedIn,
  onSignIn,
  onSignOut,
  authBusy,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#DDE2EA]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectView('today')}
            className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 hover:text-[#0F4C81] transition-colors"
          >
            SOC Lock-In
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 h-full"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full px-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors flex items-center ${
                    isActive
                      ? 'text-[#0F4C81]'
                      : 'text-[#4E5D70] hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0F4C81]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {isSignedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="px-4 py-2 text-sm font-medium text-[#111827] bg-white border border-[#C5CDD9] rounded-lg hover:bg-[#EFF2F6] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {authBusy ? 'Signing in...' : 'Sign in'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation bar — combined sticky height stays <= 15% of 844px */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white border-t border-[#DDE2EA] grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                isActive ? 'text-[#0F4C81]' : 'text-[#526071]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
