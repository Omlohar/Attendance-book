import React, { useEffect, useRef, useState } from 'react';
import { LogOut, Mail, Trash2 } from 'lucide-react';
import type { LangDict } from '../i18n';
import { getResolvedConfig, parseFirebaseConfigText, type CustomFirebaseConfig } from '../firebase';
import { copyTextSafe } from '../utils/ledgerHelpers';

interface FbConfigModalProps {
  open: boolean;
  onClose: () => void;
  d: LangDict;
  onSaveConfig: (cfg: CustomFirebaseConfig) => Promise<void>;
  onResetConfig: () => Promise<void>;
  onShowToast: (msg: string) => void;
}

export const FbConfigModal: React.FC<FbConfigModalProps> = ({
  open,
  onClose,
  d,
  onSaveConfig,
  onResetConfig,
  onShowToast,
}) => {
  const [rawText, setRawText] = useState('');

  useEffect(() => {
    if (open) {
      const { config, isCustom } = getResolvedConfig();
      setRawText(isCustom ? JSON.stringify(config, null, 2) : '');
    }
  }, [open]);

  if (!open) return null;

  const handleSave = async () => {
    const parsed = parseFirebaseConfigText(rawText);
    if (!parsed) {
      onShowToast(d.fbCfgInvalid);
      return;
    }
    await onSaveConfig(parsed);
    onClose();
  };

  const handleReset = async () => {
    await onResetConfig();
    setRawText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-[390px] rounded-2xl p-4 border-2 shadow-2xl"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <h3 className="font-display text-base font-extrabold mb-1">{d.fbCfgTitle}</h3>
        <p className="text-xs opacity-85 mb-2.5 leading-relaxed">{d.fbCfgHint}</p>
        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={`const firebaseConfig = {\n  apiKey: "AIza...",\n  authDomain: "...",\n  projectId: "...",\n  appId: "..."\n};`}
          className="w-full h-32 p-2.5 rounded-lg border-[1.5px] font-mono text-xs mb-3 resize-none outline-none"
          style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
        />
        <div className="grid grid-cols-2 gap-2 mb-2">
          <button
            type="button"
            onClick={handleSave}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs text-white cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
          >
            {d.fbCfgSave}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs text-white bg-red-600 hover:bg-red-700 cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--bd)' }}
          >
            {d.fbCfgClear}
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-lg border-[1.5px] font-bold text-xs cursor-pointer whitespace-nowrap"
          style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
        >
          {d.closeWord}
        </button>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  mode: 'del' | 'exit' | null;
  info: string;
  d: LangDict;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ mode, info, d, onCancel, onConfirm }) => {
  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        className="w-full max-w-[330px] rounded-2xl p-5 border-2 text-center shadow-2xl"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <div className="w-11 h-11 mx-auto mb-3 rounded-full bg-red-500/15 flex items-center justify-center text-red-600 border-[1.5px]" style={{ borderColor: 'var(--bd)' }}>
          {mode === 'del' ? <Trash2 className="w-5 h-5" /> : <LogOut className="w-5 h-5" />}
        </div>
        <h3 className="font-display text-sm font-extrabold mb-1">
          {mode === 'del' ? d.delQ : d.exitQ}
        </h3>
        <p className="text-xs opacity-80 mb-4 font-semibold">{mode === 'del' ? info : d.exitSub}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          >
            {d.noBtn}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs text-white bg-red-600 hover:bg-red-700 cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--bd)' }}
          >
            {mode === 'del' ? d.yesBtn : d.exitYes}
          </button>
        </div>
      </div>
    </div>
  );
};

interface CopyExcelModalProps {
  tsvText: string | null;
  d: LangDict;
  onClose: () => void;
  onCopied: () => void;
}

export const CopyExcelModal: React.FC<CopyExcelModalProps> = ({ tsvText, d, onClose, onCopied }) => {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  if (tsvText === null) return null;

  const handleManualCopy = async () => {
    if (areaRef.current) {
      areaRef.current.focus();
      areaRef.current.select();
    }
    const ok = await copyTextSafe(tsvText);
    if (ok) {
      onClose();
      onCopied();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-[380px] rounded-2xl p-4 border-2 shadow-2xl"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <h3 className="font-display text-sm font-extrabold mb-1">{d.excelBtn}</h3>
        <p className="text-xs opacity-85 mb-2.5">{d.copyHint}</p>
        <textarea
          ref={areaRef}
          readOnly
          value={tsvText}
          className="w-full h-36 p-2.5 rounded-lg border-[1.5px] font-mono text-[11px] mb-3 resize-none outline-none"
          style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          >
            {d.closeWord}
          </button>
          <button
            type="button"
            onClick={handleManualCopy}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs text-white cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
          >
            Select &amp; Copy
          </button>
        </div>
      </div>
    </div>
  );
};

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  logoUrl: string;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose, logoUrl }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-[430px] rounded-2xl overflow-hidden border-2 shadow-2xl"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <div
          className="p-4 flex items-center gap-3 text-white border-b-2"
          style={{ background: 'linear-gradient(135deg, var(--p), #0f172a)', borderColor: 'var(--bd)' }}
        >
          {logoUrl && (
            <img
              src={logoUrl}
              alt="XDS"
              className="w-11 h-11 rounded-lg bg-white border border-white/40 object-contain shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-display text-base font-extrabold leading-tight">Digital Attendance Book</div>
            <div className="text-xs text-white/85 font-medium mt-0.5">
              X Digital Solution · Created by Pankaj Lohar
            </div>
          </div>
        </div>

        <div className="p-4 max-h-[62vh] overflow-y-auto space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}>
              <span className="block text-[10px] font-bold opacity-75">Developer</span>
              <b className="block text-xs font-extrabold mt-0.5">X Digital Solution</b>
            </div>
            <div className="p-2.5 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}>
              <span className="block text-[10px] font-bold opacity-75">Created By</span>
              <b className="block text-xs font-extrabold mt-0.5">Pankaj Lohar</b>
            </div>
            <div className="p-2.5 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}>
              <span className="block text-[10px] font-bold opacity-75">Record Range</span>
              <b className="block text-xs font-extrabold mt-0.5">Jan 2026 – Dec 2030</b>
            </div>
            <div className="p-2.5 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}>
              <span className="block text-[10px] font-bold opacity-75">Data Architecture</span>
              <b className="block text-xs font-extrabold mt-0.5">Firebase Cloud + Local</b>
            </div>
          </div>

          <div className="p-3 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--c)', borderColor: 'var(--bd)' }}>
            <h4 className="text-xs font-extrabold mb-1">About Application</h4>
            <p className="text-xs leading-relaxed opacity-90">
              Digital Attendance Book is a lightweight, professional daily ledger and workforce attendance utility
              engineered by <strong>X Digital Solution</strong>. It helps contractors, technicians, and skilled workers
              track daily attendance, work sites, wages, travel/petrol allowances, advance payments, and multi-year
              financial summaries (2026–2030) with cloud synchronization, Excel export, PDF printing, and instant
              WhatsApp reporting.
            </p>
          </div>

          <div className="p-3 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--c)', borderColor: 'var(--bd)' }}>
            <h4 className="text-xs font-extrabold mb-1">Privacy Policy &amp; Data Security</h4>
            <p className="text-xs leading-relaxed opacity-90">
              When Cloud Login is enabled, your account credentials and records are securely authenticated and stored
              in your private Google Firebase Firestore user space, inaccessible to other users. In Offline Mode,
              records remain locally inside your device browser. Users retain full ownership of their records and can
              export JSON backups anytime.
            </p>
          </div>

          <div className="p-3 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--c)', borderColor: 'var(--bd)' }}>
            <h4 className="text-xs font-extrabold mb-1">Terms of Use &amp; Legal Disclaimer</h4>
            <p className="text-xs leading-relaxed opacity-90">
              This software is provided &ldquo;as is&rdquo; for personal and business record-keeping assistance. All
              calculations, wages, and entries depend entirely on user input. X Digital Solution and its creator
              (Pankaj Lohar) shall not be held liable for any data loss caused by clearing browser data, device reset,
              accidental deletion, or network outages.
            </p>
          </div>

          <div className="p-3 rounded-lg border-[1.5px]" style={{ backgroundColor: 'var(--c)', borderColor: 'var(--bd)' }}>
            <h4 className="text-xs font-extrabold mb-1.5">Official Support &amp; Contact</h4>
            <a
              href="mailto:x.digital.solution.official@gmail.com"
              className="flex items-center justify-center gap-2 p-2.5 rounded-lg border-[1.5px] text-xs font-bold break-all"
              style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)', color: 'var(--t)' }}
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>x.digital.solution.official@gmail.com</span>
            </a>
          </div>

          <div className="text-center text-[11px] font-bold opacity-75">
            &copy; 2026 X Digital Solution. All Rights Reserved.
          </div>
        </div>

        <div className="p-3 border-t-[1.5px]" style={{ borderColor: 'var(--bd)' }}>
          <button
            type="button"
            onClick={onClose}
            className="w-full h-10 rounded-lg border-[1.5px] font-bold text-xs text-white cursor-pointer"
            style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
