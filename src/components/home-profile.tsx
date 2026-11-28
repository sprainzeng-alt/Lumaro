"use client";
import { useEffect, useState } from "react";
import { materials } from "@/lib/catalog";
import { profileSchema, type StudyProfile } from "@/lib/profile-schema";

export function HomeProfile({
  initial,
  local,
}: {
  initial?: StudyProfile;
  local: boolean;
}) {
  const [profile, setProfile] = useState(initial);
  useEffect(() => {
    if (!local) return;
    function refresh() {
      try {
        const value = JSON.parse(localStorage.getItem("study-profile-draft-v1") || "null");
        const parsed = profileSchema.safeParse(value);
        setProfile(parsed.success ? parsed.data : undefined);
      } catch { setProfile(undefined); }
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("lumora:study-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("lumora:study-updated", refresh);
    };
  }, [local]);
  if (!profile) return <p>高一数学</p>;
  const current = materials[0].chapters.find(
    (c) => c.id === profile.current_unit,
  );
  return (
    <p>
      {profile.nickname} · {profile.grade}数学 ·{" "}
      {current ? current.title + " · " : ""}每日 {profile.daily_minutes} 分钟
    </p>
  );
}
