import { Award, Pencil } from 'lucide-react';
import type { AppViewMode } from '../hooks/useHashRoute';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatDateVi,
  formatDelta,
  getDeltaTone,
  getMatchResult,
  round2
} from '../lib/stats';
import type { ComparisonRow, MatchRecord } from '../types/database';

interface HeroBannerProps {
  mode: AppViewMode;
  match: MatchRecord | null;
  matches: MatchRecord[];
  rows: ComparisonRow[];
  canEditMatches: boolean;
  onEditMatch: (match: MatchRecord) => void;
}

export function HeroBanner({
  mode,
  match,
  matches,
  rows,
  canEditMatches,
  onEditMatch
}: HeroBannerProps) {
  const { lang, t } = useLanguage();

  if (mode === 'match' && !match) {
    return (
      <section className="hero-banner">
        <div className="hero-content">
          <div className="hero-top-row">
            <div className="hero-tag">{t.heroEmptyTag}</div>
          </div>
          <h2 className="hero-empty-title">{t.heroEmptyTitle}</h2>
          <p className="hero-summary">{t.heroEmptySummary}</p>
        </div>
      </section>
    );
  }

  const fanRatedRows = rows.filter((r) => r.fanAvg !== null);
  const realRatedRows = rows.filter((r) => r.realRating !== null);

  const squadFanAvg =
    fanRatedRows.length > 0
      ? round2(fanRatedRows.reduce((s, r) => s + (r.fanAvg || 0), 0) / fanRatedRows.length)
      : null;

  const squadRealAvg =
    realRatedRows.length > 0
      ? round2(realRatedRows.reduce((s, r) => s + (r.realRating || 0), 0) / realRatedRows.length)
      : null;

  const overallDelta =
    squadFanAvg !== null && squadRealAvg !== null ? squadFanAvg - squadRealAvg : null;

  const totalVotes = rows.reduce((s, r) => s + r.fanCount, 0);
  const fanMotm = rows.find((r) => r.isFanMotm) || null;
  const totalGoals = rows.reduce((s, r) => s + r.goals, 0);
  const totalAssists = rows.reduce((s, r) => s + r.assists, 0);

  if (mode === 'match' && match) {
    const homeTeam = match.is_home ? 'LIVERPOOL' : match.opponent.toUpperCase();
    const awayTeam = match.is_home ? match.opponent.toUpperCase() : 'LIVERPOOL';
    const homeShort = match.is_home ? 'LFC' : match.opponent_short;
    const awayShort = match.is_home ? match.opponent_short : 'LFC';
    const homeScore = match.is_home ? match.lfc_score : match.opp_score;
    const awayScore = match.is_home ? match.opp_score : match.lfc_score;

    return (
      <section className="hero-banner">
        <svg className="shankly-watermark" viewBox="0 0 420 220" aria-hidden="true">
          <path
            d="M20 215 L20 115 C20 55 110 25 210 25 C310 25 400 55 400 115 L400 215"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M55 215 L55 122 C55 75 125 50 210 50 C295 50 365 75 365 122 L365 215"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M210 10 L210 215 M120 45 L120 215 M300 45 L300 215 M85 75 L85 215 M335 75 L335 215"
            stroke="currentColor"
            strokeWidth="1.2"
            opacity="0.7"
          />
          <text
            x="210"
            y="42"
            textAnchor="middle"
            fill="currentColor"
            fontFamily="Barlow Condensed, sans-serif"
            fontSize="14"
            fontWeight="700"
            letterSpacing="3"
          >
            YOU'LL NEVER WALK ALONE
          </text>
        </svg>

        <div className="hero-content">
          <div className="hero-top-row">
            <div className="hero-tag">
              <span>●</span>
              <span>
                {match.competition} • {formatDateVi(match.match_date)}
              </span>
            </div>
            <div className="hero-top-right">
              <div className="hero-tag">
                <span>
                  {match.is_home ? t.heroHomeLabel : t.heroAwayLabel} • {t.heroFormation}{' '}
                  {match.formation}
                </span>
              </div>
              {canEditMatches && (
                <button
                  type="button"
                  className="hero-edit-btn"
                  onClick={() => onEditMatch(match)}
                >
                  <Pencil className="icon-xs" />
                  <span>{t.editMatchBtn}</span>
                </button>
              )}
            </div>
          </div>

          <div className="hero-scoreboard">
            <div className="team-side">
              <div className={`team-badge-circle ${match.is_home ? '' : 'opp'}`}>
                {homeShort}
              </div>
              <div>
                <div className="team-name">{homeTeam}</div>
                <div className="team-sub">{t.homeSide}</div>
              </div>
            </div>

            <div className="score-center">
              <div className="score-digits">
                {homeScore} - {awayScore}
              </div>
              <div className="score-status">{t.fullTime}</div>
            </div>

            <div className="team-side away">
              <div>
                <div className="team-name">{awayTeam}</div>
                <div className="team-sub">{t.awaySide}</div>
              </div>
              <div className={`team-badge-circle ${!match.is_home ? '' : 'opp'}`}>
                {awayShort}
              </div>
            </div>
          </div>

          {match.summary && <p className="hero-summary">{match.summary}</p>}

          <div className="hero-kpis">
            <div className="hero-kpi-card">
              <div className="kpi-label">
                <Award className="icon-xs inline-icon" /> {t.fanMotm}
              </div>
              <div className="kpi-value">
                {fanMotm ? fanMotm.player.short_name : t.noneYet}
              </div>
              <div className="kpi-sub">
                {fanMotm && fanMotm.fanAvg !== null
                  ? `${fanMotm.fanAvg.toFixed(1)} / 10 (${fanMotm.fanCount} ${t.votesSuffix})`
                  : t.beFirstToRate}
              </div>
            </div>

            <div className="hero-kpi-card">
              <div className="kpi-label">{t.squadFanAvg}</div>
              <div className="kpi-value">
                {squadFanAvg !== null ? squadFanAvg.toFixed(2) : '—'}
              </div>
              <div className="kpi-sub">
                {totalVotes} {t.votesThisMatch}
              </div>
            </div>

            <div className="hero-kpi-card">
              <div className="kpi-label">{t.squadRealAvg}</div>
              <div className="kpi-value kpi-value-row">
                <span>{squadRealAvg !== null ? squadRealAvg.toFixed(2) : '—'}</span>
                {overallDelta !== null && (
                  <span className={`delta-badge ${getDeltaTone(overallDelta)}`}>
                    {formatDelta(overallDelta)}
                  </span>
                )}
              </div>
              <div className="kpi-sub">{t.deltaCaptionLong}</div>
            </div>

            <div className="hero-kpi-card">
              <div className="kpi-label">{t.attackingContrib}</div>
              <div className="kpi-value">
                {totalGoals}G • {totalAssists}A
              </div>
              <div className="kpi-sub">
                {rows.length} {t.playersFeatured}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const wins = matches.filter((m) => getMatchResult(m) === 'W').length;
  const draws = matches.filter((m) => getMatchResult(m) === 'D').length;
  const losses = matches.filter((m) => getMatchResult(m) === 'L').length;
  const gf = matches.reduce((s, m) => s + m.lfc_score, 0);
  const ga = matches.reduce((s, m) => s + m.opp_score, 0);

  const wdlLetters = lang === 'vi' ? { w: 'T', d: 'H', l: 'B' } : { w: 'W', d: 'D', l: 'L' };

  return (
    <section className="hero-banner">
      <svg className="shankly-watermark" viewBox="0 0 420 220" aria-hidden="true">
        <path
          d="M20 215 L20 115 C20 55 110 25 210 25 C310 25 400 55 400 115 L400 215"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <text
          x="210"
          y="42"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="Barlow Condensed, sans-serif"
          fontSize="14"
          fontWeight="700"
          letterSpacing="3"
        >
          YOU'LL NEVER WALK ALONE
        </text>
      </svg>

      <div className="hero-content">
        <div className="hero-top-row">
          <div className="hero-tag">{t.seasonOverviewTag(matches.length)}</div>
          <div className="hero-tag">{t.seasonSourceTag}</div>
        </div>

        <div className="hero-scoreboard">
          <div className="team-side">
            <div className="team-badge-circle">LFC</div>
            <div>
              <div className="team-name">LIVERPOOL FC</div>
              <div className="team-sub">{t.seasonSubtitle}</div>
            </div>
          </div>

          <div className="score-center">
            <div className="score-digits">
              {wins}
              {wdlLetters.w} - {draws}
              {wdlLetters.d} - {losses}
              {wdlLetters.l}
            </div>
            <div className="score-status">
              {t.goalDiff} {gf} - {ga}
            </div>
          </div>

          <div className="team-side away">
            <div>
              <div className="team-name">FAN vs REAL</div>
              <div className="team-sub">
                {totalVotes} {t.totalVotes}
              </div>
            </div>
            <div className="team-badge-circle opp">YNWA</div>
          </div>
        </div>

        <p className="hero-summary">{t.seasonSummaryText(matches.length)}</p>

        <div className="hero-kpis">
          <div className="hero-kpi-card">
            <div className="kpi-label">{t.topFanPlayer}</div>
            <div className="kpi-value">
              {fanMotm ? fanMotm.player.short_name : t.noneYet}
            </div>
            <div className="kpi-sub">
              {fanMotm && fanMotm.fanAvg !== null
                ? `${t.avgShort} ${fanMotm.fanAvg.toFixed(2)} (${fanMotm.fanCount} ${t.votesSuffix})`
                : t.noVotesYet}
            </div>
          </div>

          <div className="hero-kpi-card">
            <div className="kpi-label">{t.seasonFanAvg}</div>
            <div className="kpi-value">
              {squadFanAvg !== null ? squadFanAvg.toFixed(2) : '—'}
            </div>
            <div className="kpi-sub">
              {totalVotes} {t.totalRatingsLabel}
            </div>
          </div>

          <div className="hero-kpi-card">
            <div className="kpi-label">{t.seasonRealAvg}</div>
            <div className="kpi-value kpi-value-row">
              <span>{squadRealAvg !== null ? squadRealAvg.toFixed(2) : '—'}</span>
              {overallDelta !== null && (
                <span className={`delta-badge ${getDeltaTone(overallDelta)}`}>
                  {formatDelta(overallDelta)}
                </span>
              )}
            </div>
            <div className="kpi-sub">{t.deltaFormula}</div>
          </div>

          <div className="hero-kpi-card">
            <div className="kpi-label">{t.totalGoalsAssists}</div>
            <div className="kpi-value">
              {totalGoals}G • {totalAssists}A
            </div>
            <div className="kpi-sub">
              {rows.length} {t.playersAppeared}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
