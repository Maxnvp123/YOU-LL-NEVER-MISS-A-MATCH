import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type {
  FanRatingRecord,
  MatchRecord,
  Player,
  Profile,
  RealStatRecord
} from '../types/database';

export interface ClubDataState {
  players: Player[];
  matches: MatchRecord[];
  realStats: RealStatRecord[];
  fanRatings: FanRatingRecord[];
  profilesMap: Map<string, Profile>;
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
}

export function useClubData(): ClubDataState {
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [realStats, setRealStats] = useState<RealStatRecord[]>([]);
  const [fanRatings, setFanRatings] = useState<FanRatingRecord[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setError(null);

    const [playersRes, matchesRes, realRes, fanRes, profilesRes] = await Promise.all([
      supabase.from('players').select('*').order('shirt_number', { ascending: true }),
      supabase.from('matches').select('*').order('match_date', { ascending: false }),
      supabase.from('real_stats').select('*'),
      supabase.from('fan_ratings').select('*'),
      supabase.from('profiles').select('id, display_name, is_admin, created_at')
    ]);

    const firstError =
      playersRes.error ||
      matchesRes.error ||
      realRes.error ||
      fanRes.error ||
      profilesRes.error;

    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    setPlayers((playersRes.data || []) as Player[]);
    setMatches((matchesRes.data || []) as MatchRecord[]);
    setRealStats((realRes.data || []) as RealStatRecord[]);
    setFanRatings((fanRes.data || []) as FanRatingRecord[]);
    setProfiles((profilesRes.data || []) as Profile[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const profilesMap = useMemo(() => {
    return new Map(profiles.map((p) => [p.id, p]));
  }, [profiles]);

  return {
    players,
    matches,
    realStats,
    fanRatings,
    profilesMap,
    loading,
    error,
    refreshAll
  };
}
