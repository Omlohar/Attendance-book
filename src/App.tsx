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
import type { AttendanceEntry, BackupPayload, LangCode, ThemeColor } from './types';
import {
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
  clearSavedPin,
  hasSavedPin,
  lsGet,
  lsSet,
  safeGetStoredData,
  sanitizeFirestoreDate,
  sanitizeFirestoreId,
  savePinHash,
  verifyPin,
} from './utils/ledgerHelpers';
import { getXdsLogoDataUrl } from './utils/xdsLogo';
import { LockScreen, type LockMode } from './components/LockScreen';
import { AttendanceLedger } from './components/AttendanceLedger';
import { AboutModal, ConfirmModal, CopyExcelModal } from './components/Modals';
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
  const [copyFallbackTsv, setCopyFallbackTsv] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ mode: 'del' | 'exit' | null; id?: string; info: string }>({
    mode: null,
    info: '',
  });

  const [fbAuth, setFbAuth] = useState<Auth | null>(null);
  const [fbDb, setFbDb] = useState<Firestore | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [needsEmailVerify, setNeedsEmailVerify] = useState(false);
  const unsubEntriesRef = useRef<Unsubscribe | null>(null);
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
            setEntries([]);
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
    const normalized: AttendanceEntry = { ...entryObj, id: safeId, date: safeDate };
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
    const normalized: AttendanceEntry = { ...entryObj, id: safeId, date: safeDate };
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
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        const info = handleFirestoreError(err, fbAuth, OperationType.UPDATE, entryPath);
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
      }));

    const existingIds = new Set(entries.map((x) => String(x.id)));
    const newItems = validRows.filter((x) => !existingIds.has(String(x.id)));
    const merged = [...entries, ...newItems];
    setEntries(merged);
    lsSet(DATA_KEY, JSON.stringify(merged));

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

    if (fbDb && currentUser && currentUser.emailVerified && newItems.length > 0) {
      const uid = currentUser.uid;
      const path = `users/${uid}/entries`;
      try {
        await ensureUserProfileDoc(fbDb, currentUser);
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
    } else if (confirmState.mode === 'exit') {
      handleExitApp();
    }
  };

  const printRows = useMemo(() => {
    const list = entries.filter((r) => {
      const dt = r.date || '';
      const matchYr = yearFilter === 'all' || dt.startsWith(`${yearFilter}-`);
      const matchMo = monthFilter === 'all' || dt.slice(5, 7) === monthFilter;
      const matchWorker =
        workerFilter === 'all' || (r.workerName || '').trim() === workerFilter;
      return matchYr && matchMo && matchWorker;
    });
    list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.id).localeCompare(String(b.id)));
    return list;
  }, [entries, yearFilter, monthFilter, workerFilter]);

  const printPeriodText = useMemo(() => {
    const yrTxt = yearFilter === 'all' ? d.allYears : yearFilter;
    const moName = monthFilter === 'all' ? '' : d.months[Number(monthFilter) - 1] || '';
    return monthFilter === 'all' ? yrTxt : `${moName} ${yrTxt}`;
  }, [yearFilter, monthFilter, d]);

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
