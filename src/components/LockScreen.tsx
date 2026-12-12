import React, { useState } from 'react';
import { Cloud, KeyRound, Lock, MessageCircle, Settings } from 'lucide-react';
import type { LangCode } from '../types';
import { LangData } from '../i18n';
import {
  MASTER_CODE,
  hasSavedOfflinePass,
  openExternalSafely,
  saveOfflinePassHash,
  verifyOfflinePass,
} from '../utils/ledgerHelpers';
import { PWAInstallButton } from './PWAInstallButton';

interface LockScreenProps {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  logoUrl: string;
  fbReady: boolean;
  currentReq: string;
  needsEmailVerify: boolean;
  onResendVerification: () => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, pass: string) => Promise<void>;
  onEmailRegister: (email: string, pass: string) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  onUnlockOffline: () => void;
  onOpenFbConfig: () => void;
  onShowToast: (msg: string) => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  lang,
  onChangeLang,
  logoUrl,
  fbReady,
  currentReq,
  needsEmailVerify,
  onResendVerification,
  onGoogleLogin,
  onEmailLogin,
  onEmailRegister,
  onForgotPassword,
  onUnlockOffline,
  onOpenFbConfig,
  onShowToast,
}) => {
  const d = LangData[lang];
  const [tab, setTab] = useState<'cloud' | 'offline'>(fbReady ? 'cloud' : 'offline');
  const [fbEmail, setFbEmail] = useState('');
  const [fbPass, setFbPass] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [offlineKey, setOfflineKey] = useState('');
  const [showPassSetup, setShowPassSetup] = useState(false);
  const [newPass, setNewPass] = useState('');

  const savedOfflineExists = hasSavedOfflinePass();

  const handleVerifyOffline = async () => {
    const val = offlineKey.trim();
    if (val === MASTER_CODE) {
      setOfflineKey('');
      onUnlockOffline();
      return;
    }
    if (savedOfflineExists) {
      const ok = await verifyOfflinePass(val);
      if (ok) {
        setOfflineKey('');
        onUnlockOffline();
      } else {
        onShowToast(d.loginErr);
      }
    } else {
      const expectedCode = String(Number(currentReq) + 111);
      if (val === expectedCode) {
        setOfflineKey('');
        setShowPassSetup(true);
      } else {
        onShowToast(d.loginErr);
      }
    }
  };

  const handleSaveNewOfflinePass = async () => {
    const p = newPass.trim();
    if (p.length >= 4) {
      await saveOfflinePassHash(p);
      setNewPass('');
      setShowPassSetup(false);
      onUnlockOffline();
    } else {
      onShowToast(d.passErr);
    }
  };

  const handleCloudAction = async (fn: () => Promise<void>) => {
    setAuthBusy(true);
    try {
      await fn();
    } finally {
      setAuthBusy(false);
    }
  };

  if (showPassSetup) {
    return (
      <div
        className="h-dvh overflow-y-auto flex items-center justify-center p-4"
        style={{ background: 'linear-gradient(155deg, var(--p), #0f172a)' }}
      >
        <div
          className="w-full max-w-[360px] rounded-2xl p-5 text-center shadow-2xl border-2"
          style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
        >
          {logoUrl && (
            <img
              src={logoUrl}
              alt="XDS"
              className="w-14 h-14 mx-auto mb-2 rounded-xl border-[1.5px] bg-white object-contain shadow"
              style={{ borderColor: 'var(--bd)' }}
            />
          )}
          <h2 className="font-display text-lg font-extrabold">{d.setup}</h2>
          <p className="text-xs opacity-80 mt-1 mb-3">{d.setupSub}</p>
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveNewOfflinePass()}
            placeholder="****"
            autoFocus
            className="w-full h-11 px-3 rounded-lg border-[1.5px] text-center font-bold text-base outline-none mb-3"
            style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          />
          <button
            type="button"
            onClick={handleSaveNewOfflinePass}
            className="w-full h-11 rounded-lg border-[1.5px] font-bold text-sm text-white shadow cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
          >
            {d.passSave}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-dvh overflow-y-auto flex items-center justify-center p-3"
      style={{ background: 'linear-gradient(155deg, var(--p), #0f172a)' }}
    >
      <div
        className="w-full max-w-[370px] rounded-2xl p-4 text-center shadow-2xl border-2 my-auto"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <div className="flex items-center justify-between gap-2 mb-2 text-xs">
          <button
            type="button"
            onClick={onOpenFbConfig}
            className="font-bold underline-offset-2 hover:underline truncate cursor-pointer text-left"
          >
            {fbReady ? d.fbReady : d.fbNotReady}
          </button>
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
            className="w-12 h-12 mx-auto mb-1.5 rounded-xl border-[1.5px] bg-white object-contain shadow"
            style={{ borderColor: 'var(--bd)' }}
          />
        )}
        <h1 className="font-display text-base font-extrabold leading-tight">{d.title}</h1>
        <p className="text-[10.5px] font-semibold opacity-80 mt-0.5">{d.tagline}</p>

        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-xl border-[1.5px] my-2.5"
          style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}
        >
          <button
            type="button"
            onClick={() => setTab('cloud')}
            className="h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            style={
              tab === 'cloud'
                ? { backgroundColor: 'var(--p)', color: '#ffffff' }
                : { backgroundColor: 'transparent', color: 'var(--t)' }
            }
          >
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            <span>{d.tabCloud}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('offline')}
            className="h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            style={
              tab === 'offline'
                ? { backgroundColor: 'var(--p)', color: '#ffffff' }
                : { backgroundColor: 'transparent', color: 'var(--t)' }
            }
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>{d.tabOff}</span>
          </button>
        </div>

        {tab === 'cloud' ? (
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

            <div className="text-center">
              <button
                type="button"
                onClick={() => handleCloudAction(() => onForgotPassword(fbEmail))}
                className="text-xs font-bold underline opacity-85 cursor-pointer"
              >
                {d.fbForgot}
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenFbConfig}
              className="w-full h-9 rounded-lg border-[1.5px] border-dashed text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)', color: 'var(--t)' }}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>{d.fbCfgBtn}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {!savedOfflineExists && (
              <div>
                <div
                  className="border-2 border-dashed rounded-xl py-2.5 px-3 my-1 font-num text-2xl font-black tracking-widest"
                  style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)', color: 'var(--t)' }}
                >
                  REQ-{currentReq}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openExternalSafely(
                      `https://api.whatsapp.com/send?phone=916359190330&text=${encodeURIComponent(`REQ-${currentReq}`)}`
                    )
                  }
                  className="w-full h-10 rounded-lg border-[1.5px] font-bold text-xs text-white flex items-center justify-center gap-2 shadow cursor-pointer mt-2 whitespace-nowrap"
                  style={{ backgroundColor: '#25d366', borderColor: 'var(--bd)' }}
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{d.wa}</span>
                </button>
              </div>
            )}

            <p className="text-xs font-bold pt-1">{d.lockLbl}</p>
            <input
              type="password"
              autoComplete="off"
              value={offlineKey}
              onChange={(e) => setOfflineKey(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleVerifyOffline()}
              placeholder="****"
              className="w-full h-11 px-3 rounded-lg border-[1.5px] text-center font-bold text-base outline-none"
              style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
            <button
              type="button"
              onClick={handleVerifyOffline}
              className="w-full h-11 rounded-lg border-[1.5px] font-bold text-sm text-white flex items-center justify-center gap-2 shadow cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>{d.login}</span>
            </button>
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
