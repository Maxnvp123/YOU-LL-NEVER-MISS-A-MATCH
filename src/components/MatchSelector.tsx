import { CalendarPlus, Pencil } from 'lucide-react';
import type { AppViewMode } from '../hooks/useHashRoute';
import { useLanguage } from '../i18n/LanguageContext';
import { formatDateVi, getMatchResult, getResultLabel } from '../lib/stats';
import type { MatchRecord } from '../types/database';

interface MatchSelectorProps {
  matches: MatchRecord[];
  selectedMatchId: string | null;
  mode: AppViewMode;
  canEditMatches: boolean;
  onSelectMatch: (matchId: string) => void;
  onEditMatch: (match: MatchRecord) => void;
  onAddMatch: () => void;
}

export function MatchSelector({
  matches,
  selectedMatchId,
  mode,
  canEditMatches,
  onSelectMatch,
  onEditMatch,
  onAddMatch
}: MatchSelectorProps) {
  const { lang, t } = useLanguage();
  const recentFive = matches.slice(0, 5).reverse();

  return (
    <section className="match-selector-section" aria-label={t.selectorEyebrow}>
      <div className="section-heading-row stadium-heading-row">
        <div>
          <span className="eyebrow eyebrow-light">{t.selectorEyebrow}</span>
          <h2 className="section-title section-title-light">{t.selectorTitle}</h2>
        </div>

        {recentFive.length > 0 && (
          <div className="form-guide" title={t.recentFormTooltip}>
            <span>{t.recentFormLabel}</span>
            {recentFive.map((m) => {
              const res = getMatchResult(m);
              return (
                <span
                  key={m.id}
                  className={`form-pill ${res}`}
                  title={`${m.is_home ? 'vs' : '@'} ${m.opponent} (${m.lfc_score}-${m.opp_score})`}
                >
                  {res}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="empty-matches-card">
          <div className="empty-matches-text">
            <strong>{t.emptyMatchesTitle}</strong>
            <p>{t.emptyMatchesBody}</p>
          </div>
          <button type="button" className="btn btn-primary-red" onClick={onAddMatch}>
            <CalendarPlus className="icon-sm" />
            <span>{t.addFirstMatch}</span>
          </button>
        </div>
      ) : (
        <div className="match-cards-grid">
          {matches.map((m) => {
            const res = getMatchResult(m);
            const isActive = mode === 'match' && m.id === selectedMatchId;
            const scoreText = m.is_home
              ? `${m.lfc_score} - ${m.opp_score}`
              : `${m.opp_score} - ${m.lfc_score}`;
            const label = m.is_home ? `LFC vs ${m.opponent_short}` : `${m.opponent_short} vs LFC`;

            return (
              <div
                key={m.id}
                className={`match-card ${isActive ? 'active' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => onSelectMatch(m.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMatch(m.id);
                  }
                }}
              >
                <div className="mc-top">
                  <span className="mc-comp">{m.competition}</span>
                  <div className="mc-top-right">
                    <span className={`mc-result ${res}`}>{getResultLabel(res, lang)}</span>
                    {canEditMatches && (
                      <button
                        type="button"
                        className="mc-edit-btn"
                        title={t.editMatchTooltip}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditMatch(m);
                        }}
                      >
                        <Pencil className="icon-xs" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mc-score-row">
                  <span className="mc-opponent" title={m.opponent}>
                    {label}
                  </span>
                  <span className="mc-score">{scoreText}</span>
                </div>
                <div className="mc-meta">
                  <span>{formatDateVi(m.match_date)}</span>
                  <span>{m.is_home ? t.anfield : t.away}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
