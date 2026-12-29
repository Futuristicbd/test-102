"use client";

import { useRouter } from "next/navigation";
import { api, useLang, useT } from "./client";

export function LangSwitch() {
  const lang = useLang();
  const router = useRouter();
  const next = lang === "bn" ? "en" : "bn";
  return (
    <button
      type="button"
      className="text-btn"
      lang={next}
      onClick={() => {
        document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      {next === "en" ? "English" : "বাংলা"}
    </button>
  );
}

export function LogoutButton() {
  const t = useT();
  return (
    <button type="button" className="text-btn" onClick={() => api("/api/logout").finally(() => location.assign("/"))}>
      {t("লগআউট", "Log out")}
    </button>
  );
}
