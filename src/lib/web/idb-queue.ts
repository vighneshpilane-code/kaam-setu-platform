import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { secureFetch } from "@/lib/web/secure-fetch";

export interface OfflineQueueItem {
  id: string;
  kind: "portfolio_upload" | "job_application";
  endpoint: string;
  payload: Record<string, unknown>;
  createdAt: string;
  status: "pending" | "syncing" | "failed";
  error?: string;
}

interface KaamSetuDbSchema extends DBSchema {
  offlineQueue: {
    key: string;
    value: OfflineQueueItem;
    indexes: { "by-status": string };
  };
  cachedPassports: {
    key: string;
    value: {
      workerCode: string;
      data: unknown;
      cachedAt: string;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<KaamSetuDbSchema>> | null = null;

function getDb() {
  if (typeof window === "undefined") return null;
  if (!dbPromise) {
    dbPromise = openDB<KaamSetuDbSchema>("kaamsetu-offline-db", 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("offlineQueue")) {
          const store = db.createObjectStore("offlineQueue", { keyPath: "id" });
          store.createIndex("by-status", "status");
        }
        if (!db.objectStoreNames.contains("cachedPassports")) {
          db.createObjectStore("cachedPassports", { keyPath: "workerCode" });
        }
      },
    });
  }
  return dbPromise;
}

export async function enqueueOfflineAction(
  item: Omit<OfflineQueueItem, "id" | "createdAt" | "status">
): Promise<OfflineQueueItem | null> {
  const db = await getDb();
  if (!db) return null;
  const entry: OfflineQueueItem = {
    ...item,
    id: `q-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    status: "pending",
  };
  await db.put("offlineQueue", entry);

  // Register Background Sync when available
  if ("serviceWorker" in navigator && "SyncManager" in window) {
    try {
      const reg = await navigator.serviceWorker.ready;
      const syncReg = reg as ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      };
      await syncReg.sync?.register("kaamsetu-offline-sync");
    } catch {
      // Online listener flushes queue automatically as fallback
    }
  }
  window.dispatchEvent(new CustomEvent("kaamsetu:queue-changed"));
  return entry;
}

export async function listOfflineQueue(): Promise<OfflineQueueItem[]> {
  const db = await getDb();
  if (!db) return [];
  return db.getAll("offlineQueue");
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const db = await getDb();
  if (!db) return { synced: 0, remaining: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const items = await db.getAll("offlineQueue");
    return { synced: 0, remaining: items.length };
  }

  const items = await db.getAll("offlineQueue");
  let synced = 0;
  for (const item of items) {
    try {
      await db.put("offlineQueue", { ...item, status: "syncing" });
      const res = await secureFetch(item.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });
      if (res.ok) {
        await db.delete("offlineQueue", item.id);
        synced += 1;
      } else {
        await db.put("offlineQueue", {
          ...item,
          status: "failed",
          error: `HTTP ${res.status}`,
        });
      }
    } catch (err) {
      await db.put("offlineQueue", {
        ...item,
        status: "failed",
        error: err instanceof Error ? err.message : "Network error",
      });
    }
  }
  const left = await db.getAll("offlineQueue");
  window.dispatchEvent(new CustomEvent("kaamsetu:queue-changed"));
  return { synced, remaining: left.length };
}

export async function cacheWorkerPassport(workerCode: string, data: unknown): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.put("cachedPassports", {
    workerCode,
    data,
    cachedAt: new Date().toISOString(),
  });
}

export async function getCachedWorkerPassport<T>(workerCode: string): Promise<T | null> {
  const db = await getDb();
  if (!db) return null;
  const rec = await db.get("cachedPassports", workerCode);
  return (rec?.data as T) ?? null;
}
