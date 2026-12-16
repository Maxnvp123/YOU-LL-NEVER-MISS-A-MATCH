import { useEffect, useMemo, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { DualStatsSection } from './components/DualStatsSection';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { MatchFormModal } from './components/MatchFormModal';
import { MatchSelector } from './components/MatchSelector';
import { RatePlayerModal } from './components/RatePlayerModal';
import { useAuth } from './hooks/useAuth';
import { useClubData } from './hooks/useClubData';
import { useHashRoute } from './hooks/useHashRoute';
import { useLanguage } from './i18n/LanguageContext';
import { buildMatchComparisonRows, buildSeasonComparisonRows } from './lib/stats';
import { isSupabaseConfigured } from './lib/supabase';
import type { ComparisonRow, MatchRecord } from './types/database';

export function App() {
  const { mode, routeMatchId, navigateToMatch, navigateToSeason } = useHashRoute();
  const { t } = useLanguage();
  const auth = useAuth();
  const club = useClubData();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [matchModalOpen, setMatchModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);
  const [ratingTarget, setRatingTarget] = useState<ComparisonRow | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAuthModalOpen(false);
        setMatchModalOpen(false);
        setRatingTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedMatch = useMemo(() => {
    if (club.matches.length === 0) return null;
    if (routeMatchId) {
      return club.matches.find((m) => m.id === routeMatchId) || club.matches[0];
    }
    return club.matches[0];
  }, [club.matches, routeMatchId]);

  const rows = useMemo(() => {
    if (mode === 'match') {
      if (!selectedMatch) return [];
      return buildMatchComparisonRows({
        matchId: selectedMatch.id,
        players: club.players,
        matches: club.matches,
        realStats: club.realStats,
        fanRatings: club.fanRatings,
        profilesMap: club.profilesMap,
        currentUserId: auth.user?.id ?? null
      });
    }

    return buildSeasonComparisonRows({
      players: club.players,
      matches: club.matches,
      realStats: club.realStats,
      fanRatings: club.fanRatings,
      profilesMap: club.profilesMap,
      currentUserId: auth.user?.id ?? null
    });
  }, [
    mode,
    selectedMatch,
    club.players,
    club.matches,
    club.realStats,
    club.fanRatings,
    club.profilesMap,
    auth.user?.id
  ]);

  const handleOpenAddMatch = () => {
    if (!auth.user) {
      setAuthModalOpen(true);
      return;
    }
    if (!auth.canEditMatches) {
      showToast(t.adminOnlyAdd);
      return;
    }
    setEditingMatch(null);
    setMatchModalOpen(true);
  };

  const handleOpenEditMatch = (m: MatchRecord) => {
    if (!auth.user) {
      setAuthModalOpen(true);
      return;
    }
    if (!auth.canEditMatches) {
      showToast(t.adminOnlyEdit);
      return;
    }
    setEditingMatch(m);
    setMatchModalOpen(true);
  };

  return (
    <>
      <div className="anfield-bg-backdrop" aria-hidden="true" />

      <Header
        mode={mode}
        onSelectMatchMode={() => navigateToMatch(selectedMatch?.id ?? null)}
        onSelectSeasonMode={navigateToSeason}
        user={auth.user}
        profile={auth.profile}
        canEditMatches={auth.canEditMatches}
        matchCount={club.matches.length}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={async () => {
          await auth.signOut();
          showToast(t.signedOutToast);
        }}
        onOpenAddMatch={handleOpenAddMatch}
      />

      <main className="container main-content">
        {!isSupabaseConfigured ? (
          <section className="panel config-notice-panel">
            <span className="eyebrow">{t.configEyebrow}</span>
            <h2 className="panel-title">{t.configTitle}</h2>
            <p className="config-desc">
              {t.configDescPrefix} <code>.env</code> {t.configDescMid}{' '}
              <code>.env.example</code> {t.configDescMid2} <code>VITE_SUPABASE_URL</code>{' '}
              {t.configDescAnd} <code>VITE_SUPABASE_ANON_KEY</code> {t.configDescSuffix}
            </p>
          </section>
        ) : club.loading ? (
          <section className="panel loading-panel">
            <div className="loading-spinner" />
            <span>{t.loadingText}</span>
          </section>
        ) : club.error ? (
          <section className="panel config-notice-panel">
            <span className="eyebrow">{t.errorEyebrow}</span>
            <h2 className="panel-title">{t.errorTitle}</h2>
            <p className="config-desc">
              {t.errorDetails} {club.error}
            </p>
            <button
              type="button"
              className="btn btn-primary-red"
              onClick={() => club.refreshAll()}
            >
              {t.retry}
            </button>
          </section>
        ) : (
          <>
            <MatchSelector
              matches={club.matches}
              selectedMatchId={selectedMatch?.id ?? null}
              mode={mode}
              canEditMatches={auth.canEditMatches}
              onSelectMatch={(id) => navigateToMatch(id)}
              onEditMatch={handleOpenEditMatch}
              onAddMatch={handleOpenAddMatch}
            />

            <HeroBanner
              mode={mode}
              match={selectedMatch}
              matches={club.matches}
              rows={rows}
              canEditMatches={auth.canEditMatches}
              onEditMatch={handleOpenEditMatch}
            />

            <DualStatsSection
              mode={mode}
              match={selectedMatch}
              rows={rows}
              isLoggedIn={Boolean(auth.user)}
              onRatePlayer={(row) => setRatingTarget(row)}
              onRequireAuth={() => {
                showToast(t.signInToRateToast);
                setAuthModalOpen(true);
              }}
            />
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="footer-crest-dot" />
            <span>
              <strong>YNMAM</strong> (You'll Never Miss A Match) — {t.footerDesc}
            </span>
          </div>
          <div className="footer-motto">YOU'LL NEVER WALK ALONE</div>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={auth.signIn}
        onSignUp={auth.signUp}
        onSuccessToast={showToast}
      />

      <MatchFormModal
        open={matchModalOpen}
        editingMatch={editingMatch}
        players={club.players}
        existingRealStats={club.realStats}
        userId={auth.user?.id ?? null}
        onClose={() => setMatchModalOpen(false)}
        onSaved={async (savedMatchId, msg) => {
          await club.refreshAll();
          if (savedMatchId) {
            navigateToMatch(savedMatchId);
          }
          showToast(msg);
        }}
      />

      <RatePlayerModal
        open={Boolean(ratingTarget)}
        match={selectedMatch}
        row={ratingTarget}
        userId={auth.user?.id ?? null}
        onClose={() => setRatingTarget(null)}
        onSaved={async (msg) => {
          await club.refreshAll();
          showToast(msg);
        }}
      />

      <div className={`toast ${toastMsg ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMsg || ''}
      </div>
    </>
  );
}

export default App;
