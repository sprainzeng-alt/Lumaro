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
    try {
      const value = JSON.parse(
        localStorage.getItem("study-profile-draft-v1") || "null",
      );
      const parsed = profileSchema.safeParse(value);
      if (parsed.success) setProfile(parsed.data);
    } catch {}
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
