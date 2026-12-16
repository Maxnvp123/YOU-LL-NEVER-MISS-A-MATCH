import { Globe, LogIn, LogOut, Plus, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { AppViewMode } from '../hooks/useHashRoute';
import { useLanguage } from '../i18n/LanguageContext';
import type { Profile } from '../types/database';
import type { User } from '@supabase/supabase-js';

interface HeaderProps {
  mode: AppViewMode;
  onSelectMatchMode: () => void;
  onSelectSeasonMode: () => void;
  user: User | null;
  profile: Profile | null;
  canEditMatches: boolean;
  matchCount: number;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenAddMatch: () => void;
}

export function Header({
  mode,
  onSelectMatchMode,
  onSelectSeasonMode,
  user,
  profile,
  canEditMatches,
  matchCount,
  onOpenAuth,
  onSignOut,
  onOpenAddMatch
}: HeaderProps) {
  const { lang, setLang, t } = useLanguage();

  const displayName =
    profile?.display_name ||
    (user?.user_metadata?.display_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Kopite';

  return (
    <>
      <div className="heritage-ribbon">
        <div className="container ribbon-inner">
          <div className="ribbon-left">
            <span className="ribbon-dot" />
            <span>{t.ribbonTitle}</span>
          </div>
          <div className="ribbon-center">YOU'LL NEVER MISS A MATCH • YNWA</div>
          <div className="ribbon-right">
            <span className="demo-pill">{t.ribbonSaved(matchCount)}</span>
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <a
            href="#/"
            className="brand-wrap"
            onClick={(e) => {
              e.preventDefault();
              onSelectMatchMode();
            }}
          >
            <div className="club-crest" title="YNMAM — Liverpool FC Crest Motif">
              <svg
                viewBox="0 0 120 144"
                className="crest-svg"
                role="img"
                aria-label="YNMAM Liverpool FC inspired crest"
              >
                <defs>
                  <linearGradient id="lfcRedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#D91434" />
                    <stop offset="100%" stopColor="#8E0B20" />
                  </linearGradient>
                </defs>
                <path
                  d="M12 18 L60 6 L108 18 L108 76 C108 110 86 130 60 138 C34 130 12 110 12 76 Z"
                  fill="#FFFFFF"
                  stroke="#C8102E"
                  strokeWidth="4"
                />
                <path
                  d="M19 24 L60 14 L101 24 L101 75 C101 104 82 121 60 129 C38 121 19 104 19 75 Z"
                  fill="url(#lfcRedGrad)"
                />
                <path
                  d="M24 34 Q60 20 96 34"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeOpacity="0.7"
                />
                <text
                  x="60"
                  y="34"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontFamily="Barlow Condensed, sans-serif"
                  fontSize="10"
                  fontWeight="800"
                  letterSpacing="1.6"
                >
                  L.F.C • 1892
                </text>
                <g fill="#FFFFFF" transform="translate(60,76)">
                  <path d="M-3 -6 C-16 -22 -29 -24 -32 -14 C-24 -12 -18 -7 -12 2 C-22 -4 -29 -3 -30 4 C-21 5 -13 8 -6 14 Z" />
                  <path d="M3 -6 C16 -22 29 -24 32 -14 C24 -12 18 -7 12 2 C22 -4 29 -3 30 4 C21 5 13 8 6 14 Z" />
                  <path d="M0 -24 C4 -24 7 -20 6 -15 L12 -14 C10 -12 8 -11 6 -11 C7 -2 8 9 5 22 L11 31 L0 26 L-11 31 L-5 22 C-8 9 -7 -2 -6 -11 C-9 -12 -13 -14 -15 -16 C-11 -17 -8 -16 -5 -15 C-6 -20 -4 -24 0 -24 Z" />
                  <path
                    d="M-13 -16 C-18 -19 -20 -16 -17 -13 M-14 -15 C-18 -14 -19 -11 -15 -10"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </g>
                <path
                  d="M27 100 C25 94 29 90 28 85 C32 89 34 94 31 100 Z"
                  fill="#FFFFFF"
                  opacity="0.9"
                />
                <path
                  d="M93 100 C95 94 91 90 92 85 C88 89 86 94 89 100 Z"
                  fill="#FFFFFF"
                  opacity="0.9"
                />
                <text
                  x="60"
                  y="119"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontFamily="Barlow Condensed, sans-serif"
                  fontSize="8.5"
                  fontWeight="700"
                  letterSpacing="1.2"
                >
                  YNMAM
                </text>
              </svg>
            </div>
            <div>
              <div className="brand-kicker">YOU'LL NEVER MISS A MATCH</div>
              <h1 className="brand-title">
                <span className="brand-wordmark">
                  YN<span>MAM</span>
                </span>
                <span className="brand-sub-tag">{t.brandSubTag}</span>
              </h1>
            </div>
          </a>

          <div className="header-actions">
            <div className="mode-switch" role="tablist" aria-label="View mode">
              <button
                type="button"
                className={`mode-btn ${mode === 'match' ? 'active' : ''}`}
                onClick={onSelectMatchMode}
                role="tab"
                aria-selected={mode === 'match'}
              >
                {t.modeMatch}
              </button>
              <button
                type="button"
                className={`mode-btn ${mode === 'season' ? 'active' : ''}`}
                onClick={onSelectSeasonMode}
                role="tab"
                aria-selected={mode === 'season'}
              >
                {t.modeSeason}
              </button>
            </div>

            <div className="lang-switch" role="group" aria-label={t.langSwitchAria}>
              <Globe className="icon-xs lang-icon" />
              <button
                type="button"
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-btn ${lang === 'vi' ? 'active' : ''}`}
                onClick={() => setLang('vi')}
              >
                VI
              </button>
            </div>

            {(!user || canEditMatches) && (
              <button
                type="button"
                className="btn btn-primary-red"
                onClick={user ? onOpenAddMatch : onOpenAuth}
                title={user ? t.addMatchTitleAuth : t.addMatchTitleAnon}
              >
                <Plus className="icon-sm" />
                <span>{t.addMatch}</span>
              </button>
            )}

            {user ? (
              <div className="user-pill-group">
                <div className="user-status-pill" title={user.email || ''}>
                  {canEditMatches && profile?.is_admin ? (
                    <ShieldCheck className="icon-sm text-red" />
                  ) : (
                    <UserIcon className="icon-sm text-red" />
                  )}
                  <span className="user-name-text">{displayName}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-red btn-sm"
                  onClick={onSignOut}
                  title={t.signOut}
                >
                  <LogOut className="icon-sm" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-outline-red" onClick={onOpenAuth}>
                <LogIn className="icon-sm" />
                <span>{t.signIn}</span>
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
