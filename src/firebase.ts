import { deleteApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import defaultConfig from '../firebase-applet-config.json';

export const FB_CFG_KEY = 'p_diary_fb_config_v1';

export interface CustomFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let activeApp: FirebaseApp | null = null;
let activeAuth: Auth | null = null;
let activeDb: Firestore | null = null;
let usingCustomConfig = false;

export function isValidFbConfig(cfg: unknown): cfg is CustomFirebaseConfig {
  if (!cfg || typeof cfg !== 'object') return false;
  const c = cfg as Record<string, unknown>;
  return (
    typeof c.apiKey === 'string' &&
    c.apiKey.trim().length > 0 &&
    c.apiKey !== 'YOUR_API_KEY' &&
    typeof c.projectId === 'string' &&
    c.projectId.trim().length > 0 &&
    c.projectId !== 'YOUR_PROJECT_ID'
  );
}

function extractKey(txt: string, key: string): string {
  const re = new RegExp(`["']?${key}["']?\\s*[:=]\\s*["']?([^"'\\s,}]+)["']?`, 'i');
  const m = txt.match(re);
  return m ? m[1].trim() : '';
}

export function parseFirebaseConfigText(raw: string): CustomFirebaseConfig | null {
  const apiKey = extractKey(raw, 'apiKey');
  const projectId = extractKey(raw, 'projectId');
  if (!apiKey || !projectId || apiKey === 'YOUR_API_KEY' || projectId === 'YOUR_PROJECT_ID') {
    return null;
  }
  const authDomain = extractKey(raw, 'authDomain') || `${projectId}.firebaseapp.com`;
  const storageBucket = extractKey(raw, 'storageBucket') || `${projectId}.firebasestorage.app`;
  const messagingSenderId = extractKey(raw, 'messagingSenderId');
  const appId = extractKey(raw, 'appId');
  const firestoreDatabaseId = extractKey(raw, 'firestoreDatabaseId');
  const cfg: CustomFirebaseConfig = { apiKey, authDomain, projectId, storageBucket };
  if (messagingSenderId) cfg.messagingSenderId = messagingSenderId;
  if (appId) cfg.appId = appId;
  if (firestoreDatabaseId) cfg.firestoreDatabaseId = firestoreDatabaseId;
  return cfg;
}

export function getSavedCustomConfig(): CustomFirebaseConfig | null {
  try {
    const raw = localStorage.getItem(FB_CFG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidFbConfig(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getResolvedConfig(): { config: CustomFirebaseConfig; isCustom: boolean } {
  const custom = getSavedCustomConfig();
  if (custom) {
    return { config: custom, isCustom: true };
  }
  return { config: defaultConfig as CustomFirebaseConfig, isCustom: false };
}

export function initFirebaseServices(): { auth: Auth; db: Firestore; isCustom: boolean } {
  if (activeApp && activeAuth && activeDb) {
    return { auth: activeAuth, db: activeDb, isCustom: usingCustomConfig };
  }

  const { config, isCustom } = getResolvedConfig();
  usingCustomConfig = isCustom;

  const existing = getApps();
  activeApp = existing.length > 0 ? existing[0] : initializeApp(config);
  activeAuth = getAuth(activeApp);

  try {
    activeDb = initializeFirestore(
      activeApp,
      {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      },
      config.firestoreDatabaseId || undefined
    );
  } catch {
    activeDb = config.firestoreDatabaseId
      ? getFirestore(activeApp, config.firestoreDatabaseId)
      : getFirestore(activeApp);
  }

  return { auth: activeAuth, db: activeDb, isCustom };
}

export async function reinitFirebaseWithConfig(customCfg: CustomFirebaseConfig | null): Promise<{
  auth: Auth;
  db: Firestore;
  isCustom: boolean;
}> {
  if (customCfg) {
    localStorage.setItem(FB_CFG_KEY, JSON.stringify(customCfg));
  } else {
    localStorage.removeItem(FB_CFG_KEY);
  }

  const apps = getApps();
  if (apps.length > 0) {
    await Promise.all(apps.map((a) => deleteApp(a).catch(() => undefined)));
  }

  activeApp = null;
  activeAuth = null;
  activeDb = null;

  return initFirebaseServices();
}

export async function testConnection(db: Firestore): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function handleFirestoreError(
  error: unknown,
  auth: Auth | null,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
