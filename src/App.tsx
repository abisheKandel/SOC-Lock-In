import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  createScenarioCard,
  defaultSettingsForUser,
  deleteScenarioCard,
  deleteStudySession,
  ensureUserSettings,
  loadStarterScenarioPack,
  logStudySession,
  recordCardReview,
  subscribeCards,
  subscribeReviewLogs,
  subscribeSessionLogs,
  subscribeSettings,
  updateActiveTopic,
  updateScenarioCard,
  updateScheduleMode,
  updateTier2Override,
} from './services/socStore';
import type {
  AppView,
  BlockType,
  ConfidenceRating,
  PriorityTier,
  ReviewLog,
  ScenarioCard,
  ScenarioCardDraft,
  ScheduleMode,
  SessionLog,
  UserSettings,
} from './types/soc';
import {
  calculateTierStats,
  calculateTopicStats,
  calculateWeeklySummary,
  evaluateTier2Gate,
  getRecommendedTopicId,
  MODE_CONFIG,
  toLocalDateKey,
} from './utils/metrics';
import { isCardDue } from './utils/spacedRepetition';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { TodayView } from './components/TodayView';
import { ReviewView } from './components/ReviewView';
import { RoadmapView } from './components/RoadmapView';
import { FileDown } from 'lucide-react';
import { CardEditorView } from './components/CardEditorView';
import { downloadUserGuidePdf } from './utils/userGuidePdf';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeView, setActiveView] = useState<AppView>('today');
  const [now, setNow] = useState<Date>(() => new Date());

  // Local preview mode state when signed out (never invents fake cards or progress).
  const [guestMode, setGuestMode] = useState<ScheduleMode>('holiday');
  const [guestTopicId, setGuestTopicId] = useState<string>('net-tcp-udp-ip');
  const [guestTier2Override, setGuestTier2Override] = useState<boolean>(false);

  // Authenticated Firestore state
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [cards, setCards] = useState<ScenarioCard[]>([]);
  const [reviewLogs, setReviewLogs] = useState<ReviewLog[]>([]);
  const [sessionLogs, setSessionLogs] = useState<SessionLog[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [loadingStarter, setLoadingStarter] = useState(false);

  // Cross-view handoff params
  const [reviewLaunchTopicId, setReviewLaunchTopicId] = useState<string | null>(null);
  const [reviewLaunchLowEnergy, setReviewLaunchLowEnergy] = useState<boolean>(false);
  const [editingCard, setEditingCard] = useState<ScenarioCard | null>(null);
  const [editorPresetTopicId, setEditorPresetTopicId] = useState<string | null>(null);
  const [editorPresetTier, setEditorPresetTier] = useState<PriorityTier | null>(null);

  // Refresh real clock once per minute so date keys and due counts stay truthful.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setSettings(null);
        setCards([]);
        setReviewLogs([]);
        setSessionLogs([]);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Subscribe to user-scoped Firestore data only after auth is ready & signed in
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;
    setDataLoading(true);
    setSettings(defaultSettingsForUser(uid));

    let unsubSettings = () => {};
    let unsubCards = () => {};
    let unsubReviews = () => {};
    let unsubSessions = () => {};

    void (async () => {
      try {
        const ensured = await ensureUserSettings(uid);
        if (cancelled) return;
        setSettings(ensured);
      } catch (err) {
        console.error('Failed to initialize user settings:', err);
      }
      if (cancelled) return;
      unsubSettings = subscribeSettings(uid, setSettings);
      unsubCards = subscribeCards(uid, (items) => {
        setCards(items);
        setDataLoading(false);
      });
      unsubReviews = subscribeReviewLogs(uid, setReviewLogs);
      unsubSessions = subscribeSessionLogs(uid, setSessionLogs);
    })();

    return () => {
      cancelled = true;
      unsubSettings();
      unsubCards();
      unsubReviews();
      unsubSessions();
    };
  }, [authReady, uid]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user') {
        setAuthError('Sign-in did not complete. Please allow popups and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setActiveView('today');
      setEditingCard(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const activeMode: ScheduleMode = settings?.activeMode ?? guestMode;
  const activeTopicId: string = settings?.activeTopicId ?? guestTopicId;
  const tier2OverrideAcknowledged: boolean =
    settings?.tier2OverrideAcknowledged ?? guestTier2Override;
  const weeklyDeepDayTarget =
    settings?.weeklyDeepDayTarget ?? MODE_CONFIG[activeMode].defaultDeepDayTarget;
  const weeklySavedDayTarget =
    settings?.weeklySavedDayTarget ?? MODE_CONFIG[activeMode].defaultSavedDayTarget;

  // Derived truthful metrics (always 0 / empty before real logs)
  const topicStats = useMemo(() => calculateTopicStats(cards, now), [cards, now]);
  const tierStats = useMemo(() => calculateTierStats(topicStats), [topicStats]);
  const tier2Gate = useMemo(() => evaluateTier2Gate(tierStats[1]), [tierStats]);
  const summary = useMemo(
    () => calculateWeeklySummary(sessionLogs, reviewLogs, activeMode, now),
    [sessionLogs, reviewLogs, activeMode, now],
  );
  const dueCount = useMemo(
    () => cards.filter((c) => isCardDue(c, now)).length,
    [cards, now],
  );
  const todayKey = toLocalDateKey(now);
  const todaySessions = useMemo(
    () => sessionLogs.filter((s) => s.dateKey === todayKey),
    [sessionLogs, todayKey],
  );

  const recommendedTopicId = useMemo(
    () => getRecommendedTopicId(topicStats, !tier2Gate.isGated || tier2OverrideAcknowledged),
    [topicStats, tier2Gate.isGated, tier2OverrideAcknowledged],
  );
  const effectiveActiveTopicId = activeTopicId || recommendedTopicId;

  const handleModeChange = async (mode: ScheduleMode) => {
    if (!uid) {
      setGuestMode(mode);
      return;
    }
    await updateScheduleMode(uid, mode);
  };

  const handleActiveTopicChange = async (topicId: string) => {
    if (!uid) {
      setGuestTopicId(topicId);
      return;
    }
    await updateActiveTopic(uid, topicId);
  };

  const handleTier2Override = async (acknowledged: boolean) => {
    if (!uid) {
      setGuestTier2Override(acknowledged);
      return;
    }
    await updateTier2Override(uid, acknowledged);
  };

  const handleLogBlock = async (payload: {
    blockType: BlockType;
    topicId: string;
    durationMinutes: number;
    countsAsSavedDay: boolean;
    notes: string;
  }) => {
    if (!uid) return;
    await logStudySession(uid, {
      mode: activeMode,
      ...payload,
    });
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!uid) return;
    await deleteStudySession(uid, sessionId);
  };

  const handleRateCard = async (
    card: ScenarioCard,
    rating: ConfidenceRating,
    studyMode: 'standard' | 'low_energy',
  ) => {
    if (!uid) throw new Error('Not signed in');
    return recordCardReview(uid, card, rating, studyMode);
  };

  const handleSaveCard = async (draft: ScenarioCardDraft, existingCardId?: string) => {
    if (!uid) return;
    if (existingCardId) {
      await updateScenarioCard(uid, existingCardId, draft);
    } else {
      await createScenarioCard(uid, draft);
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!uid) return;
    await deleteScenarioCard(uid, cardId);
    if (editingCard?.id === cardId) setEditingCard(null);
  };

  const handleLoadStarterPack = async () => {
    if (!uid || loadingStarter) return;
    setLoadingStarter(true);
    try {
      await loadStarterScenarioPack(uid);
    } finally {
      setLoadingStarter(false);
    }
  };

  const handleStartReview = (opts?: { lowEnergy?: boolean; topicId?: string }) => {
    setReviewLaunchLowEnergy(Boolean(opts?.lowEnergy));
    setReviewLaunchTopicId(opts?.topicId ?? null);
    setActiveView('review');
  };

  const handleClearLaunchParams = useCallback(() => {
    setReviewLaunchLowEnergy(false);
    setReviewLaunchTopicId(null);
  }, []);

  const handleClearEditorPresets = useCallback(() => {
    setEditorPresetTopicId(null);
    setEditorPresetTier(null);
  }, []);

  const handleAddCardForTopic = (topicId: string, tier: PriorityTier) => {
    setEditingCard(null);
    setEditorPresetTopicId(topicId);
    setEditorPresetTier(tier);
    setActiveView('editor');
  };

  const handleEditCard = (card: ScenarioCard) => {
    setEditingCard(card);
    setActiveView('editor');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F6F7F9] text-[#111827] pb-20 md:pb-12">
        <TopBar
          activeView={activeView}
          onSelectView={(view) => {
            if (view !== 'editor') setEditingCard(null);
            setActiveView(view);
          }}
          isSignedIn={Boolean(user)}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          authBusy={authBusy}
        />

        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-6">
          {authError && (
            <div
              role="alert"
              className="mb-6 px-4 py-3 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#F2C6C6] rounded-lg"
            >
              {authError}
            </div>
          )}

          {dataLoading && cards.length === 0 ? (
            <div className="space-y-6" aria-label="Loading workspace">
              <div className="h-10 w-64 bg-[#E5E9F0] rounded-lg animate-pulse" />
              <div className="h-28 w-full bg-white border border-[#DDE2EA] rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 h-80 bg-white border border-[#DDE2EA] rounded-xl animate-pulse" />
                <div className="lg:col-span-5 h-80 bg-white border border-[#DDE2EA] rounded-xl animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              {activeView === 'today' && (
                <TodayView
                  now={now}
                  mode={activeMode}
                  weeklyDeepDayTarget={weeklyDeepDayTarget}
                  weeklySavedDayTarget={weeklySavedDayTarget}
                  activeTopicId={effectiveActiveTopicId}
                  dueCount={dueCount}
                  totalCards={cards.length}
                  summary={summary}
                  topicStats={topicStats}
                  todaySessions={todaySessions}
                  isSignedIn={Boolean(user)}
                  starterPackLoaded={Boolean(settings?.starterPackLoaded)}
                  loadingStarter={loadingStarter}
                  tier2Gated={tier2Gate.isGated}
                  tier2OverrideAcknowledged={tier2OverrideAcknowledged}
                  onModeChange={(m) => void handleModeChange(m)}
                  onActiveTopicChange={(id) => void handleActiveTopicChange(id)}
                  onLogBlock={handleLogBlock}
                  onDeleteSession={handleDeleteSession}
                  onStartReview={handleStartReview}
                  onNavigate={setActiveView}
                  onLoadStarterPack={handleLoadStarterPack}
                  onSignIn={() => void handleSignIn()}
                />
              )}

              {activeView === 'review' && (
                <ReviewView
                  cards={cards}
                  now={now}
                  initialTopicId={reviewLaunchTopicId}
                  initialLowEnergy={reviewLaunchLowEnergy}
                  isSignedIn={Boolean(user)}
                  starterPackLoaded={Boolean(settings?.starterPackLoaded)}
                  loadingStarter={loadingStarter}
                  tier2Gated={tier2Gate.isGated}
                  tier2OverrideAcknowledged={tier2OverrideAcknowledged}
                  onRateCard={handleRateCard}
                  onOverrideTier2={(val) => void handleTier2Override(val)}
                  onLoadStarterPack={handleLoadStarterPack}
                  onNavigate={setActiveView}
                  onEditCard={handleEditCard}
                  onClearLaunchParams={handleClearLaunchParams}
                  onSignIn={() => void handleSignIn()}
                />
              )}

              {activeView === 'roadmap' && (
                <RoadmapView
                  topicStats={topicStats}
                  tierStats={tierStats}
                  activeTopicId={effectiveActiveTopicId}
                  tier2Gate={tier2Gate}
                  tier2OverrideAcknowledged={tier2OverrideAcknowledged}
                  onSetFocusTopic={(id) => void handleActiveTopicChange(id)}
                  onStudyTopic={(topicId) => handleStartReview({ topicId })}
                  onAddCardForTopic={handleAddCardForTopic}
                  onToggleTier2Override={(val) => void handleTier2Override(val)}
                />
              )}

              {activeView === 'editor' && (
                <CardEditorView
                  cards={cards}
                  now={now}
                  editingCard={editingCard}
                  presetTopicId={editorPresetTopicId}
                  presetTier={editorPresetTier}
                  isSignedIn={Boolean(user)}
                  onSaveCard={handleSaveCard}
                  onDeleteCard={handleDeleteCard}
                  onStartEdit={setEditingCard}
                  onClearPresets={handleClearEditorPresets}
                  onSignIn={() => void handleSignIn()}
                />
              )}
            </>
          )}
        </main>

        <footer className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 mt-6 border-t border-[#DDE2EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#526071]">
          <span>SOC Lock-In · Private Firestore sync · Zero fake progress</span>
          <button
            type="button"
            onClick={downloadUserGuidePdf}
            className="inline-flex items-center gap-1.5 font-medium text-[#0F4C81] hover:text-[#0B3A63] underline underline-offset-4 self-start sm:self-auto"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download User Guide (PDF)</span>
          </button>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
