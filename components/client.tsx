"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { errorText, makeT, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("bn");
export const LangProvider = ({ lang, children }: { lang: Lang; children: ReactNode }) => (
  <LangContext.Provider value={lang}>{children}</LangContext.Provider>
);
export const useLang = () => useContext(LangContext);
export const useT = () => makeT(useLang());

export class RequestError extends Error {}

/** Calls our API. Failures throw a RequestError whose message is a code for errorText(). */
export async function api<R = unknown>(
  url: string,
  { method = "POST", json, blob, manageKey }: { method?: string; json?: unknown; blob?: Blob; manageKey?: string } = {},
): Promise<R> {
  const headers: Record<string, string> = {};
  if (json !== undefined) headers["Content-Type"] = "application/json";
  if (blob) headers["Content-Type"] = "application/octet-stream";
  if (manageKey) headers["x-manage-key"] = manageKey;
  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: blob ?? (json === undefined ? undefined : JSON.stringify(json)) });
  } catch {
    throw new RequestError("network");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new RequestError(res.status === 413 ? "imageLarge" : (data.error ?? "server"));
  return data;
}

/** Runs one action at a time and keeps its error text. */
export function useAction() {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      if (!(e instanceof RequestError)) console.error(e);
      setError(errorText(e instanceof RequestError ? e.message : "server", t));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run, setError };
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // In-app browsers (Facebook, Messenger) often have no clipboard API.
    const el = document.createElement("textarea");
    el.value = text;
    el.style.cssText = "position:fixed;opacity:0";
    document.body.append(el);
    el.select();
    document.execCommand("copy");
    el.remove();
  }
}

export function CopyButton({ text, children, className = "btn" }: { text: string; children: ReactNode; className?: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-live="polite"
      onClick={async () => {
        await copyText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? t("কপি হয়েছে", "Copied") : children}
    </button>
  );
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new RequestError("imageType"));
    img.src = src;
  });
}

export const toBlob = (c: HTMLCanvasElement, type = "image/png", quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new RequestError("imageLarge"))), type, quality),
  );
