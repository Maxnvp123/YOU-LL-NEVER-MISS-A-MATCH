import { useCallback, useEffect, useState } from 'react';

export type AppViewMode = 'match' | 'season';

export interface RouteState {
  mode: AppViewMode;
  matchId: string | null;
}

function parseHash(): RouteState {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { mode: 'match', matchId: null };

  if (raw === 'season' || raw.startsWith('season/')) {
    return { mode: 'season', matchId: null };
  }

  if (raw.startsWith('match/')) {
    const id = decodeURIComponent(raw.slice('match/'.length)).trim();
    return { mode: 'match', matchId: id || null };
  }

  return { mode: 'match', matchId: null };
}

export function useHashRoute() {
  const [route, setRoute] = useState<RouteState>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToMatch = useCallback((matchId: string | null) => {
    const nextHash = matchId ? `#/match/${encodeURIComponent(matchId)}` : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ mode: 'match', matchId });
    }
  }, []);

  const navigateToSeason = useCallback(() => {
    const nextHash = '#/season';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ mode: 'season', matchId: null });
    }
  }, []);

  return {
    mode: route.mode,
    routeMatchId: route.matchId,
    navigateToMatch,
    navigateToSeason
  };
}
