import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  onSignUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ error: string | null; needsEmailConfirm: boolean }>;
  onSuccessToast: (msg: string) => void;
}

export function AuthModal({
  open,
  onClose,
  onSignIn,
  onSignUp,
  onSuccessToast
}: AuthModalProps) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg(t.authErrMissing);
      return;
    }

    if (tab === 'register' && displayName.trim().length < 2) {
      setErrorMsg(t.authErrNameLen);
      return;
    }

    setSubmitting(true);
    try {
      if (tab === 'login') {
        const { error } = await onSignIn(email.trim(), password);
        if (error) {
          setErrorMsg(error);
        } else {
          onSuccessToast(t.authWelcomeToast);
          onClose();
        }
      } else {
        const { error, needsEmailConfirm } = await onSignUp(
          email.trim(),
          password,
          displayName.trim()
        );
        if (error) {
          setErrorMsg(error);
        } else if (needsEmailConfirm) {
          setInfoMsg(t.authConfirmEmailInfo);
        } else {
          onSuccessToast(t.authSignupSuccessToast(displayName.trim()));
          onClose();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="authModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-sm">
        <div className="modal-header">
          <div>
            <span className="eyebrow">{t.authEyebrow}</span>
            <h3 className="panel-title" id="authModalTitle">
              {tab === 'login' ? t.authTitleLogin : t.authTitleRegister}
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

        <div className="modal-body">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
              onClick={() => {
                setTab('login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
            >
              {t.authTabLogin}
            </button>
            <button
              type="button"
              className={`auth-tab ${tab === 'register' ? 'active' : ''}`}
              onClick={() => {
                setTab('register');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
            >
              {t.authTabRegister}
            </button>
          </div>

          <form className="update-form" onSubmit={handleSubmit}>
            {tab === 'register' && (
              <div className="form-group">
                <label htmlFor="authDisplayName">{t.authDisplayName}</label>
                <input
                  id="authDisplayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t.authDisplayNamePh}
                  maxLength={40}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="authEmail">{t.authEmail}</label>
              <input
                id="authEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="authPassword">{t.authPassword}</label>
              <input
                id="authPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.authPasswordPh}
                minLength={6}
                required
              />
            </div>

            {errorMsg && <div className="form-alert error">{errorMsg}</div>}
            {infoMsg && <div className="form-alert success">{infoMsg}</div>}

            <div className="modal-footer">
              <button type="button" className="btn btn-outline-red" onClick={onClose}>
                {t.cancel}
              </button>
              <button type="submit" className="btn btn-primary-red" disabled={submitting}>
                {submitting
                  ? t.processing
                  : tab === 'login'
                    ? t.authTabLogin
                    : t.createAccount}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
