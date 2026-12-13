import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  OperationType,
  handleFirestoreError,
  initFirebaseServices,
  testConnection,
} from './firebase';
import { LangData, ThemePalettes } from './i18n';
import type { AttendanceEntry, BackupPayload, LangCode, LedgerCycle, ThemeColor } from './types';
import {
  CYCLES_KEY,
  CYCLE_FILTER_KEY,
  DATA_KEY,
  LANG_KEY,
  LAST_UID_KEY,
  MONTH_KEY,
  SAVED_CAT_KEY,
  SAVED_NAME_KEY,
  SAVED_RATE_KEY,
  SAVED_SITE_KEY,
  THEME_KEY,
  WORKER_FILTER_KEY,
  YEAR_KEY,
  clampDateRange,
  clearSavedPin,
  getAttDays,
  hasSavedPin,
  lsGet,
  lsSet,
  nextDayStr,
  safeGetStoredCycles,
  safeGetStoredData,
  sanitizeFirestoreDate,
  sanitizeFirestoreId,
  savePinHash,
  todayStr,
  verifyPin,
} from './utils/ledgerHelpers';
import { getXdsLogoDataUrl } from './utils/xdsLogo';
import { LockScreen, type LockMode } from './components/LockScreen';
import { AttendanceLedger } from './components/AttendanceLedger';
import { AboutModal, CloseCycleModal, ConfirmModal, CopyExcelModal } from './components/Modals';
import { PrintSheet } from './components/PrintSheet';
import { OfflineIndicator } from './components/OfflineIndicator';

const VALID_YEARS = ['2026', '2027', '2028', '2029', '2030', 'all'];

function applyThemeToDocument(color: ThemeColor) {
  const pal = ThemePalettes[color] || ThemePalettes['#054d44'];
  const root = document.documentElement;
  root.style.setProperty('--p', pal.p);
  root.style.setProperty('--a', pal.a);
  root.style.setProperty('--bg', pal.bg);
  root.style.setProperty('--c', pal.c);
  root.style.setProperty('--in', pal.inBg);
  root.style.setProperty('--d', pal.d);
  root.style.setProperty('--b', pal.b);
  root.style.setProperty('--t', pal.t);
  root.style.setProperty('--ec', pal.ec);
  root.style.setProperty('--pc', pal.pc);
  root.style.setProperty('--bd', pal.bd);
  root.style.colorScheme = pal.dark ? 'dark' : 'light';
  root.classList.toggle('dark', pal.dark);
}

export default function App() {
  const [lang, setLang] = useState<LangCode>(() => {
    const saved = lsGet(LANG_KEY);
    return saved === 'hi' || saved === 'gu' || saved === 'en' ? saved : 'hi';
  });
  const [theme, setTheme] = useState<ThemeColor>(() => {
    const saved = lsGet(THEME_KEY) as ThemeColor | null;
    return saved && ThemePalettes[saved] ? saved : '#054d44';
  });

  const [unlocked, setUnlocked] = useState(false);
  const [authInitializing, setAuthInitializing] = useState(true);
  const [pinReady, setPinReady] = useState(false);
  const [entries, setEntries] = useState<AttendanceEntry[]>(() => safeGetStoredData());
  const [cycles, setCycles] = useState<LedgerCycle[]>(() => safeGetStoredCycles());
  const [cycleFilter, setCycleFilter] = useState(() => lsGet(CYCLE_FILTER_KEY) || 'active');
  const [suggestedStartDate, setSuggestedStartDate] = useState<string | null>(null);

  const [workerName, setWorkerName] = useState(() => lsGet(SAVED_NAME_KEY) || '');
  const [workerSite, setWorkerSite] = useState(() => lsGet(SAVED_SITE_KEY) || '');
  const [workerRate, setWorkerRate] = useState(() => {
    const r = lsGet(SAVED_RATE_KEY);
    return r && Number(r) > 0 ? r : '';
  });
  const [catIdx, setCatIdx] = useState(() => Math.min(5, Math.max(0, Number(lsGet(SAVED_CAT_KEY) || 0))));

  const [yearFilter, setYearFilter] = useState(() => {
    const curYr = String(new Date().getFullYear());
    const defaultYr = curYr >= '2026' && curYr <= '2030' ? curYr : '2026';
    const saved = lsGet(YEAR_KEY) || defaultYr;
    return VALID_YEARS.includes(saved) ? saved : defaultYr;
  });
  const [monthFilter, setMonthFilter] = useState(() => lsGet(MONTH_KEY) || 'all');
  const [workerFilter, setWorkerFilter] = useState(() => lsGet(WORKER_FILTER_KEY) || 'all');

  const [logoUrl, setLogoUrl] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [aboutOpen, setAboutOpen] = useState(false);
  const [closeCycleOpen, setCloseCycleOpen] = useState(false);
  const [copyFallbackTsv, setCopyFallbackTsv] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    mode: 'del' | 'exit' | 'reopen-cycle' | null;
    id?: string;
    info: string;
  }>({
    mode: null,
    info: '',
  });

  const [fbAuth, setFbAuth] = useState<Auth | null>(null);
  const [fbDb, setFbDb] = useState<Firestore | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [needsEmailVerify, setNeedsEmailVerify] = useState(false);
  const unsubEntriesRef = useRef<Unsubscribe | null>(null);
  const unsubCyclesRef = useRef<Unsubscribe | null>(null);
  const userProfileReadyUidRef = useRef<string | null>(null);

  const d = LangData[lang];

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 4500);
  }, []);

  const showToastRef = useRef(showToast);
  const fbErrPrefixRef = useRef(d.fbErrPrefix);
  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);
  useEffect(() => {
    fbErrPrefixRef.current = d.fbErrPrefix;
  }, [d.fbErrPrefix]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    applyThemeToDocument(theme);
    lsSet(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    lsSet(LANG_KEY, lang);
  }, [lang]);

  useEffect(() => {
    const url = getXdsLogoDataUrl();
    setLogoUrl(url);
    if (url) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/png';
        document.head.appendChild(link);
      }
      link.href = url;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAboutOpen(false);
        setCloseCycleOpen(false);
        setConfirmState({ mode: null, info: '' });
        setCopyFallbackTsv(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const attachFirebaseServices = useCallback(
    (auth: Auth, db: Firestore) => {
      setFbAuth(auth);
      setFbDb(db);
      testConnection(db);

      const unsubAuth = onAuthStateChanged(auth, async (user) => {
        setAuthInitializing(false);
        if (unsubEntriesRef.current) {
          unsubEntriesRef.current();
          unsubEntriesRef.current = null;
        }
        if (unsubCyclesRef.current) {
          unsubCyclesRef.current();
          unsubCyclesRef.current = null;
        }

        if (!user) {
          userProfileReadyUidRef.current = null;
          setCurrentUser(null);
          setNeedsEmailVerify(false);
          setPinReady(false);
          setUnlocked(false);
          return;
        }

        if (!user.emailVerified) {
          userProfileReadyUidRef.current = null;
          setCurrentUser(user);
          setNeedsEmailVerify(true);
          setPinReady(false);
          setUnlocked(false);
          return;
        }

        setNeedsEmailVerify(false);
        setCurrentUser(user);
        setPinReady(hasSavedPin(user.uid));

        const uid = user.uid;
        const userDocPath = `users/${uid}`;
        const userRef = doc(db, 'users', uid);

        try {
          const lastUid = lsGet(LAST_UID_KEY);
          const localRows = safeGetStoredData();

          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid,
              email: (user.email || '').slice(0, 200),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const p = snap.data();
            if (p.name) {
              lsSet(SAVED_NAME_KEY, p.name);
              setWorkerName(String(p.name));
            }
            if (p.site) {
              lsSet(SAVED_SITE_KEY, p.site);
              setWorkerSite(String(p.site));
            }
            if (p.rate && Number(p.rate) > 0) {
              lsSet(SAVED_RATE_KEY, p.rate);
              setWorkerRate(String(p.rate));
            }
            if (p.catIdx !== undefined) {
              const idx = Math.min(5, Math.max(0, Number(p.catIdx) || 0));
              lsSet(SAVED_CAT_KEY, idx);
              setCatIdx(idx);
            }
          }
          userProfileReadyUidRef.current = uid;

          if (lastUid && lastUid !== uid) {
            lsSet(DATA_KEY, '[]');
            lsSet(CYCLES_KEY, '[]');
            setEntries([]);
            setCycles([]);
          } else if (!lastUid && localRows.length > 0) {
            for (let i = 0; i < localRows.length; i += 400) {
              const chunkRows = localRows.slice(i, i + 400);
              const batch = writeBatch(db);
              chunkRows.forEach((r, idx) => {
                const safeId = sanitizeFirestoreId(r.id, `loc_${Date.now()}_${i + idx}`);
                const entryRef = doc(db, 'users', uid, 'entries', safeId);
                batch.set(entryRef, {
                  id: safeId,
                  ownerId: uid,
                  date: sanitizeFirestoreDate(r.date),
                  workerName: String(r.workerName || lsGet(SAVED_NAME_KEY) || '').trim().slice(0, 100),
                  site: (String(r.site || '').trim() || '-').slice(0, 120),
                  name: (String(r.name || '').trim() || '-').slice(0, 60),
                  att: Math.min(10, Math.max(0, Number(r.att) || 0)),
                  attIdx: Math.min(5, Math.max(0, Math.round(Number(r.attIdx) || 0))),
                  rate: Math.max(0, Math.min(1000000, Number(r.rate) || 0)),
                  bhada: Math.min(1000000, Math.max(0, Number(r.bhada ?? r.petrol) || 0)),
                  earn: Math.min(10000000, Math.max(0, Number(r.earn) || 0)),
                  paid: Math.min(10000000, Math.max(0, Number(r.paid) || 0)),
                  cycleId: r.cycleId ? sanitizeFirestoreId(r.cycleId, 'active') : 'active',
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              });
              await batch.commit();
            }
          }
          lsSet(LAST_UID_KEY, uid);
        } catch (err) {
          const info = handleFirestoreError(err, auth, OperationType.WRITE, userDocPath);
          showToastRef.current(`${fbErrPrefixRef.current}${info.error}`);
        }

        const entriesPath = `users/${uid}/entries`;
        const q = query(collection(db, 'users', uid, 'entries'), where('ownerId', '==', uid), limit(2500));
        unsubEntriesRef.current = onSnapshot(
          q,
          (snapshot) => {
            const cloudRows: AttendanceEntry[] = [];
            snapshot.forEach((docSnap) => {
              const item = docSnap.data() as AttendanceEntry;
              if (item && item.date) {
                cloudRows.push({ ...item, id: item.id || docSnap.id });
              }
            });
            lsSet(DATA_KEY, JSON.stringify(cloudRows));
            setEntries(cloudRows);
          },
          (error) => {
            const info = handleFirestoreError(error, auth, OperationType.LIST, entriesPath);
            showToastRef.current(`${fbErrPrefixRef.current}${info.error}`);
          }
        );

        const cyclesPath = `users/${uid}/cycles`;
        const cq = query(collection(db, 'users', uid, 'cycles'), where('ownerId', '==', uid), limit(250));
        unsubCyclesRef.current = onSnapshot(
          cq,
          (snapshot) => {
            const cloudCycles: LedgerCycle[] = [];
            snapshot.forEach((docSnap) => {
              const item = docSnap.data() as LedgerCycle;
              if (item && item.title) {
                cloudCycles.push({ ...item, id: item.id || docSnap.id });
              }
            });
            cloudCycles.sort(
              (a, b) =>
                (b.closedAtMs || 0) - (a.closedAtMs || 0) ||
                (b.closedDate || '').localeCompare(a.closedDate || '')
            );
            lsSet(CYCLES_KEY, JSON.stringify(cloudCycles));
            setCycles(cloudCycles);
          },
          (error) => {
            const info = handleFirestoreError(error, auth, OperationType.LIST, cyclesPath);
            showToastRef.current(`${fbErrPrefixRef.current}${info.error}`);
          }
        );
      });

      return unsubAuth;
    },
    []
  );

  useEffect(() => {
    const { auth, db } = initFirebaseServices();
    const unsubAuth = attachFirebaseServices(auth, db);
    return () => {
      unsubAuth();
      if (unsubEntriesRef.current) {
        unsubEntriesRef.current();
        unsubEntriesRef.current = null;
      }
      if (unsubCyclesRef.current) {
        unsubCyclesRef.current();
        unsubCyclesRef.current = null;
      }
    };
  }, [attachFirebaseServices]);

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') return d.fbEmailAuthDisabled;
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return d.fbUnauthorizedDomain.replace('{host}', host || 'this domain');
    }
    if (code === 'auth/popup-blocked') return d.fbPopupBlocked;
    const msg = err instanceof Error ? err.message : d.fbNeedConfig;
    return d.fbErrPrefix + msg;
  };

  const handleGoogleLogin = async () => {
    if (!fbAuth) {
      showToast(d.fbNeedConfig);
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(fbAuth, provider);
      setPinReady(hasSavedPin(cred.user.uid));
    } catch (err: unknown) {
      showToast(formatAuthError(err));
    }
  };

  const handleEmailLogin = async (email: string, pass: string) => {
    if (!fbAuth) {
      showToast(d.fbNeedConfig);
      return;
    }
    const em = email.trim();
    const pw = pass.trim();
    if (!em || !pw) {
      showToast(d.fbFillBoth);
      return;
    }
    try {
      const cred = await signInWithEmailAndPassword(fbAuth, em, pw);
      if (!cred.user.emailVerified) {
        setNeedsEmailVerify(true);
        showToast(d.fbVerifyNeeded);
      } else {
        setPinReady(hasSavedPin(cred.user.uid));
      }
    } catch (err) {
      showToast(formatAuthError(err));
    }
  };

  const handleSaveNewPin = async (pin: string) => {
    if (!currentUser) return;
    await savePinHash(currentUser.uid, pin);
    setPinReady(true);
    setUnlocked(true);
    showToast(d.pinSaved);
  };

  const handleVerifyPin = async (pin: string): Promise<boolean> => {
    if (!currentUser) return false;
    const ok = await verifyPin(currentUser.uid, pin);
    if (ok) {
      setUnlocked(true);
    }
    return ok;
  };

  const handleVerifyGoogleForPinReset = async (): Promise<boolean> => {
    if (!fbAuth?.currentUser) return false;
    try {
      const provider = new GoogleAuthProvider();
      if (fbAuth.currentUser.email) {
        provider.setCustomParameters({ login_hint: fbAuth.currentUser.email });
      }
      await reauthenticateWithPopup(fbAuth.currentUser, provider);
      clearSavedPin(fbAuth.currentUser.uid);
      setPinReady(false);
      return true;
    } catch (err) {
      showToast(formatAuthError(err));
      return false;
    }
  };

  const handleVerifyPasswordForPinReset = async (accountPass: string): Promise<boolean> => {
    if (!fbAuth?.currentUser || !fbAuth.currentUser.email) return false;
    try {
      const cred = EmailAuthProvider.credential(fbAuth.currentUser.email, accountPass.trim());
      await reauthenticateWithCredential(fbAuth.currentUser, cred);
      clearSavedPin(fbAuth.currentUser.uid);
      setPinReady(false);
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        showToast(d.pinResetWrongAccPass);
      } else {
        showToast(formatAuthError(err));
      }
      return false;
    }
  };

  const handleExitApp = () => {
    setConfirmState({ mode: null, info: '' });
    setAboutOpen(false);
    setCopyFallbackTsv(null);
    setUnlocked(false);
    showToast(d.exited);
    try {
      window.close();
    } catch {
      // Browser tab may block programmatic close; stays safely locked on PIN screen
    }
  };

  const handleEmailRegister = async (email: string, pass: string) => {
    if (!fbAuth) {
      showToast(d.fbNeedConfig);
      return;
    }
    const em = email.trim();
    const pw = pass.trim();
    if (!em || !pw) {
      showToast(d.fbFillBoth);
      return;
    }
    try {
      const cred = await createUserWithEmailAndPassword(fbAuth, em, pw);
      await sendEmailVerification(cred.user).catch(() => undefined);
      setNeedsEmailVerify(true);
      showToast(d.fbRegDone);
    } catch (err) {
      showToast(formatAuthError(err));
    }
  };

  const handleResendVerification = async () => {
    if (!fbAuth?.currentUser) return;
    try {
      await sendEmailVerification(fbAuth.currentUser);
      showToast(d.fbVerifySent);
    } catch (err) {
      showToast(formatAuthError(err));
    }
  };

  const handleForgotPassword = async (email: string) => {
    if (!fbAuth) {
      showToast(d.fbNeedConfig);
      return;
    }
    const em = email.trim();
    if (!em) {
      showToast(d.fbNeedEmail);
      return;
    }
    try {
      await sendPasswordResetEmail(fbAuth, em);
      showToast(d.fbResetSent);
    } catch (err) {
      showToast(formatAuthError(err));
    }
  };

  const ensureUserProfileDoc = useCallback(
    async (db: Firestore, user: User) => {
      const uid = user.uid;
      if (userProfileReadyUidRef.current === uid) return;
      const userRef = doc(db, 'users', uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid,
          email: (user.email || '').slice(0, 200),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      userProfileReadyUidRef.current = uid;
    },
    []
  );

  const handleSaveProfileCloud = useCallback(
    async (name?: string, site?: string, rate?: number, nextCatIdx?: number) => {
      if (!fbDb || !currentUser || !currentUser.emailVerified) return;
      const uid = currentUser.uid;
      const userPath = `users/${uid}`;
      const payload: Record<string, unknown> = {
        uid,
        catIdx: Math.min(5, Math.max(0, Math.round(nextCatIdx ?? catIdx))),
        updatedAt: serverTimestamp(),
      };
      if (name && name.trim()) payload.name = name.trim().slice(0, 100);
      if (site && site.trim()) payload.site = site.trim().slice(0, 120);
      if (rate && rate > 0) payload.rate = Math.min(1000000, rate);

      try {
        await ensureUserProfileDoc(fbDb, currentUser);
        await setDoc(doc(fbDb, 'users', uid), payload, { merge: true });
      } catch (err) {
        const info = handleFirestoreError(err, fbAuth, OperationType.UPDATE, userPath);
        showToast(`${d.fbErrPrefix}${info.error}`);
      }
    },
    [fbDb, fbAuth, currentUser, catIdx, d.fbErrPrefix, ensureUserProfileDoc, showToast]
  );

  const handleSaveEntry = async (entryObj: AttendanceEntry) => {
    const safeId = sanitizeFirestoreId(entryObj.id, `${Date.now()}_e`);
    const safeDate = sanitizeFirestoreDate(entryObj.date);
    const safeCycleId = entryObj.cycleId ? sanitizeFirestoreId(entryObj.cycleId, 'active') : 'active';
    const normalized: AttendanceEntry = { ...entryObj, id: safeId, date: safeDate, cycleId: safeCycleId };
    const nextList = [...entries, normalized];
    setEntries(nextList);
    lsSet(DATA_KEY, JSON.stringify(nextList));

    if (fbDb && currentUser && currentUser.emailVerified) {
      const uid = currentUser.uid;
      const entryPath = `users/${uid}/entries/${safeId}`;
      try {
        await ensureUserProfileDoc(fbDb, currentUser);
        await setDoc(doc(fbDb, 'users', uid, 'entries', safeId), {
          id: safeId,
          ownerId: uid,
          date: safeDate,
          workerName: String(normalized.workerName || '').trim().slice(0, 100),
          site: (String(normalized.site || '').trim() || '-').slice(0, 120),
          name: (String(normalized.name || '').trim() || '-').slice(0, 60),
          att: Math.min(10, Math.max(0, Number(normalized.att) || 0)),
          attIdx: Math.min(5, Math.max(0, Math.round(Number(normalized.attIdx) || 0))),
          rate: Math.max(0, Math.min(1000000, Number(normalized.rate) || 0)),
          bhada: Math.min(1000000, Math.max(0, Number(normalized.bhada) || 0)),
          earn: Math.min(10000000, Math.max(0, Number(normalized.earn) || 0)),
          paid: Math.min(10000000, Math.max(0, Number(normalized.paid) || 0)),
          cycleId: safeCycleId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        const info = handleFirestoreError(err, fbAuth, OperationType.CREATE, entryPath);
        showToast(`${d.fbErrPrefix}${info.error}`);
      }
    }
  };

  const handleUpdateEntry = async (entryObj: AttendanceEntry) => {
    const safeId = sanitizeFirestoreId(entryObj.id, `${Date.now()}_u`);
    const safeDate = sanitizeFirestoreDate(entryObj.date);
    const safeCycleId = entryObj.cycleId ? sanitizeFirestoreId(entryObj.cycleId, 'active') : 'active';
    const normalized: AttendanceEntry = { ...entryObj, id: safeId, date: safeDate, cycleId: safeCycleId };
    const nextList = entries.map((r) => (String(r.id) === String(entryObj.id) ? normalized : r));
    setEntries(nextList);
    lsSet(DATA_KEY, JSON.stringify(nextList));

    if (fbDb && currentUser && currentUser.emailVerified) {
      const uid = currentUser.uid;
      const entryPath = `users/${uid}/entries/${safeId}`;
      try {
        await ensureUserProfileDoc(fbDb, currentUser);
        await updateDoc(doc(fbDb, 'users', uid, 'entries', safeId), {
          date: safeDate,
          workerName: String(normalized.workerName || '').trim().slice(0, 100),
          site: (String(normalized.site || '').trim() || '-').slice(0, 120),
          name: (String(normalized.name || '').trim() || '-').slice(0, 60),
          att: Math.min(10, Math.max(0, Number(normalized.att) || 0)),
          attIdx: Math.min(5, Math.max(0, Math.round(Number(normalized.attIdx) || 0))),
          rate: Math.max(0, Math.min(1000000, Number(normalized.rate) || 0)),
          bhada: Math.min(1000000, Math.max(0, Number(normalized.bhada) || 0)),
          earn: Math.min(10000000, Math.max(0, Number(normalized.earn) || 0)),
          paid: Math.min(10000000, Math.max(0, Number(normalized.paid) || 0)),
          cycleId: safeCycleId,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        const info = handleFirestoreError(err, fbAuth, OperationType.UPDATE, entryPath);
        showToast(`${d.fbErrPrefix}${info.error}`);
      }
    }
  };

  const handleCloseCycle = async ({
    title,
    scopeWorker,
    carryForward,
  }: {
    title: string;
    scopeWorker: string;
    carryForward: boolean;
  }) => {
    const targetEntries = entries.filter((r) => {
      const isActive = !r.cycleId || r.cycleId === 'active';
      if (!isActive) return false;
      return scopeWorker === 'all' || (r.workerName || '').trim() === scopeWorker;
    });

    if (targetEntries.length === 0) {
      showToast(d.cycleNoActive);
      setCloseCycleOpen(false);
      return;
    }

    let tE = 0;
    let tU = 0;
    let tA = 0;
    let tK = 0;
    let minDt = '';
    let maxDt = '';
    targetEntries.forEach((r) => {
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
    const cycleId = sanitizeFirestoreId(`cyc_${Date.now()}`, `cyc_${Date.now()}`);
    const closedDate = sanitizeFirestoreDate(todayStr());
    const startDate = minDt ? sanitizeFirestoreDate(minDt) : undefined;
    const endDate = maxDt ? sanitizeFirestoreDate(maxDt) : undefined;
    const nextRoutineDate = clampDateRange(nextDayStr(endDate || closedDate));

    const newCycle: LedgerCycle = {
      id: cycleId,
      ownerId: currentUser?.uid || 'local',
      title: title.trim().slice(0, 100),
      closedDate,
      startDate,
      endDate,
      workerScope: scopeWorker.slice(0, 100),
      entryCount: Math.round(targetEntries.length),
      totalAtt: Number(tA.toFixed(2)),
      totalBhada: Math.round(tK),
      totalEarn: Math.round(tE),
      totalPaid: Math.round(tU),
      closedAtMs: Date.now(),
    };

    const targetIds = new Set(targetEntries.map((r) => String(r.id)));
    let nextEntries = entries.map((r) =>
      targetIds.has(String(r.id)) ? { ...r, cycleId } : r
    );

    let carryEntry: AttendanceEntry | null = null;
    if (carryForward && bal !== 0) {
      const carryId = sanitizeFirestoreId(`cf_${Date.now()}`, `cf_${Date.now()}`);
      carryEntry = {
        id: carryId,
        ownerId: currentUser?.uid,
        date: nextRoutineDate,
        workerName: (scopeWorker !== 'all' ? scopeWorker : workerName.trim() || d.nameLbl).slice(0, 100),
        site: d.cycleCarryDesc.slice(0, 120),
        name: (d.atts[4] || d.atts[0]).slice(0, 60),
        att: 0,
        attIdx: 4,
        rate: 0,
        bhada: 0,
        earn: bal > 0 ? Math.min(10000000, Math.round(bal)) : 0,
        paid: bal < 0 ? Math.min(10000000, Math.round(Math.abs(bal))) : 0,
        cycleId: 'active',
      };
      nextEntries = [...nextEntries, carryEntry];
    }

    const nextCycles = [newCycle, ...cycles];
    setEntries(nextEntries);
    setCycles(nextCycles);
    lsSet(DATA_KEY, JSON.stringify(nextEntries));
    lsSet(CYCLES_KEY, JSON.stringify(nextCycles));

    setCycleFilter('active');
    lsSet(CYCLE_FILTER_KEY, 'active');
    setSuggestedStartDate(nextRoutineDate);
    setCloseCycleOpen(false);
    showToast(d.cycleClosedOk);

    if (fbDb && currentUser && currentUser.emailVerified) {
      const uid = currentUser.uid;
      try {
        await ensureUserProfileDoc(fbDb, currentUser);
        const cycleDocData: Record<string, unknown> = {
          id: newCycle.id,
          ownerId: uid,
          title: newCycle.title,
          closedDate: newCycle.closedDate,
          workerScope: newCycle.workerScope || 'all',
          entryCount: newCycle.entryCount,
          totalAtt: newCycle.totalAtt,
          totalBhada: newCycle.totalBhada,
          totalEarn: newCycle.totalEarn,
          totalPaid: newCycle.totalPaid,
          closedAtMs: newCycle.closedAtMs || Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (newCycle.startDate) cycleDocData.startDate = newCycle.startDate;
        if (newCycle.endDate) cycleDocData.endDate = newCycle.endDate;

        await setDoc(doc(fbDb, 'users', uid, 'cycles', newCycle.id), cycleDocData);

        if (carryEntry) {
          await setDoc(doc(fbDb, 'users', uid, 'entries', carryEntry.id), {
            id: carryEntry.id,
            ownerId: uid,
            date: carryEntry.date,
            workerName: carryEntry.workerName || '',
            site: carryEntry.site,
            name: carryEntry.name,
            att: carryEntry.att,
            attIdx: carryEntry.attIdx ?? 4,
            rate: 0,
            bhada: 0,
            earn: carryEntry.earn,
            paid: carryEntry.paid,
            cycleId: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (let i = 0; i < targetEntries.length; i += 400) {
          const chunk = targetEntries.slice(i, i + 400);
          const batch = writeBatch(fbDb);
          chunk.forEach((item) => {
            const safeId = sanitizeFirestoreId(item.id, item.id);
            batch.update(doc(fbDb, 'users', uid, 'entries', safeId), {
              cycleId,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        }
      } catch (err) {
        const info = handleFirestoreError(err, fbAuth, OperationType.WRITE, `users/${uid}/cycles/${cycleId}`);
        showToast(`${d.fbErrPrefix}${info.error}`);
      }
    }
  };

  const handleImportEntries = async (parsed: BackupPayload): Promise<number> => {
    const validRows = parsed.data
      .filter((x) => x && typeof x === 'object' && x.date)
      .map((x, idx) => ({
        ...x,
        id: sanitizeFirestoreId(x.id, `${Date.now()}_imp_${idx}`),
        date: sanitizeFirestoreDate(String(x.date)),
        workerName: x.workerName
          ? String(x.workerName).trim().slice(0, 100)
          : parsed.name
            ? String(parsed.name).trim().slice(0, 100)
            : undefined,
        site: (String(x.site || '').trim() || '-').slice(0, 120),
        name: (String(x.name || '').trim() || '-').slice(0, 60),
        att: Math.min(10, Math.max(0, Number(x.att) || 0)),
        attIdx: Math.min(5, Math.max(0, Math.round(Number(x.attIdx ?? 0)))),
        rate: typeof x.rate === 'number' ? Math.max(0, Math.min(1000000, x.rate)) : undefined,
        bhada: Math.min(1000000, Math.max(0, Number(x.bhada ?? x.petrol) || 0)),
        earn: Math.min(10000000, Math.max(0, Number(x.earn) || 0)),
        paid: Math.min(10000000, Math.max(0, Number(x.paid) || 0)),
        cycleId: x.cycleId ? sanitizeFirestoreId(x.cycleId, 'active') : 'active',
      }));

    const existingIds = new Set(entries.map((x) => String(x.id)));
    const newItems = validRows.filter((x) => !existingIds.has(String(x.id)));
    const merged = [...entries, ...newItems];
    setEntries(merged);
    lsSet(DATA_KEY, JSON.stringify(merged));

    const existingCycleIds = new Set(cycles.map((c) => c.id));
    const newCycles: LedgerCycle[] = Array.isArray(parsed.cycles)
      ? parsed.cycles
          .filter((c) => c && c.id && c.title && !existingCycleIds.has(String(c.id)))
          .map((c) => ({
            id: sanitizeFirestoreId(c.id, `cyc_${Date.now()}`),
            ownerId: currentUser?.uid || 'local',
            title: String(c.title).trim().slice(0, 100),
            closedDate: sanitizeFirestoreDate(c.closedDate),
            startDate: c.startDate ? sanitizeFirestoreDate(c.startDate) : undefined,
            endDate: c.endDate ? sanitizeFirestoreDate(c.endDate) : undefined,
            workerScope: c.workerScope ? String(c.workerScope).slice(0, 100) : 'all',
            entryCount: Math.max(0, Math.round(Number(c.entryCount) || 0)),
            totalAtt: Math.max(0, Number(c.totalAtt) || 0),
            totalBhada: Math.max(0, Math.round(Number(c.totalBhada) || 0)),
            totalEarn: Math.max(0, Math.round(Number(c.totalEarn) || 0)),
            totalPaid: Math.max(0, Math.round(Number(c.totalPaid) || 0)),
            closedAtMs: typeof c.closedAtMs === 'number' ? c.closedAtMs : Date.now(),
          }))
      : [];

    if (newCycles.length > 0) {
      const mergedCycles = [...cycles, ...newCycles].sort(
        (a, b) => (b.closedAtMs || 0) - (a.closedAtMs || 0)
      );
      setCycles(mergedCycles);
      lsSet(CYCLES_KEY, JSON.stringify(mergedCycles));
    }

    if (parsed.name) {
      lsSet(SAVED_NAME_KEY, parsed.name);
      setWorkerName(String(parsed.name));
    }
    if (parsed.site) {
      lsSet(SAVED_SITE_KEY, parsed.site);
      setWorkerSite(String(parsed.site));
    }
    if (parsed.rate && Number(parsed.rate) > 0) {
      lsSet(SAVED_RATE_KEY, parsed.rate);
      setWorkerRate(String(parsed.rate));
    }
    if (parsed.catIdx !== undefined) {
      const idx = Math.min(5, Math.max(0, Number(parsed.catIdx) || 0));
      lsSet(SAVED_CAT_KEY, idx);
      setCatIdx(idx);
    }

    if (fbDb && currentUser && currentUser.emailVerified && (newItems.length > 0 || newCycles.length > 0)) {
      const uid = currentUser.uid;
      const path = `users/${uid}/entries`;
      try {
        await ensureUserProfileDoc(fbDb, currentUser);
        for (const cyc of newCycles) {
          const cycPayload: Record<string, unknown> = {
            id: cyc.id,
            ownerId: uid,
            title: cyc.title,
            closedDate: cyc.closedDate,
            workerScope: cyc.workerScope || 'all',
            entryCount: cyc.entryCount,
            totalAtt: cyc.totalAtt,
            totalBhada: cyc.totalBhada,
            totalEarn: cyc.totalEarn,
            totalPaid: cyc.totalPaid,
            closedAtMs: cyc.closedAtMs || Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (cyc.startDate) cycPayload.startDate = cyc.startDate;
          if (cyc.endDate) cycPayload.endDate = cyc.endDate;
          await setDoc(doc(fbDb, 'users', uid, 'cycles', cyc.id), cycPayload);
        }

        for (let i = 0; i < newItems.length; i += 400) {
          const chunk = newItems.slice(i, i + 400);
          const batch = writeBatch(fbDb);
          chunk.forEach((item, cIdx) => {
            const safeId = sanitizeFirestoreId(item.id, `${Date.now()}_imp_${i + cIdx}`);
            batch.set(doc(fbDb, 'users', uid, 'entries', safeId), {
              id: safeId,
              ownerId: uid,
              date: item.date,
              workerName: (item.workerName || '').slice(0, 100),
              site: item.site,
              name: item.name,
              att: item.att,
              attIdx: item.attIdx ?? 0,
              rate: Math.max(0, Math.min(1000000, Number(item.rate) || 0)),
              bhada: item.bhada,
              earn: item.earn,
              paid: item.paid,
              cycleId: item.cycleId || 'active',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        }
        await handleSaveProfileCloud(
          parsed.name || workerName,
          parsed.site || workerSite,
          Number(parsed.rate || workerRate) || 0,
          parsed.catIdx !== undefined ? Number(parsed.catIdx) : catIdx
        );
      } catch (err) {
        const info = handleFirestoreError(err, fbAuth, OperationType.WRITE, path);
        showToast(`${d.fbErrPrefix}${info.error}`);
      }
    }

    return merged.length;
  };

  const handleConfirmAction = async () => {
    if (confirmState.mode === 'del' && confirmState.id) {
      const delId = confirmState.id;
      const next = entries.filter((r) => String(r.id) !== delId);
      setEntries(next);
      lsSet(DATA_KEY, JSON.stringify(next));
      setConfirmState({ mode: null, info: '' });

      if (fbDb && currentUser && currentUser.emailVerified) {
        const uid = currentUser.uid;
        const safeId = sanitizeFirestoreId(delId, delId);
        const path = `users/${uid}/entries/${safeId}`;
        try {
          await deleteDoc(doc(fbDb, 'users', uid, 'entries', safeId));
        } catch (err) {
          const info = handleFirestoreError(err, fbAuth, OperationType.DELETE, path);
          showToast(`${d.fbErrPrefix}${info.error}`);
        }
      }
      showToast(d.deleted);
    } else if (confirmState.mode === 'reopen-cycle' && confirmState.id) {
      const targetCycleId = confirmState.id;
      const affected = entries.filter((r) => r.cycleId === targetCycleId);
      const nextEntries = entries.map((r) =>
        r.cycleId === targetCycleId ? { ...r, cycleId: 'active' } : r
      );
      const nextCycles = cycles.filter((c) => c.id !== targetCycleId);
      setEntries(nextEntries);
      setCycles(nextCycles);
      lsSet(DATA_KEY, JSON.stringify(nextEntries));
      lsSet(CYCLES_KEY, JSON.stringify(nextCycles));
      setCycleFilter('active');
      lsSet(CYCLE_FILTER_KEY, 'active');
      setConfirmState({ mode: null, info: '' });
      showToast(d.cycleReopenedOk);

      if (fbDb && currentUser && currentUser.emailVerified) {
        const uid = currentUser.uid;
        try {
          for (let i = 0; i < affected.length; i += 400) {
            const chunk = affected.slice(i, i + 400);
            const batch = writeBatch(fbDb);
            chunk.forEach((item) => {
              const safeId = sanitizeFirestoreId(item.id, item.id);
              batch.update(doc(fbDb, 'users', uid, 'entries', safeId), {
                cycleId: 'active',
                updatedAt: serverTimestamp(),
              });
            });
            await batch.commit();
          }
          await deleteDoc(doc(fbDb, 'users', uid, 'cycles', targetCycleId));
        } catch (err) {
          const info = handleFirestoreError(err, fbAuth, OperationType.UPDATE, `users/${uid}/cycles/${targetCycleId}`);
          showToast(`${d.fbErrPrefix}${info.error}`);
        }
      }
    } else if (confirmState.mode === 'exit') {
      handleExitApp();
    }
  };

  const activeEntries = useMemo(() => {
    return entries.filter((r) => !r.cycleId || r.cycleId === 'active');
  }, [entries]);

  const printRows = useMemo(() => {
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
      return matchYr && matchMo && matchWorker;
    });
    list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.id).localeCompare(String(b.id)));
    return list;
  }, [entries, cycleFilter, yearFilter, monthFilter, workerFilter]);

  const printPeriodText = useMemo(() => {
    if (cycleFilter !== 'active' && cycleFilter !== 'all') {
      const cyc = cycles.find((c) => c.id === cycleFilter);
      if (cyc) return cyc.title;
    }
    const yrTxt = yearFilter === 'all' ? d.allYears : yearFilter;
    const moName = monthFilter === 'all' ? '' : d.months[Number(monthFilter) - 1] || '';
    return monthFilter === 'all' ? yrTxt : `${moName} ${yrTxt}`;
  }, [cycleFilter, cycles, yearFilter, monthFilter, d]);

  const lockMode: LockMode =
    !currentUser || !currentUser.emailVerified
      ? 'login'
      : !pinReady
        ? 'pin-setup'
        : 'pin-unlock';

  const hasGoogleProvider = Boolean(
    currentUser?.providerData.some((p) => p.providerId === 'google.com')
  );
  const hasPasswordProvider = Boolean(
    currentUser?.providerData.some((p) => p.providerId === 'password')
  );

  return (
    <>
      <div id="appRoot">
        {authInitializing ? (
          <div
            className="h-dvh overflow-y-auto flex items-center justify-center p-4"
            style={{ background: 'linear-gradient(155deg, var(--p), #0f172a)' }}
          >
            <div
              className="w-full max-w-[300px] rounded-2xl p-6 text-center shadow-2xl border-2 space-y-2.5"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt="XDS"
                  className="w-14 h-14 mx-auto rounded-xl border-[1.5px] bg-white object-contain shadow animate-pulse"
                  style={{ borderColor: 'var(--bd)' }}
                />
              )}
              <h1 className="font-display text-lg font-extrabold leading-tight">{d.title}</h1>
              <p className="text-[11px] font-semibold opacity-75">{d.tagline}</p>
            </div>
          </div>
        ) : !unlocked ? (
          <LockScreen
            mode={lockMode}
            lang={lang}
            onChangeLang={setLang}
            logoUrl={logoUrl}
            userEmail={currentUser?.email || ''}
            hasGoogleProvider={hasGoogleProvider}
            hasPasswordProvider={hasPasswordProvider}
            needsEmailVerify={needsEmailVerify}
            onResendVerification={handleResendVerification}
            onGoogleLogin={handleGoogleLogin}
            onEmailLogin={handleEmailLogin}
            onEmailRegister={handleEmailRegister}
            onForgotPassword={handleForgotPassword}
            onSaveNewPin={handleSaveNewPin}
            onVerifyPin={handleVerifyPin}
            onVerifyGoogleForPinReset={handleVerifyGoogleForPinReset}
            onVerifyPasswordForPinReset={handleVerifyPasswordForPinReset}
            onShowToast={showToast}
          />
        ) : (
          <AttendanceLedger
            lang={lang}
            onChangeLang={setLang}
            theme={theme}
            onChangeTheme={setTheme}
            logoUrl={logoUrl}
            entries={entries}
            cycles={cycles}
            cycleFilter={cycleFilter}
            setCycleFilter={setCycleFilter}
            suggestedStartDate={suggestedStartDate}
            onClearSuggestedStartDate={() => setSuggestedStartDate(null)}
            workerName={workerName}
            setWorkerName={setWorkerName}
            workerSite={workerSite}
            setWorkerSite={setWorkerSite}
            workerRate={workerRate}
            setWorkerRate={setWorkerRate}
            catIdx={catIdx}
            setCatIdx={setCatIdx}
            yearFilter={yearFilter}
            setYearFilter={setYearFilter}
            monthFilter={monthFilter}
            setMonthFilter={setMonthFilter}
            workerFilter={workerFilter}
            setWorkerFilter={setWorkerFilter}
            onSaveEntry={handleSaveEntry}
            onUpdateEntry={handleUpdateEntry}
            onAskDelete={(id, info) => setConfirmState({ mode: 'del', id, info })}
            onOpenCloseCycle={() => setCloseCycleOpen(true)}
            onAskReopenCycle={(cycleId, title) =>
              setConfirmState({ mode: 'reopen-cycle', id: cycleId, info: title })
            }
            onImportEntries={handleImportEntries}
            onSaveProfileCloud={handleSaveProfileCloud}
            onOpenAbout={() => setAboutOpen(true)}
            onAskExit={() => setConfirmState({ mode: 'exit', info: '' })}
            onOpenCopyFallback={(tsv) => setCopyFallbackTsv(tsv)}
            onShowToast={showToast}
          />
        )}

        <ConfirmModal
          mode={confirmState.mode}
          info={confirmState.info}
          d={d}
          onCancel={() => setConfirmState({ mode: null, info: '' })}
          onConfirm={handleConfirmAction}
        />

        <CloseCycleModal
          open={closeCycleOpen}
          d={d}
          activeEntries={activeEntries}
          workerFilter={workerFilter}
          onCancel={() => setCloseCycleOpen(false)}
          onConfirm={handleCloseCycle}
          onShowToast={showToast}
        />

        <CopyExcelModal
          tsvText={copyFallbackTsv}
          d={d}
          onClose={() => setCopyFallbackTsv(null)}
          onCopied={() => showToast(d.excelCopied)}
        />

        <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} logoUrl={logoUrl} />

        <OfflineIndicator text={d.offlineBanner} />

        {toastMsg && (
          <div
            role="status"
            className="fixed left-1/2 bottom-16 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-2xl border-[1.5px] w-max max-w-[92vw] sm:max-w-md text-center leading-snug"
            style={{ borderColor: 'var(--a)' }}
          >
            {toastMsg}
          </div>
        )}
      </div>

      <PrintSheet
        d={d}
        logoUrl={logoUrl}
        rows={printRows}
        periodTxt={printPeriodText}
        workerName={workerName}
        workerFilter={workerFilter}
        workerCat={d.cats[catIdx] || d.cats[0]}
      />
    </>
  );
}
