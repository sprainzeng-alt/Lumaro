import { createClient, cloudConfigured } from "@/lib/supabase/server";
import { handleTutor } from "@/lib/tutor-handler";
import { mkdir, open } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const maxDuration = 65;
async function reserveLocal() {
  const day = new Date().toISOString().slice(0, 10);
  const dir = path.join(process.cwd(), "private-data", "usage", day);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < 30; i++) {
    try {
      const file = await open(path.join(dir, String(i)), "wx");
      await file.close();
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
  return false;
}
export async function POST(req: Request) {
  const cloud = cloudConfigured();
  let db: Awaited<ReturnType<typeof createClient>> = null;
  return handleTutor(req, {
    development: process.env.NODE_ENV === "development", cloud,
    config: { key: process.env.TUTOR_API_KEY, model: process.env.TUTOR_MODEL, endpoint: process.env.TUTOR_ENDPOINT },
    authenticate: async () => {
      db = await createClient();
      if (!db) return false;
      const { data, error } = await db.auth.getUser();
      if (error) return false;
      return Boolean(data.user);
    },
    reserve: async () => {
      if (!cloud) return reserveLocal();
      if (!db) throw new Error("Authentication required");
      const { data, error } = await db.rpc("reserve_tutor_usage");
      if (error || typeof data !== "boolean") throw new Error("Quota unavailable");
      return data;
    },
    fetch,
  });
}
