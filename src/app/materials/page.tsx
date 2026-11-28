import { LocalMaterials } from "@/components/local-materials";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const dynamic = "force-dynamic";
export default async function MaterialsPage() {
  const db = await createClient();
  if (!db) return <LocalMaterials />;
  const { data: { user } } = await db.auth.getUser();
  if (!user) return <section className="panel"><h1>进入你的学习空间</h1><Link className="button" href="/login">登录后继续</Link></section>;
  return <LocalMaterials storage="account" draftKey={"question:" + user.id} />;
}
