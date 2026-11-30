// Photos de bilan gardées sur le téléphone (IndexedDB), pour la version web app.
import { useEffect, useState } from "react";

const DB = "camp-hiver";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putPhoto(id: string, blob: Blob): Promise<void> {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPhoto(id: string): Promise<Blob | null> {
  const db = await open();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => resolve(null);
  });
}

/** Adresse affichable d'une photo : `/_blob/` dans Claude, IndexedDB dans la web app. */
export function usePhotoUrl(id: string, local?: boolean): string | null {
  const [url, setUrl] = useState<string | null>(local ? null : `/_blob/${id}`);
  useEffect(() => {
    if (!local) return;
    let made: string | null = null;
    let alive = true;
    void getPhoto(id).then((b) => {
      if (!b || !alive) return;
      made = URL.createObjectURL(b);
      setUrl(made);
    });
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id, local]);
  return url;
}
