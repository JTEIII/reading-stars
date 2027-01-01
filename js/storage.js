import { LEGACY_SAVE_VERSIONS, SAVE_VERSION } from "./content.js";

export const LS_KEY = "reading-stars-save";
export const IDB_NAME = "reading-stars";
export const IDB_STORE = "saves";
export const IDB_KEY = "main";

let memorySave = null;
let storageBlocked = false;
let persistAsked = false;

export function isStorageBlocked() {
  return storageBlocked;
}

export function emptyState() {
  return {
    version: SAVE_VERSION,
    updatedAt: Date.now(),
    settings: { muted: false },
    profiles: {},
    activeProfileId: null,
  };
}

export function isValidSave(data) {
  if (!data || typeof data !== "object") return false;
  if (data.version !== SAVE_VERSION && !LEGACY_SAVE_VERSIONS.includes(data.version)) return false;
  if (!data.profiles || typeof data.profiles !== "object" || Array.isArray(data.profiles)) return false;
  if (typeof data.updatedAt !== "number") return false;
  for (const profile of Object.values(data.profiles)) {
    if (!profile || typeof profile !== "object") return false;
    if (typeof profile.id !== "string" || typeof profile.name !== "string") return false;
    if (typeof profile.avatar !== "string") return false;
    if (!profile.cards || typeof profile.cards !== "object") return false;
  }
  return true;
}

function readLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return { ok: true, data: null, corrupt: false };
    const data = JSON.parse(raw);
    if (!isValidSave(data)) return { ok: true, data: null, corrupt: true };
    return { ok: true, data, corrupt: false };
  } catch (err) {
    const message = String(err && err.name ? err.name : err);
    if (message.includes("Security") || message.includes("Quota")) {
      storageBlocked = true;
    }
    try {
      localStorage.getItem(LS_KEY);
    } catch {
      storageBlocked = true;
    }
    return { ok: false, data: null, corrupt: true };
  }
}

function writeLocal(data) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
    return true;
  } catch {
    storageBlocked = true;
    return false;
  }
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("no-idb"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("idb-open"));
  });
}

async function readIdb() {
  try {
    const db = await openDb();
    const data = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!data) return { ok: true, data: null, corrupt: false };
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    if (!isValidSave(parsed)) return { ok: true, data: null, corrupt: true };
    return { ok: true, data: parsed, corrupt: false };
  } catch {
    storageBlocked = true;
    return { ok: false, data: null, corrupt: false };
  }
}

async function writeIdb(data) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    storageBlocked = true;
    return false;
  }
}

export async function requestPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try {
    if (navigator.storage && navigator.storage.persist) {
      await navigator.storage.persist();
    }
  } catch {
    /* optional */
  }
}

export function migrateSave(data) {
  if (!isValidSave(data)) return null;
  const next = structuredClone(data);
  const wipeVoice = data.version === 1 || data.version === 2;
  for (const profile of Object.values(next.profiles)) {
    if (wipeVoice || typeof profile.voiceApproved !== "boolean") {
      profile.voiceApproved = false;
      profile.voiceAnswers = false;
    }
    if (!profile.voiceApproved) profile.voiceAnswers = false;
    if (typeof profile.micExplained !== "boolean") profile.micExplained = false;
    if (typeof profile.micDenied !== "boolean") profile.micDenied = false;
  }
  next.version = SAVE_VERSION;
  return next;
}

export async function loadState() {
  const local = readLocal();
  const idb = await readIdb();
  const candidates = [local.data, idb.data, memorySave].filter(isValidSave);
  if (candidates.length === 0) {
    const fresh = emptyState();
    memorySave = fresh;
    if (local.corrupt || idb.corrupt) {
      // Keep going with a fresh in-memory game. Do not delete leftover blobs
      // until a new valid save is written over a slot we know is unusable.
    }
    return { state: fresh, recovered: false, fresh: true };
  }
  candidates.sort((a, b) => b.updatedAt - a.updatedAt);
  const chosen = migrateSave(candidates[0]);
  memorySave = chosen;
  // Heal the other store if it was missing or stale, without wiping a valid save.
  writeLocal(chosen);
  await writeIdb(chosen);
  return { state: chosen, recovered: Boolean(local.corrupt || idb.corrupt), fresh: false };
}

export async function saveState(state) {
  if (!isValidSave(state)) return false;
  state.updatedAt = Date.now();
  state.version = SAVE_VERSION;
  memorySave = state;
  const localOk = writeLocal(state);
  const idbOk = await writeIdb(state);
  if (!localOk && !idbOk) storageBlocked = true;
  requestPersist();
  return localOk || idbOk;
}

export function saveStateSoon(state) {
  return saveState(state);
}
