import { z } from "zod";
export const NOTEBOOK_BYTES = 4 * 1024 * 1024;
const image = z.string().max(2_000_000).regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/);
const fields = {
 question: z.string().max(10000), work: z.string().max(3000),
 photos: z.array(z.object({ id: z.uuid(), original: image, view: image }).strict()).max(5),
 scope: z.string().max(200), mode: z.enum(["提示", "检查步骤", "完整解析"]), reply: z.string().max(30000),
 sourceReference: z.object({ materialId: z.string().max(200), title: z.string().max(300), fileName: z.string().max(300), chapter: z.string().max(300), page: z.string().max(100), excerpt: z.string().max(10000) }).strict().optional(),
};
const fits = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length <= NOTEBOOK_BYTES;
export const questionDraftSchema = z.object(fields).strict().refine(fits);
export const studyNoteSchema = z.object({ ...fields, id: z.uuid(), time: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
 topic: z.enum(["other", "sets", "cases", "model"]), cause: z.string().max(180),
 voided: z.boolean().optional(), correctedAt: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
}).strict().refine(n => !!n.question.trim()).refine(fits);
export async function readNotebookBody(req: Request): Promise<unknown> {
 if (!req.headers.get("content-type")?.includes("application/json")) throw Error("Invalid content type");
 if (Number(req.headers.get("content-length")) > NOTEBOOK_BYTES) throw Error("Payload too large");
 const reader = req.body?.getReader(); if (!reader) throw Error("Empty body");
 const chunks: Uint8Array[] = []; let length = 0;
 try {
  while (true) {
   const { value, done } = await reader.read(); if (done) break;
   length += value.byteLength;
   if (length > NOTEBOOK_BYTES) { await reader.cancel(); throw Error("Payload too large"); }
   chunks.push(value);
  }
 } finally { reader.releaseLock(); }
 const bytes = new Uint8Array(length); let offset = 0;
 for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
 return JSON.parse(new TextDecoder().decode(bytes));
}
