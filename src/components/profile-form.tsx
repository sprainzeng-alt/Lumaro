"use client";
import { useActionState, useEffect, useState } from "react";
import type { saveProfile } from "@/app/actions";
import {
  defaultProfile,
  profileSchema,
  type StudyProfile,
} from "@/lib/profile-schema";
import { materials } from "@/lib/catalog";
export function ProfileForm({
  initial,
  canSave,
  saveAction,
}: {
  initial?: StudyProfile;
  canSave: boolean;
  saveAction?: typeof saveProfile;
}) {
  const [state, action, pending] = useActionState(
    saveAction ??
      (async () => ({ error: "离线档案只在本机保存。", success: undefined })),
    {},
  );
  const [localMessage, setLocalMessage] = useState("");
  const [profile, setProfile] = useState(initial ?? defaultProfile);
  const [ready, setReady] = useState(canSave);
  useEffect(() => {
    if (canSave) return;
    try {
      const raw = localStorage.getItem("study-profile-draft-v1");
      if (raw) {
        const parsed = profileSchema.safeParse(JSON.parse(raw));
        if (parsed.success) setProfile(parsed.data);
        else setLocalMessage("原有档案格式不完整，请检查后重新保存。");
      }
    } catch {
      setLocalMessage("未能读取本机档案，请检查浏览器存储设置。");
    } finally {
      setReady(true);
    }
  }, [canSave]);
  function saveDraft(form: HTMLFormElement) {
    const fd = new FormData(form);
    const parsed = profileSchema.safeParse({
      nickname: fd.get("nickname"),
      grade: fd.get("grade"),
      textbook: fd.get("textbook"),
      current_unit: fd.get("current_unit"),
      subjects: fd.getAll("subjects"),
      daily_minutes: fd.get("daily_minutes"),
    });
    if (!parsed.success) {
      setLocalMessage(parsed.error.issues[0].message);
      return;
    }
    try {
      localStorage.setItem(
        "study-profile-draft-v1",
        JSON.stringify(parsed.data),
      );
      window.dispatchEvent(new Event("lumora:study-updated"));
      setLocalMessage("草稿已保存在此浏览器，尚未同步云端。");
    } catch {
      setLocalMessage("浏览器无法保存草稿，请检查存储设置。");
    }
  }
  function loadDraft() {
    try {
      const value = profileSchema.parse(
        JSON.parse(localStorage.getItem("study-profile-draft-v1") ?? "null"),
      );
      setProfile(value);
      setLocalMessage("已恢复本机草稿。登录后请再次保存到账号。");
    } catch {
      setLocalMessage("未找到有效的本机草稿。");
    }
  }
  return (
    <form
      className="panel profile-form"
      action={canSave ? action : undefined}
      onSubmit={
        canSave
          ? undefined
          : (e) => {
              e.preventDefault();
              saveDraft(e.currentTarget);
            }
      }
    >
      <div className="section-heading">
        <h2>你的学习背景</h2>
        <span className="tag">{canSave ? "账号档案" : "本机草稿"}</span>
      </div>
      <div className="form-grid">
        <label>
          怎么称呼你
          <input
            name="nickname"
            required
            maxLength={30}
            value={profile.nickname}
            onChange={(e) =>
              setProfile({ ...profile, nickname: e.target.value })
            }
            placeholder="一个你喜欢的昵称"
          />
        </label>
        <label>
          年级
          <select
            name="grade"
            value={profile.grade}
            onChange={(e) =>
              setProfile({
                ...profile,
                grade: e.target.value as StudyProfile["grade"],
              })
            }
          >
            {["高一", "高二", "高三"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          数学教材
          <select name="textbook" value={profile.textbook} onChange={() => {}}>
            <option>人教A版 · 必修第一册</option>
          </select>
        </label>
        <label>
          当前数学进度
          <select
            name="current_unit"
            value={profile.current_unit}
            onChange={(e) =>
              setProfile({
                ...profile,
                current_unit: e.target.value as StudyProfile["current_unit"],
              })
            }
          >
            <option value="未设置">暂未设置</option>
            {materials[0].chapters.map((c) => (
              <option value={c.id} key={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>
          选科学习方向 <span className="muted">（尚未选科可先不选）</span>
        </legend>
        <div className="checkbox-row">
          {(["物理", "化学", "生物", "政治", "历史", "地理"] as const).map(
            (s) => (
              <label key={s}>
                <input
                  type="checkbox"
                  name="subjects"
                  value={s}
                  checked={profile.subjects.includes(s)}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      subjects: e.target.checked
                        ? [...profile.subjects, s]
                        : profile.subjects.filter((x) => x !== s),
                    })
                  }
                />
                {s}
              </label>
            ),
          )}
        </div>
      </fieldset>
      <label className="minutes">
        每天希望用于针对性复习的时间
        <input
          type="number"
          name="daily_minutes"
          min={5}
          max={180}
          value={profile.daily_minutes}
          onChange={(e) =>
            setProfile({ ...profile, daily_minutes: Number(e.target.value) })
          }
        />
        分钟
      </label>
      <div className="notice">
        当前进度用于确定教学范围，不代表这些章节已经掌握。掌握情况将由实际作答逐步建立。
      </div>
      <div className="button-row">
        <button className="button" disabled={pending || !ready} type="submit">
          {pending ? "保存中…" : canSave ? "保存到我的账号" : "保存本机草稿"}
        </button>
        <button className="button outline" type="button" onClick={loadDraft}>
          恢复本机草稿
        </button>
      </div>
      <p role="status" className={state.error ? "error" : "feedback"}>
        {state.error ?? state.success ?? localMessage}
      </p>
    </form>
  );
}
