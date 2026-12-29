"use client";

import { api, useAction, useT } from "./client";

const values = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
};

export function LoginForm() {
  const t = useT();
  const { busy, error, run } = useAction();
  return (
    <form
      className="stack form-small"
      onSubmit={(e) => {
        const json = values(e);
        void run(async () => {
          const r = await api<{ mustChange: boolean }>("/api/login", { json });
          location.assign(r.mustChange ? "/staff/account" : "/staff");
        });
      }}
    >
      <label className="field"><span>{t("ইউজারনেম", "Username")}</span><input name="username" required autoComplete="username" autoCapitalize="none" /></label>
      <label className="field"><span>{t("পাসওয়ার্ড", "Password")}</span><input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>{t("লগইন", "Log in")}</button>
    </form>
  );
}

export function PasswordForm() {
  const t = useT();
  const { busy, error, run } = useAction();
  return (
    <form
      className="stack form-small"
      onSubmit={(e) => {
        const json = values(e);
        void run(async () => {
          await api("/api/account", { json });
          location.assign("/staff");
        });
      }}
    >
      <label className="field"><span>{t("বর্তমান পাসওয়ার্ড", "Current password")}</span><input name="current" type="password" required autoComplete="current-password" /></label>
      <label className="field"><span>{t("নতুন পাসওয়ার্ড (অন্তত ৮ অক্ষর)", "New password (at least 8 characters)")}</span><input name="next" type="password" required minLength={8} autoComplete="new-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>{t("পাসওয়ার্ড বদলান", "Change password")}</button>
    </form>
  );
}
