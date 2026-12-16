import { useMemo, useState } from 'react';
import { Award, MessageSquareQuote, Search, Star, Users } from 'lucide-react';
import type { AppViewMode } from '../hooks/useHashRoute';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatDateVi,
  formatDelta,
  getDeltaTone,
  getRatingTier
} from '../lib/stats';
import type { ComparisonRow, MatchRecord, PositionCode } from '../types/database';

type SortKey = 'fanAvg' | 'realRating' | 'delta' | 'goals' | 'assists' | 'minutes';
type MobileTab = 'both' | 'fan' | 'real';

interface DualStatsSectionProps {
  mode: AppViewMode;
  match: MatchRecord | null;
  rows: ComparisonRow[];
  isLoggedIn: boolean;
  onRatePlayer: (row: ComparisonRow) => void;
  onRequireAuth: () => void;
}

export function DualStatsSection({
  mode,
  match,
  rows,
  isLoggedIn,
  onRatePlayer,
  onRequireAuth
}: DualStatsSectionProps) {
  const { t } = useLanguage();
  const [positionFilter, setPositionFilter] = useState<'ALL' | PositionCode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('fanAvg');
  const [mobileTab, setMobileTab] = useState<MobileTab>('both');

  const positionFilters: Array<{ value: 'ALL' | PositionCode; label: string }> = [
    { value: 'ALL', label: t.posAll },
    { value: 'GK', label: t.posGK },
    { value: 'DEF', label: t.posDEF },
    { value: 'MID', label: t.posMID },
    { value: 'FWD', label: t.posFWD }
  ];

  const summary = useMemo(() => {
    const fanRated = rows.filter((r) => r.fanAvg !== null);
    const realRated = rows.filter((r) => r.realRating !== null);

    const avgFan =
      fanRated.length > 0
        ? fanRated.reduce((s, r) => s + (r.fanAvg || 0), 0) / fanRated.length
        : null;
    const avgReal =
      realRated.length > 0
        ? realRated.reduce((s, r) => s + (r.realRating || 0), 0) / realRated.length
        : null;

    const totalVotes = rows.reduce((s, r) => s + r.fanCount, 0);
    const fanMotm = rows.find((r) => r.isFanMotm) || null;
    const topReal =
      realRated.slice().sort((a, b) => (b.realRating || 0) - (a.realRating || 0))[0] || null;

    const allSources = Array.from(new Set(rows.flatMap((r) => r.sources)));
    const totalGoals = rows.reduce((s, r) => s + r.goals, 0);
    const totalAssists = rows.reduce((s, r) => s + r.assists, 0);
    const totalMinutes = rows.reduce((s, r) => s + r.minutes, 0);

    const highlightedQuotes = rows
      .flatMap((r) =>
        r.quotes.map((q) => ({
          ...q,
          playerName: r.player.short_name,
          playerNumber: r.player.shirt_number
        }))
      )
      .slice(0, 3);

    return {
      avgFan,
      avgReal,
      totalVotes,
      fanMotm,
      topReal,
      allSources,
      totalGoals,
      totalAssists,
      totalMinutes,
      highlightedQuotes
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (positionFilter !== 'ALL' && r.player.position !== positionFilter) return false;
      if (q) {
        const matchName = r.player.name.toLowerCase().includes(q);
        const matchShort = r.player.short_name.toLowerCase().includes(q);
        const matchNum = String(r.player.shirt_number).includes(q);
        if (!matchName && !matchShort && !matchNum) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'fanAvg') {
        const av = a.fanAvg ?? -1;
        const bv = b.fanAvg ?? -1;
        return bv - av || (b.realRating ?? -1) - (a.realRating ?? -1) || b.minutes - a.minutes;
      }
      if (sortBy === 'realRating') {
        return (b.realRating ?? -1) - (a.realRating ?? -1) || b.minutes - a.minutes;
      }
      if (sortBy === 'delta') {
        return (b.delta ?? -99) - (a.delta ?? -99);
      }
      if (sortBy === 'goals') {
        return b.goals - a.goals || b.assists - a.assists;
      }
      if (sortBy === 'assists') {
        return b.assists - a.assists || b.goals - a.goals;
      }
      return b.minutes - a.minutes;
    });

    return list;
  }, [rows, positionFilter, searchQuery, sortBy]);

  if (mode === 'match' && !match) {
    return null;
  }

  return (
    <section className="panel dual-stats-panel" aria-label="Fan Stats vs Real Stats">
      <div className="explorer-top">
        <div>
          <span className="eyebrow">{t.dualEyebrow}</span>
          <h3 className="panel-title">
            {mode === 'match' && match
              ? t.dualTitleMatch(match.is_home, match.opponent)
              : t.dualTitleSeason}
          </h3>
        </div>

        <div className="explorer-controls">
          <div className="search-box">
            <Search className="icon-sm" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
            />
          </div>

          <div className="sort-control">
            <label htmlFor="sortSelect">{t.sortLabel}</label>
            <select
              id="sortSelect"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
            >
              <option value="fanAvg">{t.sortFanAvg}</option>
              <option value="realRating">{t.sortRealRating}</option>
              <option value="delta">{t.sortDelta}</option>
              <option value="goals">{t.sortGoals}</option>
              <option value="assists">{t.sortAssists}</option>
              <option value="minutes">{t.sortMinutes}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Top 2-Column Summary Overview */}
      <div className="dual-overview-grid">
        <div className="overview-col fan-col">
          <div className="overview-col-head">
            <div className="col-badge col-badge-fan">
              <Users className="icon-xs" />
              <span>{t.fanColTitle}</span>
            </div>
            <span className="col-meta-pill">{t.fanColVotes(summary.totalVotes)}</span>
          </div>

          <div className="overview-metrics-3">
            <div className="ov-metric">
              <div className="ov-val">
                {summary.avgFan !== null ? summary.avgFan.toFixed(2) : '—'}
              </div>
              <div className="ov-lbl">{t.fanColAvgLabel}</div>
            </div>
            <div className="ov-metric">
              <div className="ov-val">
                {summary.fanMotm
                  ? `#${summary.fanMotm.player.shirt_number} ${summary.fanMotm.player.short_name}`
                  : '—'}
              </div>
              <div className="ov-lbl">{t.fanColTopLabel}</div>
            </div>
            <div className="ov-metric">
              <div className="ov-val">
                {summary.fanMotm?.fanAvg ? summary.fanMotm.fanAvg.toFixed(1) : '—'}
              </div>
              <div className="ov-lbl">{t.fanColMotmScore}</div>
            </div>
          </div>

          <div className="quotes-strip">
            <div className="quotes-title">
              <MessageSquareQuote className="icon-xs" />
              <span>{t.quotesTitle}</span>
            </div>
            {summary.highlightedQuotes.length === 0 ? (
              <p className="quotes-empty">{t.quotesEmpty}</p>
            ) : (
              <div className="quotes-list">
                {summary.highlightedQuotes.map((q) => (
                  <div key={q.id} className="quote-item">
                    <span className="quote-player">
                      #{q.playerNumber} {q.playerName} ({q.rating.toFixed(1)})
                    </span>
                    <span className="quote-text">“{q.comment}”</span>
                    <span className="quote-author">— {q.authorName}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overview-col real-col">
          <div className="overview-col-head">
            <div className="col-badge col-badge-real">
              <Award className="icon-xs" />
              <span>{t.realColTitle}</span>
            </div>
            <div className="source-tags">
              {summary.allSources.length > 0 ? (
                summary.allSources.map((src) => (
                  <span key={src} className="source-pill">
                    {src}
                  </span>
                ))
              ) : (
                <span className="source-pill">{t.noSource}</span>
              )}
            </div>
          </div>

          <div className="overview-metrics-3">
            <div className="ov-metric">
              <div className="ov-val">
                {summary.avgReal !== null ? summary.avgReal.toFixed(2) : '—'}
              </div>
              <div className="ov-lbl">{t.realColAvgLabel}</div>
            </div>
            <div className="ov-metric">
              <div className="ov-val">
                {summary.totalGoals}G / {summary.totalAssists}A
              </div>
              <div className="ov-lbl">{t.realColGALabel}</div>
            </div>
            <div className="ov-metric">
              <div className="ov-val">{summary.totalMinutes}'</div>
              <div className="ov-lbl">{t.realColMinsLabel}</div>
            </div>
          </div>

          <div className="real-highlight-box">
            <div className="real-hl-label">{t.realTopLabel}</div>
            {summary.topReal ? (
              <div className="real-hl-row">
                <strong>
                  #{summary.topReal.player.shirt_number} {summary.topReal.player.name}
                </strong>
                <span className={`rating-pill ${getRatingTier(summary.topReal.realRating)}`}>
                  {summary.topReal.realRating?.toFixed(mode === 'season' ? 2 : 1)}
                </span>
              </div>
            ) : (
              <div className="real-hl-empty">{t.realTopEmpty}</div>
            )}
          </div>
        </div>
      </div>

      {/* Filter Bar + Mobile Column Tabs */}
      <div className="filter-bar">
        <div className="position-tabs">
          {positionFilters.map((pos) => (
            <button
              key={pos.value}
              type="button"
              className={`pos-tab ${positionFilter === pos.value ? 'active' : ''}`}
              onClick={() => setPositionFilter(pos.value)}
            >
              {pos.label}
            </button>
          ))}
        </div>

        <div className="mobile-col-tabs" role="tablist" aria-label="Mobile column view">
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'both' ? 'active' : ''}`}
            onClick={() => setMobileTab('both')}
          >
            {t.mobileTabBoth}
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'fan' ? 'active' : ''}`}
            onClick={() => setMobileTab('fan')}
          >
            {t.mobileTabFan}
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'real' ? 'active' : ''}`}
            onClick={() => setMobileTab('real')}
          >
            {t.mobileTabReal}
          </button>
        </div>
      </div>

      <div className="dual-rows-header">
        <div className="drh-fan">{t.colHeaderFan}</div>
        <div className="drh-delta">{t.colHeaderDelta}</div>
        <div className="drh-real">{t.colHeaderReal}</div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="empty-rows-msg">{t.noMatchingPlayers}</div>
      ) : (
        <div className={`dual-player-list mobile-tab-${mobileTab}`}>
          {filteredRows.map((row) => {
            const fanDisplay =
              row.fanAvg !== null ? row.fanAvg.toFixed(mode === 'season' ? 2 : 1) : '—';
            const realDisplay =
              row.realRating !== null ? row.realRating.toFixed(mode === 'season' ? 2 : 1) : '—';
            const deltaText = formatDelta(row.delta);
            const deltaTone = getDeltaTone(row.delta);
            const topQuote = row.quotes[0] || null;

            const deltaTooltip =
              row.delta !== null
                ? row.delta > 0
                  ? t.deltaHigher(row.delta.toFixed(1))
                  : row.delta < 0
                    ? t.deltaLower(row.delta.toFixed(1))
                    : t.deltaEqual
                : t.deltaNeedBoth;

            return (
              <article key={row.player.id} className="dual-player-row">
                <div className="dpr-player-head">
                  <div className="player-cell">
                    <span className="jersey-mini">{row.player.shirt_number}</span>
                    <div>
                      <div className="player-name-main">
                        <span>{row.player.name}</span>
                        {row.isFanMotm && (
                          <span className="motm-tag">
                            {mode === 'match' ? 'FAN MOTM' : 'FAN MVP'}
                          </span>
                        )}
                        {mode === 'match' && row.isStarter !== undefined && (
                          <span className={`lineup-tag ${row.isStarter ? 'starter' : 'sub'}`}>
                            {row.isStarter ? t.starter : t.sub}
                          </span>
                        )}
                      </div>
                      <div className="player-pos-sub">
                        {row.player.position} • {row.player.position_label}
                      </div>
                    </div>
                  </div>

                  <div className="dpr-mobile-delta">
                    <span className={`delta-badge ${deltaTone}`} title={deltaTooltip}>
                      Δ {deltaText}
                    </span>
                  </div>
                </div>

                <div className="dpr-columns">
                  {/* LEFT COLUMN: FAN STATS */}
                  <div className="dpr-col dpr-col-fan">
                    <div className="dpr-col-mobile-label">FAN STATS</div>
                    <div className="fan-score-row">
                      <div className="fan-rating-group">
                        <span className={`rating-pill ${getRatingTier(row.fanAvg)}`}>
                          {fanDisplay}
                        </span>
                        <span className="vote-count-text">
                          {row.fanCount > 0 ? t.fanColVotes(row.fanCount) : t.noVotesShort}
                        </span>
                      </div>

                      {mode === 'match' && (
                        <button
                          type="button"
                          className={`btn-rate-quick ${row.myRating ? 'rated' : ''}`}
                          onClick={() => (isLoggedIn ? onRatePlayer(row) : onRequireAuth())}
                        >
                          <Star className="icon-xs" />
                          <span>
                            {row.myRating
                              ? t.yourRating(Number(row.myRating.rating).toFixed(1))
                              : t.rateQuickBtn}
                          </span>
                        </button>
                      )}
                    </div>

                    {topQuote ? (
                      <div className="dpr-quote">
                        “{topQuote.comment}” <span>— {topQuote.authorName}</span>
                      </div>
                    ) : (
                      <div className="dpr-quote empty">
                        {mode === 'match'
                          ? t.noPlayerCommentMatch
                          : row.fanMotmCount > 0
                            ? t.wonMotmTimes(row.fanMotmCount)
                            : t.noHighlightedNotes}
                      </div>
                    )}
                  </div>

                  {/* CENTER: DELTA BADGE */}
                  <div className="dpr-delta-col">
                    <span className={`delta-badge ${deltaTone}`} title={deltaTooltip}>
                      {deltaText}
                    </span>
                    <span className="delta-caption">Fan - Real</span>
                  </div>

                  {/* RIGHT COLUMN: REAL STATS */}
                  <div className="dpr-col dpr-col-real">
                    <div className="dpr-col-mobile-label">REAL STATS</div>
                    <div className="real-top-row">
                      <div className="real-rating-group">
                        <span className={`rating-pill ${getRatingTier(row.realRating)}`}>
                          {realDisplay}
                        </span>
                        <div className="source-tags">
                          {row.sources.length > 0 ? (
                            row.sources.map((src) => (
                              <span key={src} className="source-pill">
                                {src}
                              </span>
                            ))
                          ) : (
                            <span className="source-pill">N/A</span>
                          )}
                        </div>
                      </div>

                      <div className="core-stats-chips">
                        <div className="core-chip" title="Goals">
                          <span className="cc-val">{row.goals}</span>
                          <span className="cc-lbl">G</span>
                        </div>
                        <div className="core-chip" title="Assists">
                          <span className="cc-val">{row.assists}</span>
                          <span className="cc-lbl">A</span>
                        </div>
                        <div className="core-chip" title={mode === 'season' ? t.appsMinsLabel : t.minsLabel}>
                          <span className="cc-val">
                            {mode === 'season'
                              ? t.appsMinsUnit(row.matchesPlayed, row.minutes)
                              : `${row.minutes}'`}
                          </span>
                          <span className="cc-lbl">
                            {mode === 'season' ? t.appsMinsLabel : t.minsLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="form-dots-row">
                      <span className="form-dots-label">{t.recent5Form}</span>
                      <div className="form-dots-list">
                        {row.recentForm.length === 0 ? (
                          <span className="form-empty">—</span>
                        ) : (
                          row.recentForm.map((dot) => {
                            const score = dot.fanRating ?? dot.realRating;
                            const tier = getRatingTier(score);
                            return (
                              <span
                                key={dot.matchId}
                                className={`mini-form-dot tier-${tier}`}
                                title={`${dot.opponentShort} (${formatDateVi(dot.matchDate)}): ${
                                  dot.fanRating !== null
                                    ? `${t.fanLabelShort} ${dot.fanRating.toFixed(1)}`
                                    : `${t.fanLabelShort} —`
                                } | ${
                                  dot.realRating !== null
                                    ? `${t.realLabelShort} ${dot.realRating.toFixed(1)}`
                                    : `${t.realLabelShort} —`
                                }`}
                              >
                                {score !== null ? score.toFixed(1) : dot.result}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
