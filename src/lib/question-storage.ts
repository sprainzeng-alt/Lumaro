import type { Photo } from "@/components/photo-input";
export type QuestionDraft = {
  sourceReference?: { materialId: string; title: string; fileName: string; chapter: string; page: string; excerpt: string };
  question: string;
  work: string;
  photos: Photo[];
  scope: string;
  mode: string;
  reply: string;
};
export async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("zhizao-local-learning", 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("drafts"))
        db.createObjectStore("drafts");
      if (!db.objectStoreNames.contains("notes"))
        db.createObjectStore("notes", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function readDraft(
  key: string,
): Promise<QuestionDraft | undefined> {
  const db = await database();
  try {
    return await new Promise<QuestionDraft | undefined>((resolve, reject) => {
      const req = db.transaction("drafts").objectStore("drafts").get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
export async function writeDraft(draft: QuestionDraft | null, key: string) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite");
      const store = tx.objectStore("drafts");
      if (draft) store.put(draft, key);
      else store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
