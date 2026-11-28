import "server-only";
import { createClient } from "./supabase/server";
export async function studyAccount() {
  const db = await createClient();
  if (!db) return "device" as const;
  const { data, error } = await db.auth.getUser();
  return data.user && !error ? ("account" as const) : ("guest" as const);
}
