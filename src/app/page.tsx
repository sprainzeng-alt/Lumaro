import { HomeContent } from "@/components/home-content";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/profile-schema";
export const dynamic = "force-dynamic";
export default async function Home() {
  const db = await createClient();
  let profile;
  if (db) {
    const {
      data: { user },
    } = await db.auth.getUser();
    if (user) {
      const { data } = await db
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      const parsed = profileSchema.safeParse(data);
      if (parsed.success) profile = parsed.data;
    }
  }
  return <HomeContent profile={profile} local={!db} />;
}
