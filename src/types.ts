export type LangCode = 'hi' | 'gu' | 'en';

export type ThemeColor =
  | '#054d44'
  | '#1e3a8a'
  | '#5b21b6'
  | '#334155'
  | '#451a03'
  | '#7c2d12'
  | '#c2410c'
  | '#0f172a';

export interface AttendanceEntry {
  id: string;
  ownerId?: string;
  date: string; // YYYY-MM-DD
  workerName?: string;
  site: string;
  name: string;
  att: number;
  attIdx?: number;
  rate?: number;
  bhada: number;
  petrol?: number;
  earn: number;
  paid: number;
  cycleId?: string;
}

export interface LedgerCycle {
  id: string;
  ownerId?: string;
  title: string;
  closedDate: string; // YYYY-MM-DD
  startDate?: string;
  endDate?: string;
  workerScope?: string;
  entryCount: number;
  totalAtt: number;
  totalBhada: number;
  totalEarn: number;
  totalPaid: number;
  closedAtMs?: number;
}

export interface UserProfile {
  uid: string;
  email?: string;
  name?: string;
  site?: string;
  rate?: number;
  catIdx?: number;
}

export interface ThemePalette {
  p: string;
  a: string;
  bg: string;
  c: string;
  inBg: string;
  d: string;
  b: string;
  t: string;
  ec: string;
  pc: string;
  bd: string;
  dark: boolean;
}

export interface BackupPayload {
  data: AttendanceEntry[];
  cycles?: LedgerCycle[];
  name?: string;
  site?: string;
  rate?: string | number;
  catIdx?: string | number;
}
