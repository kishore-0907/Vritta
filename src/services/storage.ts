/**
 * Vritta - Storage Service
 * Offline-first persistent storage using IndexedDB & Safe LocalStorage fallback
 * Implements DPDP Act Patient Data Control, Complete Deletion & Real-Only Queue
 */

import { PatientCase, DeletionLog } from '../types';
import { saveServerCase, fetchServerCases, deleteServerCase, lookupServerCase } from './api';

const DB_NAME = 'vritta_database_v1';
const DB_VERSION = 1;
const STORE_CASES = 'patient_cases';
const STORE_DELETION_LOGS = 'deletion_logs';
const STORE_PENDING_SYNC = 'pending_sync';

const LOCAL_CASES_KEY = 'vritta_patient_cases_v2';
const LOCAL_PENDING_SYNC_KEY = 'vritta_pending_sync_v2';
const LOCAL_DELETION_LOGS_KEY = 'vritta_deletion_logs_v2';

// In-memory cache for ultra-fast, synchronous access
let inMemoryCases: PatientCase[] = [];
let isHydrated = false;

// Open IndexedDB connection
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_CASES)) {
        db.createObjectStore(STORE_CASES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DELETION_LOGS)) {
        db.createObjectStore(STORE_DELETION_LOGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PENDING_SYNC)) {
        db.createObjectStore(STORE_PENDING_SYNC, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Sanitize case for localStorage (strip heavy base64 files if needed to prevent QuotaExceededError)
function sanitizeForLocalStorage(cases: PatientCase[]): string {
  try {
    const raw = JSON.stringify(cases);
    // If under 3MB, keep as is
    if (raw.length < 3 * 1024 * 1024) {
      return raw;
    }
  } catch (e) {
    console.warn('JSON stringify error on full cases:', e);
  }

  // Strip huge base64 strings from documents for localStorage copy (IndexedDB holds the full files)
  const lightweight = cases.map((c) => ({
    ...c,
    documents: (c.documents || []).map((doc) => ({
      ...doc,
      // Keep metadata and OCR extractedData, truncate huge image payload if too big
      fileUrl: doc.fileUrl && doc.fileUrl.length > 200000 ? doc.fileUrl.substring(0, 1000) + '...[full in IndexedDB]' : doc.fileUrl,
      thumbnail: doc.thumbnail && doc.thumbnail.length > 200000 ? doc.thumbnail.substring(0, 1000) + '...[full in IndexedDB]' : doc.thumbnail,
    })),
  }));

  return JSON.stringify(lightweight);
}

export class StorageService {
  /**
   * Synchronous getter for cases (read from memory cache or safe localStorage)
   */
  public static getCases(): PatientCase[] {
    if (!isHydrated) {
      // Synchronously bootstrap from localStorage on first access
      try {
        const local = localStorage.getItem(LOCAL_CASES_KEY);
        if (local) {
          const parsed: PatientCase[] = JSON.parse(local);
          inMemoryCases = parsed.filter((c) => c.status !== 'deleted');
        }
      } catch (err) {
        console.warn('Error reading from localStorage:', err);
      }
      isHydrated = true;

      // Asynchronously hydrate and merge from IndexedDB & Server
      this.hydrateFromIndexedDB().catch(console.error);
      this.syncWithServer().catch(console.warn);
    }

    return inMemoryCases.filter((c) => c.status !== 'deleted');
  }

  /**
   * Synchronize cases with backend server (real-time queue sync across devices)
   */
  public static async syncWithServer(): Promise<PatientCase[]> {
    try {
      const serverList = await fetchServerCases();
      if (serverList && serverList.length > 0) {
        const map = new Map<string, PatientCase>();
        inMemoryCases.forEach((c) => map.set(c.id, c));
        serverList.forEach((c) => {
          if (c.status !== 'deleted') {
            map.set(c.id, c);
          } else {
            map.delete(c.id);
          }
        });

        inMemoryCases = Array.from(map.values()).filter((c) => c.status !== 'deleted');
        // Update local storage
        try {
          const sanitized = sanitizeForLocalStorage(inMemoryCases);
          localStorage.setItem(LOCAL_CASES_KEY, sanitized);
        } catch (e) {
          console.warn('LocalStorage save error in syncWithServer:', e);
        }

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('vritta_cases_updated'));
        }
      }
      return inMemoryCases;
    } catch (err) {
      console.warn('Notice: syncWithServer note:', err);
      return inMemoryCases;
    }
  }

  /**
   * Asynchronous hydration from IndexedDB to ensure 100% data fidelity
   */
  public static async hydrateFromIndexedDB(): Promise<PatientCase[]> {
    try {
      const db = await openDB();
      const transaction = db.transaction(STORE_CASES, 'readonly');
      const store = transaction.objectStore(STORE_CASES);
      const request = store.getAll();

      return new Promise((resolve) => {
        request.onsuccess = () => {
          const idbCases: PatientCase[] = request.result || [];
          if (idbCases.length > 0) {
            // Merge with in-memory (IndexedDB is source of truth for full documents)
            const map = new Map<string, PatientCase>();
            inMemoryCases.forEach((c) => map.set(c.id, c));
            idbCases.forEach((c) => map.set(c.id, c));
            inMemoryCases = Array.from(map.values()).filter((c) => c.status !== 'deleted');
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('vritta_cases_updated'));
            }
          }
          isHydrated = true;
          resolve(inMemoryCases);
        };
        request.onerror = () => resolve(inMemoryCases);
      });
    } catch {
      return inMemoryCases;
    }
  }

  /**
   * Save array of cases to memory, IndexedDB, and localStorage
   */
  public static saveCases(cases: PatientCase[]): void {
    inMemoryCases = [...cases];

    // 1. Save to IndexedDB (asynchronously, unlimited quota)
    openDB()
      .then((db) => {
        const tx = db.transaction(STORE_CASES, 'readwrite');
        const store = tx.objectStore(STORE_CASES);
        // Clear and rewrite
        store.clear();
        cases.forEach((c) => store.put(c));
      })
      .catch((err) => console.warn('IndexedDB saveCases error:', err));

    // 2. Save safely to localStorage (with quota handling)
    try {
      const sanitized = sanitizeForLocalStorage(cases);
      localStorage.setItem(LOCAL_CASES_KEY, sanitized);
    } catch (e) {
      console.warn('LocalStorage save quota exceeded, attempting minimal save:', e);
      try {
        const minimal = cases.map((c) => ({
          ...c,
          documents: (c.documents || []).map((d) => ({
            ...d,
            fileUrl: '',
            thumbnail: '',
          })),
        }));
        localStorage.setItem(LOCAL_CASES_KEY, JSON.stringify(minimal));
      } catch (err2) {
        console.error('Fatal localStorage quota error:', err2);
      }
    }

    // Dispatch event for instant UI re-renders across views
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vritta_cases_updated'));
    }
  }

  /**
   * Upsert a patient case (Immediately updates memory, saves to IndexedDB & localStorage)
   */
  public static upsertCase(patientCase: PatientCase): void {
    // Ensure memory is loaded
    if (!isHydrated) {
      this.getCases();
    }

    const all = [...inMemoryCases];
    const index = all.findIndex((c) => c.id === patientCase.id);

    if (index >= 0) {
      all[index] = patientCase;
    } else {
      if (patientCase.redFlag?.isUrgent) {
        all.unshift(patientCase);
      } else {
        all.push(patientCase);
      }
    }

    inMemoryCases = all;

    // 1. Save directly to IndexedDB
    openDB()
      .then((db) => {
        const tx = db.transaction(STORE_CASES, 'readwrite');
        const store = tx.objectStore(STORE_CASES);
        store.put(patientCase);
      })
      .catch((err) => console.warn('IndexedDB put error:', err));

    // 2. Save to localStorage safely
    try {
      const sanitized = sanitizeForLocalStorage(all);
      localStorage.setItem(LOCAL_CASES_KEY, sanitized);
    } catch (e) {
      console.warn('LocalStorage quota exceeded in upsertCase:', e);
      try {
        const minimal = all.map((c) => ({
          ...c,
          documents: (c.documents || []).map((d) => ({
            ...d,
            fileUrl: '',
            thumbnail: '',
          })),
        }));
        localStorage.setItem(LOCAL_CASES_KEY, JSON.stringify(minimal));
      } catch (err2) {
        console.error('Secondary quota error:', err2);
      }
    }

    // 3. Save to backend server for cross-device & cross-tab real-time sync
    saveServerCase(patientCase).catch((err) => console.warn('Backend server save error:', err));

    // Dispatch global event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vritta_cases_updated'));
    }
  }

  /**
   * Find patient by 6-digit Patient Code and 4-digit PIN (local or async server lookup)
   */
  public static findPatientByCodeAndPin(code: string, pin: string): PatientCase | undefined {
    const cases = this.getCases();
    const cleanCode = (code || '').trim();
    const cleanPin = (pin || '').trim();
    const local = cases.find(
      (c) =>
        (c.demographics.patientCode === cleanCode || c.demographics.abhaId === cleanCode) &&
        c.demographics.accessPin === cleanPin
    );
    if (local) return local;

    // Trigger async server lookup to hydrate if on new tab or smartphone
    lookupServerCase({ code: cleanCode, pin: cleanPin }).then((found) => {
      if (found) {
        this.upsertCase(found);
      }
    }).catch(console.warn);

    return undefined;
  }

  /**
   * Async find patient by code and pin (guaranteed server + local check for QR deep link)
   */
  public static async findPatientByCodeAndPinAsync(code: string, pin: string): Promise<PatientCase | undefined> {
    const local = this.findPatientByCodeAndPin(code, pin);
    if (local) return local;

    const fromServer = await lookupServerCase({ code: (code || '').trim(), pin: (pin || '').trim() });
    if (fromServer) {
      this.upsertCase(fromServer);
      return fromServer;
    }
    return undefined;
  }

  /**
   * Async find patient by token or id (for QR scanner)
   */
  public static async findPatientByTokenAsync(token: string): Promise<PatientCase | undefined> {
    const cases = this.getCases();
    const cleanToken = (token || '').trim().toLowerCase();
    const local = cases.find(
      (c) =>
        c.tokenNumber?.toLowerCase() === cleanToken ||
        c.id?.toLowerCase() === cleanToken ||
        c.demographics?.patientCode === token.trim()
    );
    if (local) return local;

    const fromServer = await lookupServerCase({ token: token.trim() });
    if (fromServer) {
      this.upsertCase(fromServer);
      return fromServer;
    }
    return undefined;
  }

  /**
   * Find patient by code only
   */
  public static findPatientByCode(code: string): PatientCase | undefined {
    const cases = this.getCases();
    const cleanCode = (code || '').trim();
    return cases.find(
      (c) => c.demographics.patientCode === cleanCode || c.demographics.abhaId === cleanCode
    );
  }

  /**
   * Delete all data for a patient (DPDP Right to be Forgotten / Total Wipe)
   */
  public static deleteAllPatientData(patientId: string, reason = 'Patient requested deletion'): boolean {
    const cases = this.getCases();
    const target = cases.find((c) => c.id === patientId);

    if (!target) return false;

    // 1. Create anonymous deletion log
    const deletionLog: DeletionLog = {
      id: `del-${Date.now()}`,
      timestamp: new Date().toISOString(),
      hashedPatientId: `hash-${Math.random().toString(36).substring(2, 10)}`,
      reason,
    };
    this.addDeletionLog(deletionLog);

    // 2. Remove from memory and update stores
    const remaining = inMemoryCases.filter((c) => c.id !== patientId);
    this.saveCases(remaining);

    // 3. Remove specifically from IndexedDB & Server
    openDB()
      .then((db) => {
        const tx = db.transaction(STORE_CASES, 'readwrite');
        const store = tx.objectStore(STORE_CASES);
        store.delete(patientId);
      })
      .catch((err) => console.warn('IndexedDB delete error:', err));

    deleteServerCase(patientId).catch((err) => console.warn('Backend delete error:', err));

    // 4. Also remove from pending sync
    const pending = this.getPendingSyncIds().filter((pid) => pid !== patientId);
    try {
      localStorage.setItem(LOCAL_PENDING_SYNC_KEY, JSON.stringify(pending));
    } catch {}

    // Dispatch global event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vritta_cases_updated'));
    }

    return true;
  }

  /**
   * Deletion logs management
   */
  public static getDeletionLogs(): DeletionLog[] {
    try {
      const data = localStorage.getItem(LOCAL_DELETION_LOGS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public static addDeletionLog(log: DeletionLog): void {
    try {
      const logs = this.getDeletionLogs();
      logs.unshift(log);
      localStorage.setItem(LOCAL_DELETION_LOGS_KEY, JSON.stringify(logs));

      // Also persist to IndexedDB
      openDB()
        .then((db) => {
          const tx = db.transaction(STORE_DELETION_LOGS, 'readwrite');
          const store = tx.objectStore(STORE_DELETION_LOGS);
          store.put(log);
        })
        .catch(() => {});
    } catch (e) {
      console.error('Error logging deletion:', e);
    }
  }

  /**
   * Offline sync queue management
   */
  public static queuePendingSync(caseId: string): void {
    try {
      const pending = this.getPendingSyncIds();
      if (!pending.includes(caseId)) {
        pending.push(caseId);
        localStorage.setItem(LOCAL_PENDING_SYNC_KEY, JSON.stringify(pending));
      }
    } catch (e) {
      console.error('Error queueing offline sync:', e);
    }
  }

  public static getPendingSyncIds(): string[] {
    try {
      const data = localStorage.getItem(LOCAL_PENDING_SYNC_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public static clearPendingSync(caseId: string): void {
    try {
      const pending = this.getPendingSyncIds().filter((id) => id !== caseId);
      localStorage.setItem(LOCAL_PENDING_SYNC_KEY, JSON.stringify(pending));
    } catch {}
  }

  /**
   * Total application data clear (for testing or complete reset)
   */
  public static clearAllData(): void {
    inMemoryCases = [];
    try {
      localStorage.removeItem(LOCAL_CASES_KEY);
      localStorage.removeItem(LOCAL_PENDING_SYNC_KEY);
      localStorage.removeItem(LOCAL_DELETION_LOGS_KEY);
    } catch {}

    openDB()
      .then((db) => {
        const tx = db.transaction([STORE_CASES, STORE_DELETION_LOGS, STORE_PENDING_SYNC], 'readwrite');
        tx.objectStore(STORE_CASES).clear();
        tx.objectStore(STORE_DELETION_LOGS).clear();
        tx.objectStore(STORE_PENDING_SYNC).clear();
      })
      .catch(() => {});

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vritta_cases_updated'));
    }
  }
}
