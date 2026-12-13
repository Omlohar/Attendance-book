import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, Mail, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import type { LangDict } from '../i18n';
import type { AttendanceEntry } from '../types';
import { copyTextSafe, getAttDays, todayStr } from '../utils/ledgerHelpers';

interface ConfirmModalProps {
  mode: 'del' | 'exit' | 'reopen-cycle' | null;
  info: string;
  d: LangDict;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ mode, info, d, onCancel, onConfirm }) => {
  if (!mode) return null;

  const title =
    mode === 'del' ? d.delQ : mode === 'reopen-cycle' ? d.cycleReopenQ : d.exitQ;
  const sub =
    mode === 'del' ? info : mode === 'reopen-cycle' ? info : d.exitSub;
  const yesLabel =
    mode === 'del' ? d.yesBtn : mode === 'reopen-cycle' ? d.cycleReopenYes : d.exitYes;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        className="w-full max-w-[330px] rounded-2xl p-5 border-2 text-center shadow-2xl"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <div
          className={`w-11 h-11 mx-auto mb-3 rounded-full flex items-center justify-center border-[1.5px] ${
            mode === 'reopen-cycle'
              ? 'bg-amber-500/15 text-amber-600'
              : 'bg-red-500/15 text-red-600'
          }`}
          style={{ borderColor: 'var(--bd)' }}
        >
          {mode === 'del' ? (
            <Trash2 className="w-5 h-5" />
          ) : mode === 'reopen-cycle' ? (
            <RotateCcw className="w-5 h-5" />
          ) : (
            <LogOut className="w-5 h-5" />
          )}
        </div>
        <h3 className="font-display text-sm font-extrabold mb-1">{title}</h3>
        <p className="text-xs opacity-80 mb-4 font-semibold">{sub}</p>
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
            {yesLabel}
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
              <b className="block text-xs font-extrabold mt-0.5">Encrypted Cloud Sync</b>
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
              Your account credentials and ledger records are securely authenticated and stored privately inside your
              personal cloud account space, inaccessible to other users. Users retain full ownership of their records
              and can export JSON backups anytime.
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

interface CloseCycleModalProps {
  open: boolean;
  d: LangDict;
  activeEntries: AttendanceEntry[];
  workerFilter: string;
  onCancel: () => void;
  onConfirm: (opts: { title: string; scopeWorker: string; carryForward: boolean }) => Promise<void>;
  onShowToast: (msg: string) => void;
}

export const CloseCycleModal: React.FC<CloseCycleModalProps> = ({
  open,
  d,
  activeEntries,
  workerFilter,
  onCancel,
  onConfirm,
  onShowToast,
}) => {
  const [scopeWorker, setScopeWorker] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [carryForward, setCarryForward] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const initialScope = workerFilter !== 'all' ? workerFilter : 'all';
    setScopeWorker(initialScope);
    setCarryForward(false);
    const fDate = todayStr().split('-').reverse().join('-');
    setTitle(
      initialScope !== 'all'
        ? `${initialScope} · ${d.cycleDefaultName} (${fDate})`
        : `${d.cycleDefaultName} (${fDate})`
    );
  }, [open, workerFilter, d.cycleDefaultName]);

  const scopedEntries = useMemo(() => {
    if (scopeWorker === 'all') return activeEntries;
    return activeEntries.filter((e) => (e.workerName || '').trim() === scopeWorker);
  }, [activeEntries, scopeWorker]);

  const summary = useMemo(() => {
    let tE = 0;
    let tU = 0;
    let tA = 0;
    let tK = 0;
    let minDt = '';
    let maxDt = '';
    scopedEntries.forEach((r) => {
      tE += Number(r.earn) || 0;
      tU += Number(r.paid) || 0;
      tK += Number(r.bhada ?? r.petrol) || 0;
      tA += getAttDays(r);
      if (r.date) {
        if (!minDt || r.date < minDt) minDt = r.date;
        if (!maxDt || r.date > maxDt) maxDt = r.date;
      }
    });
    const bal = tE - tU;
    return {
      count: scopedEntries.length,
      earn: tE,
      paid: tU,
      bhada: tK,
      att: Number(tA.toFixed(2)),
      bal,
      balText: bal < 0 ? `-${Math.abs(bal)}` : `${bal}`,
      rangeText:
        minDt && maxDt
          ? minDt === maxDt
            ? minDt.split('-').reverse().join('-')
            : `${minDt.split('-').reverse().join('-')} → ${maxDt.split('-').reverse().join('-')}`
          : '-',
    };
  }, [scopedEntries]);

  if (!open) return null;

  const handleScopeChange = (nextScope: string) => {
    setScopeWorker(nextScope);
    const fDate = todayStr().split('-').reverse().join('-');
    setTitle(
      nextScope !== 'all'
        ? `${nextScope} · ${d.cycleDefaultName} (${fDate})`
        : `${d.cycleDefaultName} (${fDate})`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      onShowToast(d.cycleTitleErr);
      return;
    }
    if (summary.count === 0) {
      onShowToast(d.cycleNoActive);
      return;
    }
    setBusy(true);
    try {
      await onConfirm({ title: cleanTitle, scopeWorker, carryForward });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => !busy && e.target === e.currentTarget && onCancel()}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[380px] rounded-2xl p-4 border-2 shadow-2xl space-y-3"
        style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 border-[1.5px]"
            style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
          >
            <RefreshCw className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-extrabold leading-tight">{d.cycleModalTitle}</h3>
            <p className="text-[11px] opacity-80 leading-snug mt-0.5">{d.cycleModalSub}</p>
          </div>
        </div>

        {workerFilter !== 'all' && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleScopeChange(workerFilter)}
              className="h-8 px-2 rounded-lg border-[1.5px] text-[11px] font-bold truncate cursor-pointer"
              style={{
                borderColor: 'var(--bd)',
                backgroundColor: scopeWorker === workerFilter ? 'var(--p)' : 'var(--d)',
                color: scopeWorker === workerFilter ? '#fff' : 'var(--t)',
              }}
            >
              {d.cycleScopeOne.replace('{name}', workerFilter)}
            </button>
            <button
              type="button"
              onClick={() => handleScopeChange('all')}
              className="h-8 px-2 rounded-lg border-[1.5px] text-[11px] font-bold truncate cursor-pointer"
              style={{
                borderColor: 'var(--bd)',
                backgroundColor: scopeWorker === 'all' ? 'var(--p)' : 'var(--d)',
                color: scopeWorker === 'all' ? '#fff' : 'var(--t)',
              }}
            >
              {d.cycleScopeAll}
            </button>
          </div>
        )}

        <div
          className="rounded-xl p-2.5 border-[1.5px] space-y-1.5 text-xs"
          style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}
        >
          <div className="flex items-center justify-between text-[11px] font-bold opacity-85">
            <span>{summary.rangeText}</span>
            <span>{summary.count} {d.attLbl} ({summary.att} {d.dayUnit})</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center pt-1">
            <div className="rounded-lg py-1 px-1 bg-blue-600/15 border border-blue-600/30">
              <div className="text-[10px] font-bold opacity-80">{d.earn}</div>
              <div className="font-num font-extrabold text-xs" style={{ color: 'var(--ec)' }}>₹{summary.earn}</div>
            </div>
            <div className="rounded-lg py-1 px-1 bg-red-600/15 border border-red-600/30">
              <div className="text-[10px] font-bold opacity-80">{d.paid}</div>
              <div className="font-num font-extrabold text-xs" style={{ color: 'var(--pc)' }}>₹{summary.paid}</div>
            </div>
            <div className="rounded-lg py-1 px-1 bg-emerald-600/15 border border-emerald-600/30">
              <div className="text-[10px] font-bold opacity-80">{d.bal}</div>
              <div className="font-num font-extrabold text-xs">
                {summary.bal < 0 ? `-₹${Math.abs(summary.bal)}` : `₹${summary.bal}`}
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-extrabold mb-1">{d.cycleNameLbl}</label>
          <input
            type="text"
            maxLength={90}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border-[1.5px] text-xs font-bold outline-none"
            style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          />
        </div>

        {summary.bal !== 0 && (
          <label className="flex items-start gap-2 text-xs font-bold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={carryForward}
              onChange={(e) => setCarryForward(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-700 cursor-pointer shrink-0"
            />
            <span className="leading-snug">
              {d.cycleCarryFwd.replace('{amt}', summary.balText)}
            </span>
          </label>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          >
            {d.noBtn}
          </button>
          <button
            type="submit"
            disabled={busy || summary.count === 0}
            className="h-10 rounded-lg border-[1.5px] font-bold text-xs text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
          >
            {d.cycleConfirmBtn}
          </button>
        </div>
      </form>
    </div>
  );
};
