import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { supabase } from '../lib/supabase';
import type { ComparisonRow, MatchRecord } from '../types/database';

interface RatePlayerModalProps {
  open: boolean;
  match: MatchRecord | null;
  row: ComparisonRow | null;
  userId: string | null;
  onClose: () => void;
  onSaved: (msg: string) => Promise<void>;
}

const QUICK_SCORES = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0];

export function RatePlayerModal({
  open,
  match,
  row,
  userId,
  onClose,
  onSaved
}: RatePlayerModalProps) {
  const { t } = useLanguage();
  const [rating, setRating] = useState<number>(7.0);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !row) return;
    setErrorMsg(null);
    if (row.myRating) {
      setRating(Number(row.myRating.rating));
      setComment(row.myRating.comment || '');
    } else {
      setRating(row.realRating ? Math.round(row.realRating * 2) / 2 : 7.0);
      setComment('');
    }
  }, [open, row]);

  if (!open || !match || !row || !userId) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const normalized = Math.min(10, Math.max(1, Math.round(rating * 2) / 2));
      const cleanComment = comment.trim() || null;

      const { error } = await supabase.from('fan_ratings').upsert(
        {
          match_id: match.id,
          player_id: row.player.id,
          user_id: userId,
          rating: normalized,
          comment: cleanComment
        },
        { onConflict: 'match_id,player_id,user_id' }
      );

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      await onSaved(t.rateSavedToast(normalized.toFixed(1), row.player.short_name));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !row.myRating) return;
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('fan_ratings')
        .delete()
        .eq('id', row.myRating.id)
        .eq('user_id', userId);

      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await onSaved(t.rateDeletedToast(row.player.short_name));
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
      aria-labelledby="rateModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-sm">
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              FAN RATING • {match.is_home ? 'vs' : '@'} {match.opponent}
            </span>
            <h3 className="panel-title" id="rateModalTitle">
              #{row.player.shirt_number} {row.player.name}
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
          <div className="rate-context-strip">
            <div>
              <span>{t.rateCurrentFanAvg}</span>{' '}
              <strong>{row.fanAvg !== null ? row.fanAvg.toFixed(1) : '—'}</strong> (
              {t.fanColVotes(row.fanCount)})
            </div>
            <div>
              <span>{t.rateRealStats}</span>{' '}
              <strong>{row.realRating !== null ? row.realRating.toFixed(1) : '—'}</strong>
              {row.sources[0] ? ` (${row.sources[0]})` : ''}
            </div>
          </div>

          <div className="rate-slider-box">
            <div className="rate-score-display">
              <span className="rate-score-label">{t.rateYourScore}</span>
              <span className="rate-score-big">{rating.toFixed(1)}</span>
            </div>

            <input
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={rating}
              onChange={(e) => setRating(parseFloat(e.target.value))}
              className="rate-range-input"
              aria-label={t.rateYourScore}
            />

            <div className="rate-quick-pills">
              {QUICK_SCORES.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`rate-pill-btn ${rating === val ? 'active' : ''}`}
                  onClick={() => setRating(val)}
                >
                  {val.toFixed(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="rateComment">{t.rateCommentLabel}</label>
            <input
              id="rateComment"
              type="text"
              maxLength={140}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.rateCommentPh}
            />
          </div>

          {errorMsg && <div className="form-alert error">{errorMsg}</div>}

          <div className="modal-footer modal-footer-between">
            <div>
              {row.myRating && (
                <button
                  type="button"
                  className="btn btn-ghost-danger"
                  onClick={handleDelete}
                  disabled={submitting}
                >
                  <Trash2 className="icon-xs" />
                  <span>{t.rateDeleteBtn}</span>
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
                  : row.myRating
                    ? t.rateUpdateBtn
                    : t.rateSubmitBtn}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
