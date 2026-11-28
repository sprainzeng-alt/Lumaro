"use client";
import { useActionState, useState } from "react";
import { authenticate } from "@/app/actions";
export function AuthForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(authenticate, {});
  const [mode, setMode] = useState("login");
  return (
    <form action={action} className="panel auth-form">
      <div className="tabs">
        <button
          type="button"
          aria-pressed={mode === "login"}
          onClick={() => setMode("login")}
        >
          登录
        </button>
        <button
          type="button"
          aria-pressed={mode === "signup"}
          onClick={() => setMode("signup")}
        >
          注册
        </button>
      </div>
      <input type="hidden" name="mode" value={mode} />
      <label>
        邮箱
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
        />
      </label>
      <label>
        密码
        <input
          type="password"
          name="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="至少8位"
        />
      </label>
      <button className="button" disabled={!configured || pending}>
        {pending
          ? "处理中…"
          : mode === "login"
            ? "登录学习空间"
            : "创建学习账号"}
      </button>
      <p role="status" className={state.error ? "error" : "feedback"}>
        {state.error ?? state.success}
      </p>
    </form>
  );
}
