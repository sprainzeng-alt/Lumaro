import type { QuestionDraft } from "./question-storage";
import { database } from "./question-storage";
import type { Topic } from "./practice";

export type StudyNote = QuestionDraft & {
  id: string;
  time: number;
  topic: Topic | "other";
  cause: string;
  voided?: boolean;
  correctedAt?: number;
};

export async function storeNote(note: StudyNote) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("notes", "readwrite");
      tx.objectStore("notes").put(note);
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function noteList(): Promise<StudyNote[]> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction("notes").objectStore("notes").getAll();
      req.onsuccess = () =>
        resolve((req.result as StudyNote[]).sort((a, b) => b.time - a.time));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
