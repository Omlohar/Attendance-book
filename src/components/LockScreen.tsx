import React, { useEffect, useRef, useState } from 'react';
import type { LangCode } from '../types';
import { LangData } from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';

export type LockMode = 'login' | 'pin-setup' | 'pin-unlock' | 'pin-forgot';

interface LockScreenProps {
  mode: LockMode;
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  logoUrl: string;
  userEmail: string;
  hasGoogleProvider: boolean;
  hasPasswordProvider: boolean;
  needsEmailVerify: boolean;
  onResendVerification: () => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, pass: string) => Promise<void>;
  onEmailRegister: (email: string, pass: string) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  onSaveNewPin: (pin: string) => Promise<void>;
  onVerifyPin: (pin: string) => Promise<boolean>;
  onVerifyGoogleForPinReset: () => Promise<boolean>;
  onVerifyPasswordForPinReset: (accountPass: string) => Promise<boolean>;
  onShowToast: (msg: string) => void;
}

const EyeIcon: React.FC<{ open: boolean }> = ({ open }) =>
  open ? (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.82 21.82 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

export const LockScreen: React.FC<LockScreenProps> = ({
  mode: externalMode,
  lang,
  onChangeLang,
  logoUrl,
  userEmail,
  hasGoogleProvider,
  hasPasswordProvider,
  needsEmailVerify,
  onResendVerification,
  onGoogleLogin,
  onEmailLogin,
  onEmailRegister,
  onForgotPassword,
  onSaveNewPin,
  onVerifyPin,
  onVerifyGoogleForPinReset,
  onVerifyPasswordForPinReset,
  onShowToast,
}) => {
  const d = LangData[lang];
  const [fbEmail, setFbEmail] = useState('');
  const [fbPass, setFbPass] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [showForgotPin, setShowForgotPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [unlockPin, setUnlockPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showUnlockPin, setShowUnlockPin] = useState(false);
  const [accountPassForReset, setAccountPassForReset] = useState('');

  const pinBusyRef = useRef(false);
  const unlockInputRef = useRef<HTMLInputElement | null>(null);

  const activeMode: LockMode =
    externalMode === 'pin-unlock' && showForgotPin ? 'pin-forgot' : externalMode;

  useEffect(() => {
    setPinError(null);
    if (externalMode !== 'pin-unlock') {
      setShowForgotPin(false);
    }
    if (externalMode === 'pin-setup') {
      setNewPin('');
      setConfirmPin('');
    }
    if (externalMode === 'pin-unlock') {
      setUnlockPin('');
      setTimeout(() => unlockInputRef.current?.focus(), 60);
    }
  }, [externalMode]);

  const handleCloudAction = async (fn: () => Promise<void>) => {
    setAuthBusy(true);
    try {
      await fn();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreatePinSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      setPinError(d.pinNeed4Digits);
      onShowToast(d.pinNeed4Digits);
      return;
    }
    if (newPin !== confirmPin) {
      setPinError(d.pinMismatch);
      onShowToast(d.pinMismatch);
      return;
    }
    setPinError(null);
    setAuthBusy(true);
    try {
      await onSaveNewPin(newPin);
      setNewPin('');
      setConfirmPin('');
    } finally {
      setAuthBusy(false);
    }
  };

  const attemptVerifyUnlockPin = async (candidate: string) => {
    if (pinBusyRef.current) return;
    if (!/^\d{4}$/.test(candidate)) {
      setPinError(d.pinNeed4Digits);
      onShowToast(d.pinNeed4Digits);
      return;
    }
    pinBusyRef.current = true;
    setAuthBusy(true);
    try {
      const ok = await onVerifyPin(candidate);
      if (!ok) {
        setPinError(d.pinWrongErr);
        setUnlockPin('');
        onShowToast(d.pinWrongErr);
        setTimeout(() => unlockInputRef.current?.focus(), 40);
      } else {
        setPinError(null);
        setUnlockPin('');
      }
    } finally {
      pinBusyRef.current = false;
      setAuthBusy(false);
    }
  };

  const handleUnlockInputChange = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 4);
    setUnlockPin(clean);
    if (pinError) setPinError(null);
    if (clean.length === 4) {
      void attemptVerifyUnlockPin(clean);
    }
  };

  const handleGoogleReauthReset = async () => {
    setAuthBusy(true);
    setPinError(null);
    try {
      const ok = await onVerifyGoogleForPinReset();
      if (ok) {
        setShowForgotPin(false);
        setUnlockPin('');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReauthReset = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!accountPassForReset.trim()) {
      setPinError(d.fbPassPh);
      onShowToast(d.fbPassPh);
      return;
    }
    setAuthBusy(true);
    setPinError(null);
    try {
      const ok = await onVerifyPasswordForPinReset(accountPassForReset);
      if (ok) {
        setShowForgotPin(false);
        setAccountPassForReset('');
        setUnlockPin('');
      } else {
        setPinError(d.pinResetWrongAccPass);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const headerSubtitle =
    activeMode === 'pin-setup'
      ? d.pinSetupTitle
      : activeMode === 'pin-unlock'
        ? d.pinUnlockTitle
        : activeMode === 'pin-forgot'
          ? d.pinForgotBtn
          : d.loginSub;

  return (
    <div
      className="h-dvh overflow-y-auto flex items-center justify-center p-3"
      style={{ background: 'linear-gradient(155deg, var(--p), #0f172a)' }}
    >
      <div
        className="w-full max-w-[370px] rounded-2xl p-5 text-center shadow-2xl border-2 my-auto"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <div className="flex items-center justify-between gap-2 mb-3 text-xs">
          <span className="font-bold opacity-80 truncate">{headerSubtitle}</span>
          <select
            value={lang}
            onChange={(e) => onChangeLang(e.target.value as LangCode)}
            aria-label="Language"
            className="px-2 py-0.5 rounded-lg border-[1.5px] text-xs font-bold cursor-pointer shrink-0"
            style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          >
            <option value="hi">हिन्दी</option>
            <option value="gu">ગુજરાતી</option>
            <option value="en">English</option>
          </select>
        </div>

        {logoUrl && (
          <img
            src={logoUrl}
            alt="XDS"
            className="w-14 h-14 mx-auto mb-2 rounded-xl border-[1.5px] bg-white object-contain shadow"
            style={{ borderColor: 'var(--bd)' }}
          />
        )}
        <h1 className="font-display text-lg font-extrabold leading-tight">{d.title}</h1>
        <p className="text-[11px] font-semibold opacity-80 mt-0.5 mb-3">{d.tagline}</p>

        {userEmail && activeMode !== 'login' && (
          <div
            className="mb-3 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold truncate"
            style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}
          >
            {userEmail}
          </div>
        )}

        {activeMode === 'login' && (
          <div className="space-y-2.5 text-left">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => handleCloudAction(onGoogleLogin)}
              className="w-full h-11 rounded-lg border-[1.5px] font-bold text-sm flex items-center justify-center gap-2 bg-white text-slate-900 hover:bg-slate-50 shadow-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
              style={{ borderColor: 'var(--bd)' }}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{d.googleSignIn}</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] opacity-70 font-semibold">
              <div className="h-px flex-1" style={{ backgroundColor: 'var(--bd)' }} />
              <span>{d.orDivider}</span>
              <div className="h-px flex-1" style={{ backgroundColor: 'var(--bd)' }} />
            </div>

            <input
              type="email"
              autoComplete="email"
              value={fbEmail}
              onChange={(e) => setFbEmail(e.target.value)}
              placeholder={d.fbEmailPh}
              className="w-full h-10 px-3 rounded-lg border-[1.5px] text-sm font-semibold outline-none"
              style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
            <input
              type="password"
              autoComplete="current-password"
              value={fbPass}
              onChange={(e) => setFbPass(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCloudAction(() => onEmailLogin(fbEmail, fbPass))}
              placeholder={d.fbPassPh}
              className="w-full h-10 px-3 rounded-lg border-[1.5px] text-sm font-semibold outline-none text-center"
              style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => handleCloudAction(() => onEmailLogin(fbEmail, fbPass))}
                className="h-10 rounded-lg border-[1.5px] font-bold text-xs text-white shadow cursor-pointer disabled:opacity-60 whitespace-nowrap"
                style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
              >
                {d.fbLogin}
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => handleCloudAction(() => onEmailRegister(fbEmail, fbPass))}
                className="h-10 rounded-lg border-[1.5px] font-bold text-xs text-white shadow cursor-pointer disabled:opacity-60 whitespace-nowrap"
                style={{ backgroundColor: '#16a34a', borderColor: 'var(--bd)' }}
              >
                {d.fbReg}
              </button>
            </div>

            {needsEmailVerify && (
              <div
                className="p-2.5 rounded-lg border-[1.5px] text-xs text-center space-y-1.5"
                style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}
              >
                <p className="font-semibold">{d.fbVerifyNeeded}</p>
                <button
                  type="button"
                  onClick={() => handleCloudAction(onResendVerification)}
                  className="font-bold underline cursor-pointer"
                >
                  {d.fbResendVerify}
                </button>
              </div>
            )}

            <div className="text-center pt-0.5">
              <button
                type="button"
                onClick={() => handleCloudAction(() => onForgotPassword(fbEmail))}
                className="text-xs font-bold underline opacity-85 cursor-pointer"
              >
                {d.fbForgot}
              </button>
            </div>
          </div>
        )}

        {activeMode === 'pin-setup' && (
          <form onSubmit={handleCreatePinSubmit} className="space-y-2.5 text-left">
            <p className="text-xs font-semibold text-center opacity-85 leading-relaxed">
              {d.pinSetupSub}
            </p>

            <div className="relative">
              <input
                type={showNewPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoFocus
                autoComplete="off"
                value={newPin}
                onChange={(e) => {
                  setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (pinError) setPinError(null);
                }}
                placeholder={d.pinNewPh}
                className="w-full h-11 px-10 rounded-lg border-[1.5px] text-base font-extrabold tracking-[0.35em] text-center outline-none tabular-nums"
                style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
              />
              <button
                type="button"
                onClick={() => setShowNewPin((v) => !v)}
                aria-label="Toggle PIN visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-75 hover:opacity-100 cursor-pointer p-1"
              >
                <EyeIcon open={showNewPin} />
              </button>
            </div>

            <input
              type={showNewPin ? 'text' : 'password'}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoComplete="off"
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                if (pinError) setPinError(null);
              }}
              placeholder={d.pinConfirmPh}
              className="w-full h-11 px-3 rounded-lg border-[1.5px] text-base font-extrabold tracking-[0.35em] text-center outline-none tabular-nums"
              style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />

            {pinError && (
              <p className="text-xs font-bold text-red-600 text-center">{pinError}</p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-11 rounded-lg border-[1.5px] font-bold text-sm text-white shadow cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
            >
              {d.pinSaveBtn}
            </button>
          </form>
        )}

        {activeMode === 'pin-unlock' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void attemptVerifyUnlockPin(unlockPin);
            }}
            className="space-y-3 text-left"
          >
            <div className="relative">
              <input
                ref={unlockInputRef}
                type={showUnlockPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoFocus
                autoComplete="off"
                value={unlockPin}
                onChange={(e) => handleUnlockInputChange(e.target.value)}
                placeholder="••••"
                className="w-full h-12 px-10 rounded-lg border-[1.5px] text-xl font-extrabold tracking-[0.45em] text-center outline-none tabular-nums"
                style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
              />
              <button
                type="button"
                onClick={() => setShowUnlockPin((v) => !v)}
                aria-label="Toggle PIN visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-75 hover:opacity-100 cursor-pointer p-1"
              >
                <EyeIcon open={showUnlockPin} />
              </button>
            </div>

            {pinError && (
              <p className="text-xs font-bold text-red-600 text-center">{pinError}</p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-11 rounded-lg border-[1.5px] font-bold text-sm text-white shadow cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
            >
              {d.pinUnlockBtn}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setPinError(null);
                  setShowForgotPin(true);
                }}
                className="text-xs font-bold underline opacity-85 cursor-pointer"
              >
                {d.pinForgotBtn}
              </button>
            </div>
          </form>
        )}

        {activeMode === 'pin-forgot' && (
          <div className="space-y-3 text-left">
            {hasGoogleProvider && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-center opacity-85 leading-relaxed">
                  {d.pinResetGoogleHint}
                </p>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleReauthReset}
                  className="w-full h-11 rounded-lg border-[1.5px] font-bold text-sm flex items-center justify-center gap-2 bg-white text-slate-900 hover:bg-slate-50 shadow-sm cursor-pointer disabled:opacity-60"
                  style={{ borderColor: 'var(--bd)' }}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>{d.pinResetGoogleBtn}</span>
                </button>
              </div>
            )}

            {(hasPasswordProvider || !hasGoogleProvider) && (
              <form onSubmit={handlePasswordReauthReset} className="space-y-2">
                <p className="text-xs font-semibold text-center opacity-85 leading-relaxed">
                  {d.pinResetEmailHint}
                </p>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={accountPassForReset}
                  onChange={(e) => {
                    setAccountPassForReset(e.target.value);
                    if (pinError) setPinError(null);
                  }}
                  placeholder={d.pinResetAccountPassPh}
                  className="w-full h-10 px-3 rounded-lg border-[1.5px] text-sm font-semibold text-center outline-none"
                  style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
                />
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full h-10 rounded-lg border-[1.5px] font-bold text-xs text-white shadow cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
                >
                  {d.pinResetVerifyBtn}
                </button>
                {userEmail && (
                  <div className="text-center">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => handleCloudAction(() => onForgotPassword(userEmail))}
                      className="text-[11px] font-bold underline opacity-80 cursor-pointer"
                    >
                      {d.fbForgot}
                    </button>
                  </div>
                )}
              </form>
            )}

            {pinError && (
              <p className="text-xs font-bold text-red-600 text-center">{pinError}</p>
            )}

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setPinError(null);
                  setShowForgotPin(false);
                }}
                className="text-xs font-bold underline opacity-85 cursor-pointer"
              >
                {d.backToPinBtn}
              </button>
            </div>
          </div>
        )}

        <div className="mt-3">
          <PWAInstallButton
            label={d.installApp}
            iosTitle={d.iosTitle}
            iosSteps={d.iosSteps}
            closeLabel={d.closeWord}
          />
        </div>

        <p className="text-[11px] font-bold opacity-75 mt-3 tabular-nums">पंकज लोहार | 6359190330</p>
      </div>
    </div>
  );
};
