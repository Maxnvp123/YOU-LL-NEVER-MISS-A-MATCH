import type {
  ComparisonRow,
  FanQuote,
  FanRatingRecord,
  FormDot,
  MatchRecord,
  Player,
  Profile,
  RealStatRecord
} from '../types/database';

export function getMatchResult(m: MatchRecord): 'W' | 'D' | 'L' {
  if (m.lfc_score > m.opp_score) return 'W';
  if (m.lfc_score < m.opp_score) return 'L';
  return 'D';
}

export function getResultLabel(res: 'W' | 'D' | 'L', lang: 'en' | 'vi' = 'en'): string {
  if (lang === 'vi') {
    if (res === 'W') return 'THẮNG';
    if (res === 'D') return 'HÒA';
    return 'THUA';
  }
  if (res === 'W') return 'WIN';
  if (res === 'D') return 'DRAW';
  return 'LOSS';
}

export function formatDateVi(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function getRatingTier(rating: number | null): 'elite' | 'good' | 'avg' | 'low' | 'empty' {
  if (rating === null || Number.isNaN(rating)) return 'empty';
  if (rating >= 8.0) return 'elite';
  if (rating >= 7.0) return 'good';
  if (rating >= 5.5) return 'avg';
  return 'low';
}

export function formatDelta(delta: number | null): string {
  if (delta === null || Number.isNaN(delta)) return '—';
  const rounded = round1(delta);
  if (rounded > 0) return `+${rounded.toFixed(1)}`;
  if (rounded < 0) return rounded.toFixed(1);
  return '0.0';
}

export function getDeltaTone(delta: number | null): 'positive' | 'negative' | 'neutral' {
  if (delta === null || Number.isNaN(delta)) return 'neutral';
  const rounded = round1(delta);
  if (rounded >= 0.2) return 'positive';
  if (rounded <= -0.2) return 'negative';
  return 'neutral';
}

/**
 * Compute last-5-match form dots for every player sorted chronologically (oldest -> newest)
 */
export function buildPlayerFormMap(
  matches: MatchRecord[],
  realStats: RealStatRecord[],
  fanRatings: FanRatingRecord[]
): Map<string, FormDot[]> {
  const sortedMatches = matches
    .slice()
    .sort((a, b) => a.match_date.localeCompare(b.match_date))
    .slice(-5);

  const formMap = new Map<string, FormDot[]>();

  for (const m of sortedMatches) {
    const matchReal = realStats.filter((r) => r.match_id === m.id);
    const matchFan = fanRatings.filter((f) => f.match_id === m.id);

    for (const rs of matchReal) {
      const playerVotes = matchFan.filter((f) => f.player_id === rs.player_id);
      const fanAvg =
        playerVotes.length > 0
          ? round1(playerVotes.reduce((s, v) => s + Number(v.rating), 0) / playerVotes.length)
          : null;

      const dot: FormDot = {
        matchId: m.id,
        opponentShort: m.opponent_short,
        matchDate: m.match_date,
        result: getMatchResult(m),
        fanRating: fanAvg,
        realRating: rs.rating !== null ? Number(rs.rating) : null
      };

      const existing = formMap.get(rs.player_id) || [];
      existing.push(dot);
      formMap.set(rs.player_id, existing);
    }
  }

  return formMap;
}

/**
 * Build comparison rows for a single Match Detail view
 */
export function buildMatchComparisonRows(params: {
  matchId: string;
  players: Player[];
  matches: MatchRecord[];
  realStats: RealStatRecord[];
  fanRatings: FanRatingRecord[];
  profilesMap: Map<string, Profile>;
  currentUserId: string | null;
}): ComparisonRow[] {
  const { matchId, players, matches, realStats, fanRatings, profilesMap, currentUserId } = params;
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const formMap = buildPlayerFormMap(matches, realStats, fanRatings);

  const matchReal = realStats.filter((r) => r.match_id === matchId);
  const matchFan = fanRatings.filter((f) => f.match_id === matchId);

  const rawRows: ComparisonRow[] = [];

  for (const rs of matchReal) {
    const player = playerMap.get(rs.player_id);
    if (!player) continue;

    const votes = matchFan.filter((f) => f.player_id === player.id);
    const fanAvg =
      votes.length > 0
        ? round2(votes.reduce((sum, v) => sum + Number(v.rating), 0) / votes.length)
        : null;

    const myRating = currentUserId
      ? votes.find((v) => v.user_id === currentUserId) || null
      : null;

    const quotes: FanQuote[] = votes
      .filter((v) => Boolean(v.comment && v.comment.trim().length > 0))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map((v) => ({
        id: v.id,
        authorName: profilesMap.get(v.user_id)?.display_name || 'Kopite',
        rating: Number(v.rating),
        comment: (v.comment || '').trim(),
        userId: v.user_id
      }));

    const realRating = rs.rating !== null ? Number(rs.rating) : null;
    const delta = fanAvg !== null && realRating !== null ? round1(fanAvg - realRating) : null;

    rawRows.push({
      player,
      matchesPlayed: 1,
      minutes: rs.minutes,
      isStarter: rs.is_starter,
      fanAvg,
      fanCount: votes.length,
      myRating,
      quotes,
      isFanMotm: false,
      fanMotmCount: 0,
      realRating,
      sources: rs.source_name ? [rs.source_name] : [],
      goals: rs.goals,
      assists: rs.assists,
      delta,
      recentForm: formMap.get(player.id) || []
    });
  }

  // Mark Fan MOTM (highest fanAvg with >= 1 vote; tie-break by vote count then minutes)
  const candidates = rawRows.filter((r) => r.fanAvg !== null && r.fanCount > 0);
  if (candidates.length > 0) {
    candidates.sort(
      (a, b) =>
        (b.fanAvg || 0) - (a.fanAvg || 0) ||
        b.fanCount - a.fanCount ||
        b.minutes - a.minutes
    );
    candidates[0].isFanMotm = true;
  }

  return rawRows;
}

/**
 * Build comparison rows aggregated across the Season (all matches)
 */
export function buildSeasonComparisonRows(params: {
  players: Player[];
  matches: MatchRecord[];
  realStats: RealStatRecord[];
  fanRatings: FanRatingRecord[];
  profilesMap: Map<string, Profile>;
  currentUserId: string | null;
}): ComparisonRow[] {
  const { players, matches, realStats, fanRatings, profilesMap, currentUserId } = params;
  const formMap = buildPlayerFormMap(matches, realStats, fanRatings);

  // Precompute Fan MOTM per match
  const motmByMatch = new Map<string, string>();
  for (const m of matches) {
    const mVotes = fanRatings.filter((f) => f.match_id === m.id);
    if (mVotes.length === 0) continue;

    const byPlayer = new Map<string, { sum: number; count: number }>();
    for (const v of mVotes) {
      const cur = byPlayer.get(v.player_id) || { sum: 0, count: 0 };
      cur.sum += Number(v.rating);
      cur.count += 1;
      byPlayer.set(v.player_id, cur);
    }

    let bestPid: string | null = null;
    let bestAvg = -1;
    let bestCount = -1;
    for (const [pid, stat] of byPlayer.entries()) {
      const avg = stat.sum / stat.count;
      if (avg > bestAvg || (avg === bestAvg && stat.count > bestCount)) {
        bestAvg = avg;
        bestCount = stat.count;
        bestPid = pid;
      }
    }
    if (bestPid) motmByMatch.set(m.id, bestPid);
  }

  const rows: ComparisonRow[] = [];

  for (const player of players) {
    const pReal = realStats.filter((r) => r.player_id === player.id);
    if (pReal.length === 0) continue;

    const pFan = fanRatings.filter((f) => f.player_id === player.id);

    const matchesPlayed = pReal.length;
    const minutes = pReal.reduce((s, r) => s + r.minutes, 0);
    const goals = pReal.reduce((s, r) => s + r.goals, 0);
    const assists = pReal.reduce((s, r) => s + r.assists, 0);

    const ratedReal = pReal.filter((r) => r.rating !== null);
    const realRating =
      ratedReal.length > 0
        ? round2(ratedReal.reduce((s, r) => s + Number(r.rating), 0) / ratedReal.length)
        : null;

    const sources = Array.from(
      new Set(pReal.map((r) => r.source_name?.trim()).filter((s): s is string => Boolean(s)))
    );

    const fanAvg =
      pFan.length > 0
        ? round2(pFan.reduce((s, f) => s + Number(f.rating), 0) / pFan.length)
        : null;

    const delta = fanAvg !== null && realRating !== null ? round1(fanAvg - realRating) : null;

    let fanMotmCount = 0;
    for (const m of matches) {
      if (motmByMatch.get(m.id) === player.id) fanMotmCount += 1;
    }

    const quotes: FanQuote[] = pFan
      .filter((v) => Boolean(v.comment && v.comment.trim().length > 0))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map((v) => ({
        id: v.id,
        authorName: profilesMap.get(v.user_id)?.display_name || 'Kopite',
        rating: Number(v.rating),
        comment: (v.comment || '').trim(),
        userId: v.user_id
      }));

    const myLatestRating = currentUserId
      ? pFan
          .filter((v) => v.user_id === currentUserId)
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] || null
      : null;

    rows.push({
      player,
      matchesPlayed,
      minutes,
      fanAvg,
      fanCount: pFan.length,
      myRating: myLatestRating,
      quotes,
      isFanMotm: false,
      fanMotmCount,
      realRating,
      sources,
      goals,
      assists,
      delta,
      recentForm: formMap.get(player.id) || []
    });
  }

  // Top season Fan MVP
  const seasonCandidates = rows.filter((r) => r.fanAvg !== null && r.fanCount > 0);
  if (seasonCandidates.length > 0) {
    seasonCandidates.sort(
      (a, b) =>
        (b.fanAvg || 0) - (a.fanAvg || 0) ||
        b.fanCount - a.fanCount ||
        b.minutes - a.minutes
    );
    seasonCandidates[0].isFanMotm = true;
  }

  return rows;
}
