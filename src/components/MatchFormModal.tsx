import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { supabase } from '../lib/supabase';
import type {
  Competition,
  MatchRecord,
  Player,
  PositionCode,
  RealStatRecord
} from '../types/database';

interface LineupStatDraft {
  playerId: string;
  selected: boolean;
  isStarter: boolean;
  minutes: number;
  goals: number;
  assists: number;
  rating: string;
  sourceName: string;
}

interface MatchFormModalProps {
  open: boolean;
  editingMatch: MatchRecord | null;
  players: Player[];
  existingRealStats: RealStatRecord[];
  userId: string | null;
  onClose: () => void;
  onSaved: (matchId: string | null, msg: string) => Promise<void>;
}

const COMPETITIONS: Competition[] = [
  'Premier League',
  'Champions League',
  'FA Cup',
  'EFL Cup'
];

const SOURCE_PRESETS = ['Sofascore', 'FotMob', 'WhoScored'];

function buildShortCode(name: string): string {
  const clean = name.trim().replace(/[^a-zA-Z0-9\s]/g, '');
  if (!clean) return 'OPP';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1].slice(0, 2)).toUpperCase();
  }
  return clean.slice(0, 3).toUpperCase();
}

export function MatchFormModal({
  open,
  editingMatch,
  players,
  existingRealStats,
  userId,
  onClose,
  onSaved
}: MatchFormModalProps) {
  const { t } = useLanguage();
  const [opponent, setOpponent] = useState('');
  const [opponentShort, setOpponentShort] = useState('');
  const [competition, setCompetition] = useState<Competition>('Premier League');
  const [matchDate, setMatchDate] = useState('');
  const [isHome, setIsHome] = useState(true);
  const [lfcScore, setLfcScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [formation, setFormation] = useState('4-2-3-1');
  const [summary, setSummary] = useState('');
  const [globalSource, setGlobalSource] = useState('Sofascore');

  const [drafts, setDrafts] = useState<Record<string, LineupStatDraft>>({});
  const [showNewPlayer, setShowNewPlayer] = useState(false);
  const [newNum, setNewNum] = useState('');
  const [newName, setNewName] = useState('');
  const [newShort, setNewShort] = useState('');
  const [newPos, setNewPos] = useState<PositionCode>('MID');
  const [newPosLabel, setNewPosLabel] = useState('Midfielder');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setShowNewPlayer(false);

    if (editingMatch) {
      setOpponent(editingMatch.opponent);
      setOpponentShort(editingMatch.opponent_short);
      setCompetition(editingMatch.competition);
      setMatchDate(editingMatch.match_date);
      setIsHome(editingMatch.is_home);
      setLfcScore(editingMatch.lfc_score);
      setOppScore(editingMatch.opp_score);
      setFormation(editingMatch.formation);
      setSummary(editingMatch.summary || '');

      const matchStats = existingRealStats.filter((r) => r.match_id === editingMatch.id);
      const statsMap = new Map(matchStats.map((r) => [r.player_id, r]));
      const firstSource = matchStats.find((r) => r.source_name)?.source_name || 'Sofascore';
      setGlobalSource(firstSource);

      const nextDrafts: Record<string, LineupStatDraft> = {};
      for (const p of players) {
        const rs = statsMap.get(p.id);
        nextDrafts[p.id] = {
          playerId: p.id,
          selected: Boolean(rs),
          isStarter: rs ? rs.is_starter : true,
          minutes: rs ? rs.minutes : 90,
          goals: rs ? rs.goals : 0,
          assists: rs ? rs.assists : 0,
          rating: rs && rs.rating !== null ? String(rs.rating) : '',
          sourceName: rs?.source_name || firstSource
        };
      }
      setDrafts(nextDrafts);
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setOpponent('');
      setOpponentShort('');
      setCompetition('Premier League');
      setMatchDate(today);
      setIsHome(true);
      setLfcScore(0);
      setOppScore(0);
      setFormation('4-2-3-1');
      setSummary('');
      setGlobalSource('Sofascore');

      const nextDrafts: Record<string, LineupStatDraft> = {};
      for (const p of players) {
        nextDrafts[p.id] = {
          playerId: p.id,
          selected: false,
          isStarter: true,
          minutes: 90,
          goals: 0,
          assists: 0,
          rating: '',
          sourceName: 'Sofascore'
        };
      }
      setDrafts(nextDrafts);
    }
  }, [open, editingMatch, players, existingRealStats]);

  if (!open) return null;

  const selectedCount = Object.values(drafts).filter((d) => d.selected).length;

  const updateDraft = (playerId: string, patch: Partial<LineupStatDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] || {
          playerId,
          selected: false,
          isStarter: true,
          minutes: 90,
          goals: 0,
          assists: 0,
          rating: '',
          sourceName: globalSource
        }),
        ...patch
      }
    }));
  };

  const applySourceToAll = (src: string) => {
    setGlobalSource(src);
    setDrafts((prev) => {
      const next: Record<string, LineupStatDraft> = {};
      for (const [pid, d] of Object.entries(prev)) {
        next[pid] = { ...d, sourceName: src };
      }
      return next;
    });
  };

  const handleAddNewPlayer = async () => {
    if (!supabase) return;
    const shirt = parseInt(newNum, 10);
    if (!shirt || shirt < 1 || shirt > 99 || !newName.trim()) {
      setErrorMsg(t.mfErrNewPlayer);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const fullName = newName.trim();
      const shortName = newShort.trim() || fullName.split(/\s+/).slice(-1)[0];
      const { data, error } = await supabase
        .from('players')
        .insert({
          shirt_number: shirt,
          name: fullName,
          short_name: shortName,
          position: newPos,
          position_label: newPosLabel.trim() || newPos
        })
        .select('*')
        .single();

      if (error || !data) {
        setErrorMsg(error?.message || t.mfErrNewPlayerFail);
        return;
      }

      const created = data as Player;
      setDrafts((prev) => ({
        ...prev,
        [created.id]: {
          playerId: created.id,
          selected: true,
          isStarter: true,
          minutes: 90,
          goals: 0,
          assists: 0,
          rating: '',
          sourceName: globalSource
        }
      }));
      setNewNum('');
      setNewName('');
      setNewShort('');
      setShowNewPlayer(false);
      await onSaved(
        editingMatch?.id ?? null,
        t.mfAddedPlayerToast(created.shirt_number, created.name)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !userId) return;
    setErrorMsg(null);

    const oppClean = opponent.trim();
    if (!oppClean) {
      setErrorMsg(t.mfErrOpponent);
      return;
    }

    const activeDrafts = Object.values(drafts).filter((d) => d.selected);
    if (activeDrafts.length === 0) {
      setErrorMsg(t.mfErrLineup);
      return;
    }

    for (const d of activeDrafts) {
      if (d.rating.trim() !== '') {
        const val = parseFloat(d.rating);
        if (Number.isNaN(val) || val < 1 || val > 10) {
          setErrorMsg(t.mfErrRatingRange);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const shortCode = (opponentShort.trim() || buildShortCode(oppClean))
        .toUpperCase()
        .slice(0, 5);

      let matchId = editingMatch?.id || '';

      if (editingMatch) {
        const { error: updateErr } = await supabase
          .from('matches')
          .update({
            opponent: oppClean,
            opponent_short: shortCode,
            competition,
            match_date: matchDate,
            is_home: isHome,
            lfc_score: Math.max(0, lfcScore),
            opp_score: Math.max(0, oppScore),
            formation: formation.trim() || '4-2-3-1',
            summary: summary.trim() || null
          })
          .eq('id', editingMatch.id);

        if (updateErr) {
          setErrorMsg(updateErr.message);
          return;
        }
      } else {
        const { data: insertedMatch, error: insertErr } = await supabase
          .from('matches')
          .insert({
            opponent: oppClean,
            opponent_short: shortCode,
            competition,
            match_date: matchDate,
            is_home: isHome,
            lfc_score: Math.max(0, lfcScore),
            opp_score: Math.max(0, oppScore),
            formation: formation.trim() || '4-2-3-1',
            summary: summary.trim() || null,
            created_by: userId
          })
          .select('id')
          .single();

        if (insertErr || !insertedMatch) {
          setErrorMsg(insertErr?.message || t.mfErrCreateMatch);
          return;
        }
        matchId = insertedMatch.id;
      }

      const selectedIds = new Set(activeDrafts.map((d) => d.playerId));
      if (editingMatch) {
        const toDelete = existingRealStats
          .filter((r) => r.match_id === matchId && !selectedIds.has(r.player_id))
          .map((r) => r.id);

        if (toDelete.length > 0) {
          await supabase.from('real_stats').delete().in('id', toDelete);
        }
      }

      const payload = activeDrafts.map((d) => ({
        match_id: matchId,
        player_id: d.playerId,
        is_starter: d.isStarter,
        minutes: Math.min(130, Math.max(0, d.minutes)),
        goals: Math.max(0, d.goals),
        assists: Math.max(0, d.assists),
        rating:
          d.rating.trim() !== ''
            ? Math.round(parseFloat(d.rating) * 10) / 10
            : null,
        source_name: d.sourceName.trim() || globalSource || 'Sofascore',
        updated_by: userId
      }));

      const { error: statsErr } = await supabase
        .from('real_stats')
        .upsert(payload, { onConflict: 'match_id,player_id' });

      if (statsErr) {
        setErrorMsg(statsErr.message);
        return;
      }

      await onSaved(
        matchId,
        editingMatch ? t.mfUpdatedToast(oppClean) : t.mfCreatedToast(oppClean)
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMatch = async () => {
    if (!supabase || !editingMatch) return;
    if (!window.confirm(t.mfConfirmDelete(editingMatch.opponent))) {
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from('matches').delete().eq('id', editingMatch.id);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await onSaved(null, t.mfDeletedToast(editingMatch.opponent));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="matchModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-xl">
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {editingMatch ? t.mfEyebrowEdit : t.mfEyebrowAdd}
            </span>
            <h3 className="panel-title" id="matchModalTitle">
              {editingMatch
                ? t.mfTitleEdit(editingMatch.is_home, editingMatch.opponent)
                : t.mfTitleAdd}
            </h3>
          </div>
          <button
            type="button"
            className="drawer-close static"
            onClick={onClose}
            aria-label={t.close}
          >
            <X className="icon-sm" />
          </button>
        </div>

        <form className="modal-body update-form" onSubmit={handleSubmit}>
          <div className="form-section-box">
            <h4 className="form-section-title">{t.mfSec1}</h4>
            <div className="form-row-3">
              <div className="form-group">
                <label htmlFor="mfOpponent">{t.mfOpponent}</label>
                <input
                  id="mfOpponent"
                  type="text"
                  value={opponent}
                  onChange={(e) => {
                    setOpponent(e.target.value);
                    if (!editingMatch) {
                      setOpponentShort(buildShortCode(e.target.value));
                    }
                  }}
                  placeholder={t.mfOpponentPh}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="mfOppShort">{t.mfOppShort}</label>
                <input
                  id="mfOppShort"
                  type="text"
                  maxLength={5}
                  value={opponentShort}
                  onChange={(e) => setOpponentShort(e.target.value.toUpperCase())}
                  placeholder="ARS"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="mfCompetition">{t.mfComp}</label>
                <select
                  id="mfCompetition"
                  value={competition}
                  onChange={(e) => setCompetition(e.target.value as Competition)}
                >
                  {COMPETITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row-4">
              <div className="form-group">
                <label htmlFor="mfDate">{t.mfDate}</label>
                <input
                  id="mfDate"
                  type="date"
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="mfVenue">{t.mfVenue}</label>
                <select
                  id="mfVenue"
                  value={isHome ? 'home' : 'away'}
                  onChange={(e) => setIsHome(e.target.value === 'home')}
                >
                  <option value="home">{t.mfHome}</option>
                  <option value="away">{t.mfAway}</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="mfLfcScore">{t.mfLfcScore}</label>
                <input
                  id="mfLfcScore"
                  type="number"
                  min={0}
                  max={20}
                  value={lfcScore}
                  onChange={(e) => setLfcScore(parseInt(e.target.value, 10) || 0)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="mfOppScore">{t.mfOppScore}</label>
                <input
                  id="mfOppScore"
                  type="number"
                  min={0}
                  max={20}
                  value={oppScore}
                  onChange={(e) => setOppScore(parseInt(e.target.value, 10) || 0)}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="mfFormation">{t.mfFormation}</label>
                <input
                  id="mfFormation"
                  type="text"
                  value={formation}
                  onChange={(e) => setFormation(e.target.value)}
                  placeholder="4-2-3-1"
                />
              </div>
              <div className="form-group">
                <label htmlFor="mfSummary">{t.mfSummary}</label>
                <input
                  id="mfSummary"
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder={t.mfSummaryPh}
                />
              </div>
            </div>
          </div>

          <div className="form-section-box">
            <div className="lineup-head-bar">
              <div>
                <h4 className="form-section-title">{t.mfSec2(selectedCount)}</h4>
                <p className="form-hint-sm">{t.mfSec2Hint}</p>
              </div>

              <div className="source-bulk-bar">
                <span>{t.mfDefaultSource}</span>
                {SOURCE_PRESETS.map((src) => (
                  <button
                    key={src}
                    type="button"
                    className={`source-preset-btn ${globalSource === src ? 'active' : ''}`}
                    onClick={() => applySourceToAll(src)}
                  >
                    {src}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-outline-red btn-xs"
                  onClick={() => setShowNewPlayer((v) => !v)}
                >
                  <UserPlus className="icon-xs" />
                  <span>{t.mfAddPlayerBtn}</span>
                </button>
              </div>
            </div>

            {showNewPlayer && (
              <div className="new-player-inline">
                <div className="form-row-5">
                  <div className="form-group">
                    <label>{t.mfShirtNum}</label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={newNum}
                      onChange={(e) => setNewNum(e.target.value)}
                      placeholder="14"
                    />
                  </div>
                  <div className="form-group">
                    <label>{t.mfFullName}</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Federico Chiesa"
                    />
                  </div>
                  <div className="form-group">
                    <label>{t.mfShortName}</label>
                    <input
                      type="text"
                      value={newShort}
                      onChange={(e) => setNewShort(e.target.value)}
                      placeholder="Chiesa"
                    />
                  </div>
                  <div className="form-group">
                    <label>{t.mfLine}</label>
                    <select
                      value={newPos}
                      onChange={(e) => setNewPos(e.target.value as PositionCode)}
                    >
                      <option value="GK">GK</option>
                      <option value="DEF">DEF</option>
                      <option value="MID">MID</option>
                      <option value="FWD">FWD</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{t.mfRoleLabel}</label>
                    <input
                      type="text"
                      value={newPosLabel}
                      onChange={(e) => setNewPosLabel(e.target.value)}
                      placeholder="Right Winger"
                    />
                  </div>
                </div>
                <div className="new-player-actions">
                  <button
                    type="button"
                    className="btn btn-primary-red btn-xs"
                    onClick={handleAddNewPlayer}
                    disabled={submitting}
                  >
                    <Plus className="icon-xs" />
                    <span>{t.mfSavePlayer}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="lineup-editor-table-wrap">
              <table className="lineup-editor-table">
                <thead>
                  <tr>
                    <th>{t.mfThSelect}</th>
                    <th>{t.mfThPlayer}</th>
                    <th>{t.mfThRole}</th>
                    <th>{t.mfThMins}</th>
                    <th>G</th>
                    <th>A</th>
                    <th>{t.mfThRating}</th>
                    <th>{t.mfThSource}</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((p) => {
                    const d = drafts[p.id];
                    if (!d) return null;
                    return (
                      <tr key={p.id} className={d.selected ? 'row-selected' : ''}>
                        <td>
                          <input
                            type="checkbox"
                            checked={d.selected}
                            onChange={(e) =>
                              updateDraft(p.id, { selected: e.target.checked })
                            }
                            aria-label={`${t.mfThSelect} ${p.name}`}
                          />
                        </td>
                        <td>
                          <div className="le-player-name">
                            <span className="le-num">#{p.shirt_number}</span>
                            <span>{p.short_name}</span>
                            <span className="le-pos">{p.position}</span>
                          </div>
                        </td>
                        <td>
                          <select
                            disabled={!d.selected}
                            value={d.isStarter ? 'starter' : 'sub'}
                            onChange={(e) =>
                              updateDraft(p.id, {
                                isStarter: e.target.value === 'starter',
                                minutes: e.target.value === 'starter' ? 90 : 25
                              })
                            }
                          >
                            <option value="starter">{t.starter}</option>
                            <option value="sub">{t.sub}</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={130}
                            disabled={!d.selected}
                            value={d.minutes}
                            onChange={(e) =>
                              updateDraft(p.id, {
                                minutes: parseInt(e.target.value, 10) || 0
                              })
                            }
                            className="input-num-sm"
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            disabled={!d.selected}
                            value={d.goals}
                            onChange={(e) =>
                              updateDraft(p.id, {
                                goals: parseInt(e.target.value, 10) || 0
                              })
                            }
                            className="input-num-xs"
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            disabled={!d.selected}
                            value={d.assists}
                            onChange={(e) =>
                              updateDraft(p.id, {
                                assists: parseInt(e.target.value, 10) || 0
                              })
                            }
                            className="input-num-xs"
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.1"
                            min={1}
                            max={10}
                            disabled={!d.selected}
                            value={d.rating}
                            onChange={(e) =>
                              updateDraft(p.id, { rating: e.target.value })
                            }
                            placeholder="7.5"
                            className="input-num-sm"
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            disabled={!d.selected}
                            value={d.sourceName}
                            onChange={(e) =>
                              updateDraft(p.id, { sourceName: e.target.value })
                            }
                            placeholder="Sofascore"
                            className="input-source-sm"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {errorMsg && <div className="form-alert error">{errorMsg}</div>}

          <div className="modal-footer modal-footer-between">
            <div>
              {editingMatch && (
                <button
                  type="button"
                  className="btn btn-ghost-danger"
                  onClick={handleDeleteMatch}
                  disabled={submitting}
                >
                  <Trash2 className="icon-xs" />
                  <span>{t.mfDeleteMatch}</span>
                </button>
              )}
            </div>
            <div className="modal-footer-actions">
              <button type="button" className="btn btn-outline-red" onClick={onClose}>
                {t.cancel}
              </button>
              <button type="submit" className="btn btn-primary-red" disabled={submitting}>
                {submitting
                  ? t.saving
                  : editingMatch
                    ? t.mfSaveChanges
                    : t.mfCreateMatch}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
