import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Tutor } from "@/components/tutor";

export const dynamic = "force-dynamic";

export default async function Learn() {
  const db = await createClient();
  let draftKey = "question",
    currentUnit = "";
  if (db) {
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user)
      return (
        <section className="panel">
          <h1>进入你的学习空间</h1>
          <Link className="button" href="/login">
            登录后继续
          </Link>
        </section>
      );
    draftKey = "question:" + user.id;
    const { data } = await db
      .from("profiles")
      .select("current_unit")
      .eq("user_id", user.id)
      .maybeSingle();
    currentUnit = data?.current_unit ?? "";
  }
  const enabled =
    (process.env.NODE_ENV === "development" || Boolean(db)) &&
    Boolean(
      process.env.TUTOR_MODEL &&
      process.env.TUTOR_ENDPOINT &&
      process.env.TUTOR_API_KEY,
    );
  return (
    <Tutor
      key={draftKey}
      draftKey={draftKey}
      currentUnit={currentUnit}
      localNotebook={!db}
      enabled={enabled}
    />
  );
}
