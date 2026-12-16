export type Competition =
  | 'Premier League'
  | 'Champions League'
  | 'FA Cup'
  | 'EFL Cup';

export type PositionCode = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface Profile {
  id: string;
  display_name: string;
  email?: string | null;
  is_admin: boolean;
  created_at: string;
}

export interface Player {
  id: string;
  name: string;
  short_name: string;
  shirt_number: number;
  position: PositionCode;
  position_label: string;
  is_active: boolean;
  created_at: string;
}

export interface MatchRecord {
  id: string;
  opponent: string;
  opponent_short: string;
  competition: Competition;
  match_date: string; // YYYY-MM-DD
  is_home: boolean;
  lfc_score: number;
  opp_score: number;
  formation: string;
  summary: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RealStatRecord {
  id: string;
  match_id: string;
  player_id: string;
  is_starter: boolean;
  minutes: number;
  goals: number;
  assists: number;
  rating: number | null;
  source_name: string;
  updated_by: string | null;
  updated_at: string;
}

export interface FanRatingRecord {
  id: string;
  match_id: string;
  player_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface FanQuote {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  userId: string;
}

export interface FormDot {
  matchId: string;
  opponentShort: string;
  matchDate: string;
  result: 'W' | 'D' | 'L';
  fanRating: number | null;
  realRating: number | null;
}

export interface ComparisonRow {
  player: Player;
  // Appearances & minutes
  matchesPlayed: number;
  minutes: number;
  isStarter?: boolean;
  // Fan stats
  fanAvg: number | null;
  fanCount: number;
  myRating: FanRatingRecord | null;
  quotes: FanQuote[];
  isFanMotm: boolean;
  fanMotmCount: number;
  // Real stats
  realRating: number | null;
  sources: string[];
  goals: number;
  assists: number;
  // Delta: fanAvg - realRating
  delta: number | null;
  // Last 5 matches form
  recentForm: FormDot[];
}
