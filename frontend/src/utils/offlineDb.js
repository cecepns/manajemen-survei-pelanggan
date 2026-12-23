import { openDB } from "idb";

const DB_NAME = "survei_lapangan_offline_db";
const DB_VERSION = 1;

let dbPromise = null;

const getDb = () => {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("pelanggan")) {
          const store = db.createObjectStore("pelanggan", { keyPath: "id" });
          store.createIndex("idpel", "idpel", { unique: false });
          store.createIndex("no_meter", "no_meter", { unique: false });
        }
        if (!db.objectStoreNames.contains("pending_surveys")) {
          db.createObjectStore("pending_surveys", { keyPath: "client_uid" });
        }
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      },
    });
  }
  return dbPromise;
};

export const savePelangganOffline = async (records = []) => {
  const db = await getDb();
  const tx = db.transaction(["pelanggan", "meta"], "readwrite");
  const store = tx.objectStore("pelanggan");
  await store.clear();
  for (const item of records) {
    await store.put(item);
  }
  await tx.objectStore("meta").put({
    key: "pelanggan_sync",
    total: records.length,
    syncedAt: new Date().toISOString(),
  });
  await tx.done;
};

export const getOfflineSyncMeta = async () => {
  const db = await getDb();
  return db.get("meta", "pelanggan_sync");
};

export const searchPelangganOffline = async (query = "") => {
  const db = await getDb();
  const all = await db.getAll("pelanggan");
  const q = query.trim().toLowerCase();
  if (!q) return all.slice(0, 30);

  return all
    .filter(
      (p) =>
        (p.idpel && p.idpel.toLowerCase().includes(q)) ||
        (p.no_meter && p.no_meter.toLowerCase().includes(q)) ||
        (p.nama && p.nama.toLowerCase().includes(q)) ||
        (p.alamat && p.alamat.toLowerCase().includes(q))
    )
    .slice(0, 30);
};

export const savePendingSurvey = async (survey) => {
  const db = await getDb();
  await db.put("pending_surveys", survey);
};

export const getPendingSurveys = async () => {
  const db = await getDb();
  const list = await db.getAll("pending_surveys");
  return list.sort((a, b) => new Date(b.surveyed_at) - new Date(a.surveyed_at));
};

export const removePendingSurvey = async (clientUid) => {
  const db = await getDb();
  await db.delete("pending_surveys", clientUid);
};
