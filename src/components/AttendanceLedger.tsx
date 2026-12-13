import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Fuel,
  History,
  LogOut,
  MessageCircle,
  MinusCircle,
  Pencil,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AttendanceEntry, BackupPayload, LangCode, LedgerCycle, ThemeColor } from '../types';
import { LangData, ThemePalettes } from '../i18n';
import {
  CYCLE_FILTER_KEY,
  MONTH_KEY,
  SAVED_CAT_KEY,
  SAVED_NAME_KEY,
  SAVED_RATE_KEY,
  SAVED_SITE_KEY,
  WORKER_FILTER_KEY,
  YEAR_KEY,
  buildExcelTsv,
  clampDateRange,
  copyTextSafe,
  getAttDays,
  getAttText,
  getMaxDaysInMonth,
  lsGet,
  lsSet,
  nextDayStr,
  openExternalSafely,
  sanitizeFirestoreDate,
  todayStr,
} from '../utils/ledgerHelpers';
import { PWAInstallButton } from './PWAInstallButton';

const DUTY_VALUES = [1, 1.5, 2, 0.5, 0, 0];
const YEARS = ['2026', '2027', '2028', '2029', '2030'];

interface AttendanceLedgerProps {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  theme: ThemeColor;
  onChangeTheme: (theme: ThemeColor) => void;
  logoUrl: string;
  entries: AttendanceEntry[];
  cycles: LedgerCycle[];
  cycleFilter: string;
  setCycleFilter: (c: string) => void;
  suggestedStartDate?: string | null;
  onClearSuggestedStartDate?: () => void;
  workerName: string;
  setWorkerName: (v: string) => void;
  workerSite: string;
  setWorkerSite: (v: string) => void;
  workerRate: string;
  setWorkerRate: (v: string) => void;
  catIdx: number;
  setCatIdx: (idx: number) => void;
  yearFilter: string;
  setYearFilter: (yr: string) => void;
  monthFilter: string;
  setMonthFilter: (mo: string) => void;
  workerFilter: string;
  setWorkerFilter: (w: string) => void;
  onSaveEntry: (entry: AttendanceEntry) => Promise<void>;
  onUpdateEntry: (entry: AttendanceEntry) => Promise<void>;
  onAskDelete: (id: string, info: string) => void;
  onOpenCloseCycle: () => void;
  onAskReopenCycle: (cycleId: string, title: string) => void;
  onImportEntries: (payload: BackupPayload) => Promise<number>;
  onSaveProfileCloud: (name?: string, site?: string, rate?: number, catIdx?: number) => void;
  onOpenAbout: () => void;
  onAskExit: () => void;
  onOpenCopyFallback: (tsv: string) => void;
  onShowToast: (msg: string) => void;
}

export const AttendanceLedger: React.FC<AttendanceLedgerProps> = ({
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  logoUrl,
  entries,
  cycles,
  cycleFilter,
  setCycleFilter,
  suggestedStartDate,
  onClearSuggestedStartDate,
  workerName,
  setWorkerName,
  workerSite,
  setWorkerSite,
  workerRate,
  setWorkerRate,
  catIdx,
  setCatIdx,
  yearFilter,
  setYearFilter,
  monthFilter,
  setMonthFilter,
  workerFilter,
  setWorkerFilter,
  onSaveEntry,
  onUpdateEntry,
  onAskDelete,
  onOpenCloseCycle,
  onAskReopenCycle,
  onImportEntries,
  onSaveProfileCloud,
  onOpenAbout,
  onAskExit,
  onOpenCopyFallback,
  onShowToast,
}) => {
  const d = LangData[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const initialDate = clampDateRange(todayStr());
  const [edY, setEdY] = useState(initialDate.slice(0, 4));
  const [edM, setEdM] = useState(initialDate.slice(5, 7));
  const [edD, setEdD] = useState(initialDate.slice(8, 10));
  const [attIdx, setAttIdx] = useState(0);
  const [extraAmt, setExtraAmt] = useState('');
  const [paidAmt, setPaidAmt] = useState('');
  const [editingEntry, setEditingEntry] = useState<AttendanceEntry | null>(null);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    const closeMenu = () => setThemeMenuOpen(false);
    document.addEventListener('click', closeMenu);
    return () => document.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => {
    if (editingEntry && !entries.some((r) => String(r.id) === String(editingEntry.id))) {
      setEditingEntry(null);
      setExtraAmt('');
      setPaidAmt('');
    }
  }, [entries, editingEntry]);

  useEffect(() => {
    if (suggestedStartDate) {
      const clamped = clampDateRange(suggestedStartDate);
      setEdY(clamped.slice(0, 4));
      setEdM(clamped.slice(5, 7));
      setEdD(clamped.slice(8, 10));
      onClearSuggestedStartDate?.();
    }
  }, [suggestedStartDate, onClearSuggestedStartDate]);

  const activeEntriesCount = useMemo(() => {
    return entries.filter((r) => !r.cycleId || r.cycleId === 'active').length;
  }, [entries]);

  const selectedArchivedCycle = useMemo(() => {
    if (cycleFilter === 'active' || cycleFilter === 'all') return null;
    return cycles.find((c) => c.id === cycleFilter) || null;
  }, [cycles, cycleFilter]);

  const maxDays = getMaxDaysInMonth(Number(edY), Number(edM));
  const clampedDay = String(Math.min(Number(edD) || 1, maxDays)).padStart(2, '0');
  const dayOptions = useMemo(() => {
    const arr: string[] = [];
    for (let i = 1; i <= maxDays; i++) {
      arr.push(String(i).padStart(2, '0'));
    }
    return arr;
  }, [maxDays]);

  const liveDateText = useMemo(() => {
    const locale = lang === 'gu' ? 'gu-IN' : lang === 'en' ? 'en-IN' : 'hi-IN';
    const nowDt = new Date();
    const wk = nowDt.toLocaleDateString(locale, { weekday: 'short' });
    const ddNow = String(nowDt.getDate()).padStart(2, '0');
    const mmNow = d.months[nowDt.getMonth()];
    const yyNow = nowDt.getFullYear();
    return `${wk}, ${ddNow} ${mmNow} ${yyNow}`;
  }, [lang, d.months]);

  const workerNames = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      if (e.workerName && e.workerName.trim()) set.add(e.workerName.trim());
    });
    if (workerName.trim()) set.add(workerName.trim());
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [entries, workerName]);

  const filteredRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = entries.filter((r) => {
      const matchCycle =
        cycleFilter === 'all'
          ? true
          : cycleFilter === 'active'
            ? !r.cycleId || r.cycleId === 'active'
            : r.cycleId === cycleFilter;
      if (!matchCycle) return false;

      const dt = r.date || '';
      const matchYr = yearFilter === 'all' || dt.startsWith(`${yearFilter}-`);
      const matchMo = monthFilter === 'all' || dt.slice(5, 7) === monthFilter;
      const matchWorker =
        workerFilter === 'all' || (r.workerName || '').trim() === workerFilter;
      if (!matchYr || !matchMo || !matchWorker) return false;
      if (!q) return true;
      const fDate = dt ? dt.split('-').reverse().join('-') : '';
      const attTxt = getAttText(r, d).toLowerCase();
      return (
        (r.site || '').toLowerCase().includes(q) ||
        (r.workerName || '').toLowerCase().includes(q) ||
        dt.toLowerCase().includes(q) ||
        fDate.toLowerCase().includes(q) ||
        attTxt.includes(q)
      );
    });
    list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.id).localeCompare(String(b.id)));
    return list;
  }, [entries, cycleFilter, yearFilter, monthFilter, workerFilter, searchText, d]);

  const totals = useMemo(() => {
    let tE = 0;
    let tU = 0;
    let tA = 0;
    let tK = 0;
    filteredRows.forEach((r) => {
      tK += Number(r.bhada ?? r.petrol) || 0;
      tE += Number(r.earn) || 0;
      tU += Number(r.paid) || 0;
      tA += getAttDays(r);
    });
    const bal = tE - tU;
    return {
      earn: tE,
      paid: tU,
      bal,
      balText: bal < 0 ? `-₹${Math.abs(bal)}` : `₹${bal}`,
      petrol: tK,
      att: Number(tA.toFixed(2)),
    };
  }, [filteredRows]);

  const periodText = useMemo(() => {
    if (selectedArchivedCycle) {
      return selectedArchivedCycle.title;
    }
    const yrTxt = yearFilter === 'all' ? d.allYears : yearFilter;
    const moName = monthFilter === 'all' ? '' : d.months[Number(monthFilter) - 1] || '';
    return monthFilter === 'all' ? yrTxt : `${moName} ${yrTxt}`;
  }, [selectedArchivedCycle, yearFilter, monthFilter, d]);

  const currentThemeName = useMemo(() => {
    return d.themes.find(([hex]) => hex === theme)?.[1] || d.themes[0][1];
  }, [d.themes, theme]);

  const handleSave = async () => {
    const n = workerName.trim();
    if (!n) {
      onShowToast(d.nameErr);
      nameInputRef.current?.focus();
      return;
    }

    const enteredDate = `${edY}-${edM}-${clampedDay}`;
    const s = workerSite.trim();
    const attText = d.atts[attIdx] || d.atts[0];
    const r = Math.max(0, Number(workerRate) || 0);
    const a = DUTY_VALUES[attIdx] ?? 0;
    const e = Math.round(Math.max(0, Number(extraAmt) || 0));
    const p = Math.round(Math.max(0, Number(paidAmt) || 0));
    const tot = Math.round(r * a + e);

    lsSet(SAVED_NAME_KEY, n);
    if (s) lsSet(SAVED_SITE_KEY, s);
    if (r > 0) lsSet(SAVED_RATE_KEY, r);
    lsSet(SAVED_CAT_KEY, catIdx);

    const uid = editingEntry ? editingEntry.id : `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const entryObj: AttendanceEntry = {
      id: uid,
      ownerId: editingEntry?.ownerId,
      date: enteredDate,
      workerName: n,
      site: s || '-',
      name: attText,
      att: a,
      attIdx,
      rate: r,
      bhada: e,
      earn: tot,
      paid: p,
      cycleId: editingEntry ? editingEntry.cycleId : 'active',
    };

    if (editingEntry) {
      await onUpdateEntry(entryObj);
      setEditingEntry(null);
    } else {
      await onSaveEntry(entryObj);
      if (cycleFilter !== 'active') {
        setCycleFilter('active');
        lsSet(CYCLE_FILTER_KEY, 'active');
      }
    }
    onSaveProfileCloud(n, s, r, catIdx);

    setExtraAmt('');
    setPaidAmt('');

    const entryYr = enteredDate.slice(0, 4);
    const entryMo = enteredDate.slice(5, 7);
    if (yearFilter !== 'all' && entryYr !== yearFilter) {
      const nextYr = YEARS.includes(entryYr) ? entryYr : 'all';
      setYearFilter(nextYr);
      lsSet(YEAR_KEY, nextYr);
    }
    if (monthFilter !== 'all' && entryMo !== monthFilter) {
      setMonthFilter(entryMo);
      lsSet(MONTH_KEY, entryMo);
    }

    if (!editingEntry) {
      const today = todayStr();
      const maxAllowed = today <= '2030-12-31' ? today : '2030-12-31';
      if (enteredDate < maxAllowed) {
        const nxt = nextDayStr(enteredDate);
        const target = nxt <= maxAllowed ? nxt : maxAllowed;
        const clamped = clampDateRange(target);
        setEdY(clamped.slice(0, 4));
        setEdM(clamped.slice(5, 7));
        setEdD(clamped.slice(8, 10));
      }
      onShowToast(d.success);
    } else {
      onShowToast(d.updated);
    }
  };

  const handleStartEdit = (r: AttendanceEntry) => {
    setEditingEntry(r);
    const clamped = clampDateRange(r.date || todayStr());
    setEdY(clamped.slice(0, 4));
    setEdM(clamped.slice(5, 7));
    setEdD(clamped.slice(8, 10));
    if (r.workerName && r.workerName.trim()) {
      setWorkerName(r.workerName.trim());
    }
    setWorkerSite(r.site && r.site !== '-' ? r.site : '');
    const resolvedIdx =
      typeof r.attIdx === 'number' && r.attIdx >= 0 && r.attIdx <= 5
        ? r.attIdx
        : Math.max(0, DUTY_VALUES.indexOf(Number(r.att) || 0));
    setAttIdx(resolvedIdx);
    const kVal = Number(r.bhada ?? r.petrol) || 0;
    if (typeof r.rate === 'number' && r.rate > 0) {
      setWorkerRate(String(r.rate));
    } else if ((Number(r.att) || 0) > 0) {
      const inferred = Math.round(Math.max(0, (Number(r.earn) || 0) - kVal) / Number(r.att));
      if (inferred > 0) setWorkerRate(String(inferred));
    }
    setExtraAmt(kVal > 0 ? String(kVal) : '');
    setPaidAmt((Number(r.paid) || 0) > 0 ? String(r.paid) : '');
  };

  const handleCancelEdit = () => {
    setEditingEntry(null);
    setExtraAmt('');
    setPaidAmt('');
  };

  const handleShareWhatsApp = () => {
    const name = workerFilter !== 'all' ? workerFilter : workerName.trim() || '-';
    const site = workerSite.trim() || '-';
    const cat = d.cats[catIdx] || d.cats[0];
    const text = `*${d.title} (${periodText})*\n*${d.nameLbl}:* ${name} (${cat})\n*${d.siteLbl}:* ${site}\n*${d.attLbl}:* ${totals.att} ${d.dayUnit}\n*${d.petrolWa}:* ₹${totals.petrol}\n*${d.earn}:* ₹${totals.earn}\n*${d.paid}:* ₹${totals.paid}\n*${d.bal}:* ${totals.balText}`;
    openExternalSafely(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`);
  };

  const handleCopyExcel = async () => {
    if (!filteredRows.length) {
      onShowToast(d.noData);
      return;
    }
    const tsv = buildExcelTsv(
      filteredRows,
      d,
      periodText,
      workerFilter !== 'all' ? workerFilter : workerName.trim(),
      d.cats[catIdx] || d.cats[0]
    );
    const ok = await copyTextSafe(tsv);
    if (ok) {
      onShowToast(d.excelCopied);
    } else {
      onOpenCopyFallback(tsv);
    }
  };

  const handleSavePdf = () => {
    if (!filteredRows.length) {
      onShowToast(d.noData);
      return;
    }
    if (typeof window.print !== 'function') {
      onShowToast(d.pdfErr);
      return;
    }
    onShowToast(d.pdfToast);
    setTimeout(() => {
      try {
        window.print();
      } catch {
        onShowToast(d.pdfErr);
      }
    }, 150);
  };

  const handleExportBackup = () => {
    const payload: BackupPayload = {
      data: entries,
      cycles,
      name: lsGet(SAVED_NAME_KEY) || workerName || '',
      site: lsGet(SAVED_SITE_KEY) || workerSite || '',
      rate: lsGet(SAVED_RATE_KEY) || workerRate || '',
      catIdx: lsGet(SAVED_CAT_KEY) || String(catIdx),
    };
    const fToday = todayStr().split('-').reverse().join('-');
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digital-attendance-book-backup-${fToday}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleImportBackup = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '')) as BackupPayload;
        if (!parsed || !Array.isArray(parsed.data)) throw new Error('Invalid');
        const totalAfter = await onImportEntries(parsed);
        const importedMatchesFilter = parsed.data.some((x) => {
          if (!x || typeof x !== 'object' || !x.date) return false;
          const dt = sanitizeFirestoreDate(String(x.date));
          const mYr = yearFilter === 'all' || dt.startsWith(`${yearFilter}-`);
          const mMo = monthFilter === 'all' || dt.slice(5, 7) === monthFilter;
          return mYr && mMo;
        });
        if (totalAfter > 0 && !importedMatchesFilter && filteredRows.length === 0) {
          setYearFilter('all');
          setMonthFilter('all');
          lsSet(YEAR_KEY, 'all');
          lsSet(MONTH_KEY, 'all');
        }
        onShowToast(d.bkDone);
      } catch {
        onShowToast(d.bkErr);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="h-dvh overflow-hidden flex flex-col max-w-5xl mx-auto shadow-xl border-2"
      style={{ backgroundColor: 'var(--c)', color: 'var(--t)', borderColor: 'var(--bd)' }}
    >
      {/* Header */}
      <header
        className="px-3 py-1.5 text-white border-b-2 shadow-sm shrink-0"
        style={{
          background: 'linear-gradient(155deg, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0.22) 100%), var(--p)',
          borderColor: 'var(--bd)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {logoUrl && (
              <img
                src={logoUrl}
                alt="XDS"
                className="w-8 h-8 rounded-lg border border-white/40 bg-white object-contain shrink-0 shadow"
              />
            )}
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-extrabold leading-tight truncate">{d.title}</h1>
              <div className="text-[10px] text-white/85 font-medium truncate">
                {d.tagline} · {liveDateText}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <PWAInstallButton
              compact
              label={d.installApp}
              iosTitle={d.iosTitle}
              iosSteps={d.iosSteps}
              closeLabel={d.closeWord}
            />
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setThemeMenuOpen((prev) => !prev)}
                className="h-7 px-2 rounded-lg border-[1.5px] bg-white/15 hover:bg-white/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                style={{ borderColor: 'var(--bd)' }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
                  style={{ backgroundColor: ThemePalettes[theme]?.p || '#054d44' }}
                />
                <span>{currentThemeName}</span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </button>

              {themeMenuOpen && (
                <div
                  className="absolute right-0 mt-1 w-36 rounded-xl border-[1.5px] shadow-xl overflow-hidden z-40"
                  style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
                >
                  {d.themes.map(([hex, label]) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        onChangeTheme(hex);
                        setThemeMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs font-bold flex items-center gap-2.5 border-b last:border-b-0 cursor-pointer hover:opacity-85"
                      style={{
                        borderColor: 'var(--bd)',
                        backgroundColor: theme === hex ? 'var(--d)' : 'transparent',
                      }}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <select
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as LangCode)}
              aria-label="Language"
              className="h-7 px-1.5 rounded-lg border-[1.5px] bg-white/15 text-white text-[11px] font-bold cursor-pointer"
              style={{ borderColor: 'var(--bd)' }}
            >
              <option value="hi" className="text-slate-900 bg-white">
                हिन्दी
              </option>
              <option value="gu" className="text-slate-900 bg-white">
                ગુજરાતી
              </option>
              <option value="en" className="text-slate-900 bg-white">
                English
              </option>
            </select>
          </div>
        </div>
      </header>

      {/* Top Summary Strip: Cycle & Filter Bars + 5 Colored KPI Containers */}
      <div className="shrink-0 px-2 sm:px-3 pt-1.5 space-y-1">
        {/* Amavas / Settlement Cycle Bar */}
        <div
          className="flex items-center justify-between gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg border-[1.5px]"
          style={{ backgroundColor: 'var(--in)', borderColor: 'var(--bd)' }}
        >
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <History className="w-3.5 h-3.5 shrink-0 opacity-85" />
            <span className="text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap shrink-0">
              {d.cycleLbl}
            </span>
            <select
              value={cycleFilter}
              onChange={(e) => {
                const val = e.target.value;
                setCycleFilter(val);
                lsSet(CYCLE_FILTER_KEY, val);
                if (val !== 'active') {
                  setMonthFilter('all');
                  lsSet(MONTH_KEY, 'all');
                  setYearFilter('all');
                  lsSet(YEAR_KEY, 'all');
                }
              }}
              aria-label={d.cycleLbl}
              className="h-7 px-1.5 rounded-md border-[1.5px] text-[10.5px] sm:text-[11px] font-bold cursor-pointer min-w-0 flex-1 max-w-[230px] truncate"
              style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              <option value="active">{d.activeCycle}</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
              {cycles.length > 0 && <option value="all">{d.allCycles}</option>}
            </select>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {selectedArchivedCycle && (
              <button
                type="button"
                onClick={() => onAskReopenCycle(selectedArchivedCycle.id, selectedArchivedCycle.title)}
                title={d.cycleReopenBtn}
                className="h-7 px-2 rounded-md border-[1.5px] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap bg-amber-500/15 hover:bg-amber-500/25"
                style={{ color: 'var(--t)', borderColor: 'var(--bd)' }}
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span className="hidden sm:inline">{d.cycleReopenBtn}</span>
              </button>
            )}
            {cycleFilter !== 'active' ? (
              <button
                type="button"
                onClick={() => {
                  setCycleFilter('active');
                  lsSet(CYCLE_FILTER_KEY, 'active');
                }}
                className="h-7 px-2 rounded-md border-[1.5px] text-[10.5px] font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-sm"
                style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
              >
                <span>{d.cycleBackActive}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (activeEntriesCount === 0) {
                    onShowToast(d.cycleNoActive);
                    return;
                  }
                  onOpenCloseCycle();
                }}
                className="h-7 px-2 sm:px-2.5 rounded-md border-[1.5px] text-[10.5px] sm:text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-sm active:scale-[0.98] transition-transform"
                style={{
                  background: 'linear-gradient(135deg, var(--p), #0f766e)',
                  borderColor: 'var(--bd)',
                }}
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span>{d.newCycleBtn}</span>
              </button>
            )}
          </div>
        </div>

        <div
          className="flex items-center justify-between gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg border-[1.5px]"
          style={{ backgroundColor: 'var(--d)', borderColor: 'var(--bd)' }}
        >
          <div className="flex items-center gap-1 text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap shrink-0">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{d.yearLbl}</span>
          </div>
          <div className="flex items-center gap-1 min-w-0 flex-1 justify-end">
            <select
              value={workerFilter}
              onChange={(e) => {
                const val = e.target.value;
                setWorkerFilter(val);
                lsSet(WORKER_FILTER_KEY, val);
                if (val !== 'all' && !editingEntry) {
                  setWorkerName(val);
                  lsSet(SAVED_NAME_KEY, val);
                  const latestMatch = [...entries].reverse().find((it) => (it.workerName || '').trim() === val && it.rate);
                  if (latestMatch?.rate) {
                    setWorkerRate(String(latestMatch.rate));
                    lsSet(SAVED_RATE_KEY, latestMatch.rate);
                  }
                }
              }}
              aria-label="Filter Worker"
              className="h-7 px-1 rounded-md border-[1.5px] text-[10.5px] sm:text-[11px] font-bold cursor-pointer min-w-0 max-w-[82px] sm:max-w-[130px] truncate"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              <option value="all">{d.allWorkers}</option>
              {workerNames.map((wName) => (
                <option key={wName} value={wName}>
                  {wName}
                </option>
              ))}
            </select>
            <select
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                lsSet(MONTH_KEY, e.target.value);
              }}
              aria-label="Filter Month"
              className="h-7 px-1 rounded-md border-[1.5px] text-[10.5px] sm:text-[11px] font-bold cursor-pointer min-w-0 max-w-[92px] sm:max-w-none truncate"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              <option value="all">{d.allMonths}</option>
              {d.months.map((mName, idx) => {
                const val = String(idx + 1).padStart(2, '0');
                return (
                  <option key={val} value={val}>
                    {val} - {mName}
                  </option>
                );
              })}
            </select>
            <select
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value);
                lsSet(YEAR_KEY, e.target.value);
              }}
              aria-label="Filter Year"
              className="h-7 px-1 rounded-md border-[1.5px] text-[10.5px] sm:text-[11px] font-bold cursor-pointer tabular-nums shrink-0"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
              <option value="all">{d.allYears}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1">
          <div
            className="rounded-lg py-1.5 px-1 text-center text-white shadow-sm border-[1.5px]"
            style={{ background: 'linear-gradient(145deg,#2563eb,#1e3a8a)', borderColor: 'var(--bd)' }}
          >
            <div className="flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold opacity-95 whitespace-nowrap">
              <PlusCircle className="w-2.5 h-2.5 shrink-0" />
              <span>{d.earn}</span>
            </div>
            <div className="font-num text-[11px] sm:text-sm font-extrabold mt-0.5 truncate">₹{totals.earn}</div>
          </div>
          <div
            className="rounded-lg py-1.5 px-1 text-center text-white shadow-sm border-[1.5px]"
            style={{ background: 'linear-gradient(145deg,#dc2626,#991b1b)', borderColor: 'var(--bd)' }}
          >
            <div className="flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold opacity-95 whitespace-nowrap">
              <MinusCircle className="w-2.5 h-2.5 shrink-0" />
              <span>{d.paid}</span>
            </div>
            <div className="font-num text-[11px] sm:text-sm font-extrabold mt-0.5 truncate">₹{totals.paid}</div>
          </div>
          <div
            className="rounded-lg py-1.5 px-1 text-center text-white shadow-sm border-[1.5px]"
            style={{ background: 'linear-gradient(145deg,#059669,#065f46)', borderColor: 'var(--bd)' }}
          >
            <div className="flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold opacity-95 whitespace-nowrap">
              <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
              <span>{d.bal}</span>
            </div>
            <div className="font-num text-[11px] sm:text-sm font-extrabold mt-0.5 truncate">{totals.balText}</div>
          </div>
          <div
            className="rounded-lg py-1.5 px-1 text-center text-white shadow-sm border-[1.5px]"
            style={{ background: 'linear-gradient(145deg,#d97706,#b45309)', borderColor: 'var(--bd)' }}
          >
            <div className="flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold opacity-95 whitespace-nowrap">
              <Fuel className="w-2.5 h-2.5 shrink-0" />
              <span>{d.petrolLbl}</span>
            </div>
            <div className="font-num text-[11px] sm:text-sm font-extrabold mt-0.5 truncate">₹{totals.petrol}</div>
          </div>
          <div
            className="rounded-lg py-1.5 px-1 text-center text-white shadow-sm border-[1.5px]"
            style={{ background: 'linear-gradient(145deg,#7c3aed,#5b21b6)', borderColor: 'var(--bd)' }}
          >
            <div className="flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold opacity-95 whitespace-nowrap">
              <Calendar className="w-2.5 h-2.5 shrink-0" />
              <span>{d.attLbl}</span>
            </div>
            <div className="font-num text-[11px] sm:text-sm font-extrabold mt-0.5 truncate">
              {totals.att} {d.dayUnit}
            </div>
          </div>
        </div>
      </div>

      {/* Main Responsive Workspace (locked inside viewport, no outer scroll) */}
      <main className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-3 p-2 sm:p-3 overflow-hidden">
        {/* Left Column on Desktop / Top on Mobile: Compact Entry Form */}
        <section className="lg:col-span-5 shrink-0 space-y-1.5 mb-2 lg:mb-0">
          {/* Date Selector Row */}
          <div className="grid grid-cols-12 gap-1.5">
            <select
              value={clampedDay}
              onChange={(e) => setEdD(e.target.value)}
              aria-label="Day"
              className="col-span-3 h-8 px-1.5 rounded-lg border-[1.5px] text-xs font-bold outline-none tabular-nums"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              {dayOptions.map((dd) => (
                <option key={dd} value={dd}>
                  {dd}
                </option>
              ))}
            </select>
            <select
              value={edM}
              onChange={(e) => setEdM(e.target.value)}
              aria-label="Month"
              className="col-span-5 h-8 px-1.5 rounded-lg border-[1.5px] text-xs font-bold outline-none"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              {d.months.map((mName, idx) => {
                const val = String(idx + 1).padStart(2, '0');
                return (
                  <option key={val} value={val}>
                    {val} - {mName}
                  </option>
                );
              })}
            </select>
            <select
              value={edY}
              onChange={(e) => setEdY(e.target.value)}
              aria-label="Year"
              className="col-span-4 h-8 px-1.5 rounded-lg border-[1.5px] text-xs font-bold outline-none tabular-nums"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <input
              ref={nameInputRef}
              type="text"
              list="workerNamesList"
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value)}
              placeholder={d.name}
              className="h-8 px-2 rounded-lg border-[1.5px] text-xs font-semibold outline-none"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
            <datalist id="workerNamesList">
              {workerNames.map((wName) => (
                <option key={wName} value={wName} />
              ))}
            </datalist>
            <input
              type="text"
              value={workerSite}
              onChange={(e) => setWorkerSite(e.target.value)}
              placeholder={d.sitePh}
              className="h-8 px-2 rounded-lg border-[1.5px] text-xs font-semibold outline-none"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={catIdx}
              onChange={(e) => {
                const idx = Number(e.target.value) || 0;
                setCatIdx(idx);
                lsSet(SAVED_CAT_KEY, idx);
                onSaveProfileCloud(workerName, workerSite, Number(workerRate) || 0, idx);
              }}
              aria-label="Category"
              className="h-8 px-2 rounded-lg border-[1.5px] text-xs font-semibold outline-none"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              {d.cats.map((c, idx) => (
                <option key={c} value={idx}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              value={workerRate}
              onChange={(e) => setWorkerRate(e.target.value)}
              placeholder={d.rate}
              className="h-8 px-2 rounded-lg border-[1.5px] text-xs font-semibold outline-none tabular-nums"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={attIdx}
              onChange={(e) => setAttIdx(Number(e.target.value) || 0)}
              aria-label="Attendance"
              className="h-8 px-1.5 rounded-lg border-[1.5px] text-xs font-semibold outline-none"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              {d.atts.map((a, idx) => (
                <option key={a} value={idx}>
                  {a}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              value={extraAmt}
              onChange={(e) => setExtraAmt(e.target.value)}
              placeholder={d.extra}
              className="h-8 px-2 rounded-lg border-[1.5px] text-xs font-semibold outline-none tabular-nums"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
            <input
              type="number"
              min="0"
              value={paidAmt}
              onChange={(e) => setPaidAmt(e.target.value)}
              placeholder={d.upad}
              className="h-8 px-2 rounded-lg border-[1.5px] text-xs font-semibold outline-none tabular-nums"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-2.5 rounded-lg border-[1.5px] font-bold text-xs text-white flex items-center justify-center gap-1.5 shadow cursor-pointer active:scale-[0.98] transition-transform whitespace-nowrap"
              style={{ backgroundColor: editingEntry ? '#d97706' : 'var(--p)', borderColor: 'var(--bd)' }}
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>{editingEntry ? d.update : d.save}</span>
            </button>
            {editingEntry ? (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="h-9 px-2.5 rounded-lg border-[1.5px] font-bold text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer active:scale-[0.98] transition-transform whitespace-nowrap"
                style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>{d.cancelEdit}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="h-9 px-2.5 rounded-lg border-[1.5px] font-bold text-xs text-white flex items-center justify-center gap-1.5 shadow cursor-pointer active:scale-[0.98] transition-transform whitespace-nowrap"
                style={{ backgroundColor: '#25d366', borderColor: 'var(--bd)' }}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{d.share}</span>
              </button>
            )}
          </div>
        </section>

        {/* Right Column on Desktop / Bottom on Mobile: Search + Internal-Scroll Ledger Table */}
        <section className="lg:col-span-7 flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="relative mb-1.5 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-65 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={d.searchPh}
              aria-label={d.searchPh}
              className="w-full h-7 pl-8 pr-7 rounded-lg border-[1.5px] text-xs font-semibold outline-none"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                aria-label={d.closeWord}
                className="absolute right-2 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Ledger Table (only this container scrolls internally when rows exceed space) */}
          <div
            className="flex-1 min-h-[110px] overflow-auto rounded-lg border-[1.5px]"
            style={{ backgroundColor: 'var(--in)', borderColor: 'var(--bd)' }}
          >
            <table className="w-full border-collapse text-[10.5px] sm:text-xs">
              <thead>
                <tr
                  className="sticky top-0 z-10 text-left border-b-[1.5px]"
                  style={{ backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }}
                >
                  <th className="py-1.5 px-1.5 font-bold whitespace-nowrap">{d.head[0]}</th>
                  <th className="py-1.5 px-1 font-bold whitespace-nowrap">{d.head[1]}</th>
                  <th className="py-1.5 px-1 font-bold whitespace-nowrap">{d.head[2]}</th>
                  <th className="py-1.5 px-1 font-bold whitespace-nowrap">{d.head[3]}</th>
                  <th className="py-1.5 px-1 font-bold whitespace-nowrap">{d.head[4]}</th>
                  <th className="py-1.5 px-1 font-bold whitespace-nowrap">{d.head[5]}</th>
                  <th className="py-1.5 px-1.5 font-bold text-center whitespace-nowrap">{d.editWord} / {d.head[6]}</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-xs font-semibold opacity-70">
                      {d.noData}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((r) => {
                    const kVal = Number(r.bhada ?? r.petrol) || 0;
                    const eVal = Number(r.earn) || 0;
                    const pVal = Number(r.paid) || 0;
                    const fDate = r.date ? r.date.split('-').reverse().join('-') : '-';
                    const attTxt = getAttText(r, d);
                    const infoSummary = `${fDate} · ${attTxt} · ₹${eVal}`;
                    const isEditing = editingEntry?.id === r.id;
                    return (
                      <tr
                        key={r.id}
                        className="border-b"
                        style={{
                          borderColor: 'var(--bd)',
                          backgroundColor: isEditing ? 'var(--d)' : 'transparent',
                        }}
                      >
                        <td className="py-1.5 px-1.5 whitespace-nowrap font-num text-[10px]">{fDate}</td>
                        <td className="py-1.5 px-1 break-words">
                          <span>{r.site || '-'}</span>
                          {workerFilter === 'all' && r.workerName && workerNames.length > 1 && (
                            <span className="block text-[9.5px] opacity-75 font-semibold truncate">
                              {r.workerName}
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 px-1 whitespace-nowrap">{attTxt}</td>
                        <td className="py-1.5 px-1 whitespace-nowrap font-num font-bold opacity-90">₹{kVal}</td>
                        <td
                          className="py-1.5 px-1 whitespace-nowrap font-num font-bold"
                          style={{ color: 'var(--ec)' }}
                        >
                          ₹{eVal}
                        </td>
                        <td
                          className="py-1.5 px-1 whitespace-nowrap font-num font-bold"
                          style={{ color: 'var(--pc)' }}
                        >
                          ₹{pVal}
                        </td>
                        <td className="py-1 px-1 text-center">
                          <div className="inline-flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(r)}
                              aria-label={d.editWord}
                              className="inline-flex items-center justify-center w-6 h-6 rounded border-[1.5px] bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 cursor-pointer"
                              style={{ borderColor: 'var(--bd)' }}
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAskDelete(r.id, infoSummary)}
                              aria-label={d.head[6]}
                              className="inline-flex items-center justify-center w-6 h-6 rounded border-[1.5px] bg-red-500/10 hover:bg-red-500/20 text-red-600 cursor-pointer"
                              style={{ borderColor: 'var(--bd)' }}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Compact Single-Screen Bottom Toolbar */}
      <footer className="shrink-0 border-t-[1.5px]" style={{ borderColor: 'var(--bd)', backgroundColor: 'var(--d)' }}>
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
          <button
            type="button"
            onClick={handleCopyExcel}
            className="h-7 px-1 rounded-md border-[1.5px] font-bold text-[10px] sm:text-xs text-white bg-green-700 hover:bg-green-800 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate"
            style={{ borderColor: 'var(--bd)' }}
          >
            <FileSpreadsheet className="w-3 h-3 shrink-0" />
            <span className="truncate">{d.excelBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleSavePdf}
            className="h-7 px-1 rounded-md border-[1.5px] font-bold text-[10px] sm:text-xs text-white bg-sky-700 hover:bg-sky-800 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate"
            style={{ borderColor: 'var(--bd)' }}
          >
            <FileText className="w-3 h-3 shrink-0" />
            <span className="truncate">{d.pdfBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleExportBackup}
            className="h-7 px-1 rounded-md border-[1.5px] font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate"
            style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          >
            <Download className="w-3 h-3 shrink-0" />
            <span className="truncate">{d.bkSave}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-7 px-1 rounded-md border-[1.5px] font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate"
            style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
          >
            <Upload className="w-3 h-3 shrink-0" />
            <span className="truncate">{d.bkLoad}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportBackup}
          />
        </div>

        <div
          className="px-2 py-1.5 flex items-center justify-between gap-2 border-t-[1.5px]"
          style={{ backgroundColor: 'var(--c)', borderColor: 'var(--bd)' }}
        >
          <div className="flex items-center gap-2 text-[10.5px] min-w-0">
            <button
              type="button"
              onClick={onOpenAbout}
              className="font-extrabold underline cursor-pointer shrink-0"
            >
              About
            </button>
            <span aria-hidden="true">·</span>
            <a
              href="mailto:x.digital.solution.official@gmail.com"
              className="font-bold opacity-85 hover:underline truncate"
            >
              x.digital.solution.official@gmail.com
            </a>
          </div>
          <button
            type="button"
            onClick={onAskExit}
            className="h-8 px-3 rounded-lg border-[1.5px] font-bold text-xs text-white flex items-center justify-center gap-1.5 shadow cursor-pointer whitespace-nowrap shrink-0"
            style={{ background: 'linear-gradient(145deg, #ef4444, #b91c1c)', borderColor: 'var(--bd)' }}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{d.exitBtn}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
