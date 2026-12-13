import type { AttendanceEntry } from '../types';
import type { LangDict } from '../i18n';

export const MASTER_CODE = '6359190330p';
export const PASS_KEY = 'p_diary_pass_v4';
export const PASS_HASH_KEY = 'p_diary_pass_hash_v5';
export const PASS_SALT_KEY = 'p_diary_pass_salt_v5';
export const REQ_KEY = 'p_diary_req_v4';
export const DATA_KEY = 'p_diary_data_v4';
export const LAST_UID_KEY = 'p_diary_last_uid';
export const SAVED_NAME_KEY = 'p_diary_saved_name';
export const SAVED_SITE_KEY = 'p_diary_saved_site';
export const SAVED_RATE_KEY = 'p_diary_saved_rate';
export const SAVED_CAT_KEY = 'p_diary_saved_cat';
export const WORKER_FILTER_KEY = 'p_diary_worker_filter_v5';
export const THEME_KEY = 'p_diary_theme_v4';
export const LANG_KEY = 'p_diary_lang_v4';
export const YEAR_KEY = 'p_diary_year_v4';
export const MONTH_KEY = 'p_diary_month_v4';
export const CYCLES_KEY = 'p_diary_cycles_v6';
export const CYCLE_FILTER_KEY = 'p_diary_cycle_filter_v6';
export const APP_UNLOCKED_KEY = 'p_diary_unlocked_v5';
export const AUTH_MODE_KEY = 'p_diary_auth_mode_v5';

const MEM_STORE: Record<string, string> = {};

export function lsGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return k in MEM_STORE ? MEM_STORE[k] : null;
  }
}

export function lsSet(k: string, v: string | number): void {
  const s = String(v);
  MEM_STORE[k] = s;
  try {
    localStorage.setItem(k, s);
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function lsDel(k: string): void {
  delete MEM_STORE[k];
  try {
    localStorage.removeItem(k);
  } catch {
    // Ignore
  }
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest if subtle crypto unavailable on non-HTTPS localhost
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function hasSavedPin(uid: string): boolean {
  if (!uid) return false;
  return Boolean(lsGet(`p_diary_pin_hash_${uid}`) && lsGet(`p_diary_pin_salt_${uid}`));
}

export async function savePinHash(uid: string, pin: string): Promise<void> {
  if (!uid) return;
  const salt = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const hash = await sha256Hex(`${uid}:${salt}:${pin}`);
  lsSet(`p_diary_pin_salt_${uid}`, salt);
  lsSet(`p_diary_pin_hash_${uid}`, hash);
}

export async function verifyPin(uid: string, pin: string): Promise<boolean> {
  if (!uid) return false;
  const savedHash = lsGet(`p_diary_pin_hash_${uid}`);
  const savedSalt = lsGet(`p_diary_pin_salt_${uid}`);
  if (!savedHash || !savedSalt) return false;
  const computed = await sha256Hex(`${uid}:${savedSalt}:${pin}`);
  return computed === savedHash;
}

export function clearSavedPin(uid: string): void {
  if (!uid) return;
  lsDel(`p_diary_pin_hash_${uid}`);
  lsDel(`p_diary_pin_salt_${uid}`);
}

export function safeGetStoredData(): AttendanceEntry[] {
  try {
    const raw = JSON.parse(lsGet(DATA_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r): r is AttendanceEntry => Boolean(r && typeof r === 'object'))
      .map((r, idx) => ({
        ...r,
        id: r.id ? String(r.id) : `${Date.now()}_${idx}`,
        date: String(r.date || ''),
        workerName: r.workerName ? String(r.workerName) : undefined,
        site: String(r.site || '-'),
        name: String(r.name || ''),
        att: Number(r.att) || 0,
        rate: typeof r.rate === 'number' ? r.rate : undefined,
        bhada: Number(r.bhada ?? r.petrol) || 0,
        earn: Number(r.earn) || 0,
        paid: Number(r.paid) || 0,
        cycleId: r.cycleId ? String(r.cycleId) : undefined,
      }));
  } catch {
    return [];
  }
}

export function safeGetStoredCycles(): import('../types').LedgerCycle[] {
  try {
    const raw = JSON.parse(lsGet(CYCLES_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((c) => Boolean(c && typeof c === 'object' && c.id && c.title))
      .map((c) => ({
        id: String(c.id),
        ownerId: c.ownerId ? String(c.ownerId) : undefined,
        title: String(c.title),
        closedDate: String(c.closedDate || ''),
        startDate: c.startDate ? String(c.startDate) : undefined,
        endDate: c.endDate ? String(c.endDate) : undefined,
        workerScope: c.workerScope ? String(c.workerScope) : undefined,
        entryCount: Math.round(Number(c.entryCount) || 0),
        totalAtt: Number(c.totalAtt) || 0,
        totalBhada: Number(c.totalBhada) || 0,
        totalEarn: Number(c.totalEarn) || 0,
        totalPaid: Number(c.totalPaid) || 0,
        closedAtMs: typeof c.closedAtMs === 'number' ? c.closedAtMs : undefined,
      }));
  } catch {
    return [];
  }
}

export function todayStr(): string {
  const dt = new Date();
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function clampDateRange(dateStr?: string): string {
  let s = dateStr || todayStr();
  if (s < '2026-01-01') s = '2026-01-01';
  if (s > '2030-12-31') s = '2030-12-31';
  return s;
}

export function nextDayStr(dateStr: string): string {
  if (!dateStr) return todayStr();
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getMaxDaysInMonth(year: number, month: number): number {
  return new Date(year || 2026, month || 1, 0).getDate();
}

export function sanitizeFirestoreId(rawId: unknown, fallback: string): string {
  const cleaned = String(rawId ?? '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 128);
  return cleaned || fallback;
}

export function sanitizeFirestoreDate(raw?: string): string {
  const str = String(raw || '').trim();
  let y = 0;
  let m = 0;
  let d = 0;

  const ymd = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (ymd) {
    y = Number(ymd[1]);
    m = Number(ymd[2]);
    d = Number(ymd[3]);
  } else if (dmy) {
    d = Number(dmy[1]);
    m = Number(dmy[2]);
    y = Number(dmy[3]);
  } else {
    return clampDateRange(todayStr());
  }

  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return clampDateRange(todayStr());
  }
  const safeY = Math.min(2039, Math.max(2020, Math.round(y)));
  const safeM = Math.min(12, Math.max(1, Math.round(m)));
  const maxD = getMaxDaysInMonth(safeY, safeM);
  const safeD = Math.min(maxD, Math.max(1, Math.round(d)));

  return `${safeY}-${String(safeM).padStart(2, '0')}-${String(safeD).padStart(2, '0')}`;
}

export function getAttDays(r: AttendanceEntry): number {
  if (typeof r.att === 'number' && !Number.isNaN(r.att)) return r.att;
  const txt = String(r.name || '');
  if (txt.includes('1.5') || txt.includes('૧.૫')) return 1.5;
  if (txt.includes('0.5') || txt.includes('૦.૫')) return 0.5;
  if (txt.includes('2') || txt.includes('૨')) return 2;
  if (txt.includes('1') || txt.includes('૧')) return 1;
  return 0;
}

export function getAttText(r: AttendanceEntry, d: LangDict): string {
  if (typeof r.attIdx === 'number' && !Number.isNaN(r.attIdx) && d.atts[r.attIdx]) {
    return d.atts[r.attIdx];
  }
  const txt = String(r.name || '');
  if (txt.includes('अमावस') || txt.includes('અમાસ') || txt.toLowerCase().includes('amavas')) {
    return d.atts[5];
  }
  if (typeof r.att === 'number' && !Number.isNaN(r.att)) {
    const vls = [1, 1.5, 2, 0.5, 0];
    const idx = vls.indexOf(r.att);
    if (idx !== -1 && d.atts[idx]) return d.atts[idx];
  }
  return r.name || '-';
}

export function openExternalSafely(url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function buildExcelTsv(
  rows: AttendanceEntry[],
  d: LangDict,
  periodTxt: string,
  workerName: string,
  workerCat: string
): string {
  const cleanCell = (v: unknown) => String(v).replace(/[\t\r\n]+/g, ' ').trim();
  const lines: string[] = [];
  lines.push(`${d.title} (${periodTxt})\t${d.nameLbl}: ${cleanCell(workerName || '-')} (${cleanCell(workerCat)})`);
  lines.push(`${d.head[0]}\t${d.head[1]}\t${d.head[2]}\t${d.head[3]} (₹)\t${d.head[4]} (₹)\t${d.head[5]} (₹)`);

  let tE = 0;
  let tU = 0;
  let tA = 0;
  let tK = 0;

  rows.forEach((r) => {
    const kVal = Number(r.bhada ?? r.petrol) || 0;
    const eVal = Number(r.earn) || 0;
    const pVal = Number(r.paid) || 0;
    tK += kVal;
    tE += eVal;
    tU += pVal;
    tA += getAttDays(r);
    const fDate = r.date ? r.date.split('-').reverse().join('-') : '-';
    const attTxt = getAttText(r, d);
    const siteWithWorker = r.workerName && r.workerName !== workerName ? `${r.site || '-'} (${r.workerName})` : r.site || '-';
    lines.push(`${cleanCell(fDate)}\t${cleanCell(siteWithWorker)}\t${cleanCell(attTxt)}\t${kVal}\t${eVal}\t${pVal}`);
  });

  const attClean = Number(tA.toFixed(2));
  const bal = tE - tU;
  lines.push(`${d.totalRow}\t\t${attClean} ${d.dayUnit}\t${tK}\t${tE}\t${tU}`);
  lines.push(`${d.bal} (₹)\t${bal}`);
  return lines.join('\n');
}
