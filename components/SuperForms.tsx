"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { T } from "@/lib/i18n";
import type { Limits, Settings } from "@/lib/settings";
import { api, useAction, useT } from "./client";

const randomPassword = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"[n % 54]).join("");

export function ModerateButtons({ id, status, featured, reported }: { id: string; status: string; featured: boolean; reported: boolean }) {
  const t = useT();
  const router = useRouter();
  const { busy, error, run } = useAction();
  const send = (json: unknown) =>
    run(async () => {
      await api(`/api/campaigns/${id}/moderate`, { json });
      router.refresh();
    });
  const withNote = (to: string) => {
    const note = prompt(t("কারণ লিখুন (ক্যাম্পেইনের মালিক দেখবেন):", "Reason (the campaign's owner will see it):"));
    if (note !== null) void send({ status: to, note });
  };
  return (
    <span className="row">
      {status !== "published" && status !== "paused" && (
        <button className="btn small" disabled={busy} onClick={() => send({ status: "published" })}>{t("অনুমোদন", "Approve")}</button>
      )}
      {status === "published" && reported && (
        <button className="btn small" disabled={busy} onClick={() => send({ status: "published" })}>{t("ঠিক আছে", "Dismiss reports")}</button>
      )}
      {status === "pending" && <button className="btn small" disabled={busy} onClick={() => withNote("rejected")}>{t("ফিরিয়ে দিন", "Reject")}</button>}
      {status === "published" && (
        <button className="btn small" disabled={busy} aria-pressed={featured} onClick={() => send({ featured: !featured })}>
          {featured ? t("আগে দেখানো বন্ধ", "Unfeature") : t("সবার আগে দেখান", "Feature")}
        </button>
      )}
      {status !== "hidden" && <button className="btn small danger" disabled={busy} onClick={() => withNote("hidden")}>{t("সরিয়ে দিন", "Take down")}</button>}
      {error && <span className="error" role="alert">{error}</span>}
    </span>
  );
}

export function NewAdminForm() {
  const t = useT();
  const router = useRouter();
  const { busy, error, run } = useAction();
  const [made, setMade] = useState<{ username: string; password: string } | null>(null);
  return (
    <section className="panel">
      <h2>{t("নতুন admin", "New admin")}</h2>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const { username, displayName } = Object.fromEntries(new FormData(form)) as Record<string, string>;
          const password = randomPassword();
          void run(async () => {
            await api("/api/admins", { json: { username, displayName, password } });
            setMade({ username: username.trim().toLowerCase(), password });
            form.reset();
            router.refresh();
          });
        }}
      >
        <label className="field"><span>{t("নাম", "Name")}</span><input name="displayName" maxLength={100} /></label>
        <label className="field"><span>{t("ইউজারনেম (ইংরেজিতে)", "Username")}</span><input name="username" required maxLength={30} autoCapitalize="none" autoComplete="off" /></label>
        <button className="btn primary" disabled={busy}>{t("Admin যোগ করুন", "Add admin")}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {made && <OneTimePassword {...made} />}
    </section>
  );
}

function OneTimePassword({ username, password }: { username: string; password: string }) {
  const t = useT();
  return (
    <p className="note" role="status">
      {t("এটি একবারই দেখা যাবে, admin-কে পাঠিয়ে দিন। প্রথম লগইনে তিনি নিজের পাসওয়ার্ড দেবেন।", "Shown only once, so send it to the admin now. They'll set their own password at first login.")}
      <br />
      {t("ইউজারনেম", "Username")}: <code>{username}</code>, {t("পাসওয়ার্ড", "password")}: <code data-testid="temp-password">{password}</code>
    </p>
  );
}

const limitFields = (t: T): { key: keyof Limits; label: string }[] => [
  { key: "maxCampaigns", label: t("সর্বোচ্চ ক্যাম্পেইন", "Most campaigns") },
  { key: "maxFrames", label: t("প্রতি ক্যাম্পেইনে সর্বোচ্চ ফ্রেম", "Most frames per campaign") },
  { key: "maxCaptions", label: t("প্রতি ক্যাম্পেইনে সর্বোচ্চ ক্যাপশন", "Most captions per campaign") },
  { key: "storageMB", label: t("স্টোরেজ (MB)", "Storage (MB)") },
  { key: "expiryDays", label: t("ক্যাম্পেইন কত দিন চলবে (০ = সবসময়)", "Days a campaign runs (0 = no limit)") },
  { key: "canCreate", label: t("ক্যাম্পেইন বানাতে পারবেন", "Can create campaigns") },
  { key: "canEdit", label: t("ক্যাম্পেইন ও ফ্রেম বদলাতে পারবেন", "Can edit campaigns and frames") },
  { key: "canDelete", label: t("ক্যাম্পেইন মুছতে পারবেন", "Can delete campaigns") },
  { key: "canCustomSlug", label: t("লিংক নিজে ঠিক করতে পারবেন", "Can choose the link") },
  { key: "requireApproval", label: t("প্রকাশের আগে অনুমোদন লাগবে", "Needs approval before publishing") },
];

export function AdminForm({ user, defaults }: {
  user: { id: string; username: string; display_name: string; note: string; is_active: boolean; overrides: Partial<Limits> };
  defaults: Limits;
}) {
  const t = useT();
  const router = useRouter();
  const { busy, error, run } = useAction();
  const [name, setName] = useState(user.display_name);
  const [note, setNote] = useState(user.note);
  const [over, setOver] = useState<Record<string, string | number | boolean | undefined>>(user.overrides);
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState(false);
  const url = `/api/admins/${user.id}`;
  const yes = t("হ্যাঁ", "Yes");
  const no = t("না", "No");

  return (
    <>
      <div className="row">
        <button
          className="btn small"
          disabled={busy}
          onClick={() =>
            confirm(t("পুরনো পাসওয়ার্ড আর কাজ করবে না। নতুন পাসওয়ার্ড বানাবেন?", "The old password stops working. Make a new one?")) &&
            run(async () => {
              const p = randomPassword();
              await api(url, { method: "PATCH", json: { password: p } });
              setPassword(p);
            })
          }
        >
          {t("পাসওয়ার্ড রিসেট", "Reset password")}
        </button>
        <button
          className="btn small"
          disabled={busy}
          onClick={() =>
            (!user.is_active || confirm(t("তিনি সাথে সাথে লগআউট হবেন এবং তাঁর সব ক্যাম্পেইন লুকিয়ে যাবে। বন্ধ করবেন?", "They're logged out at once and all their campaigns are hidden. Disable this admin?"))) &&
            run(async () => {
              await api(url, { method: "PATCH", json: { isActive: !user.is_active } });
              router.refresh();
            })
          }
        >
          {user.is_active ? t("Admin বন্ধ করুন", "Disable admin") : t("আবার চালু করুন", "Enable admin")}
        </button>
        <button
          className="btn small danger"
          disabled={busy}
          onClick={() =>
            confirm(t("Admin এবং তাঁর সব ক্যাম্পেইন চিরতরে মুছে যাবে। মুছবেন?", "This permanently deletes the admin and all their campaigns. Delete?")) &&
            run(async () => {
              await api(url, { method: "DELETE" });
              router.push("/staff/admins");
              router.refresh();
            })
          }
        >
          {t("মুছে ফেলুন", "Delete")}
        </button>
      </div>
      {password && <OneTimePassword username={user.username} password={password} />}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(false);
          void run(async () => {
            await api(url, { method: "PATCH", json: { overrides: over, displayName: name, note } });
            setSaved(true);
          });
        }}
      >
        <label className="field"><span>{t("নাম", "Name")}</span><input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field"><span>{t("নোট (শুধু আপনি দেখবেন)", "Note (only you see this)")}</span><input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></label>
        <h2>{t("এই admin-এর সীমা", "This admin's limits")}</h2>
        <p className="hint">{t("না বদলালে সেটিংসের সাধারণ নিয়ম চলবে।", "Anything you don't change follows the general settings.")}</p>
        {limitFields(t).map(({ key, label }) => {
          const def = defaults[key];
          return (
            <label key={key} className="field side">
              <span>{label}</span>
              {typeof def === "boolean" ? (
                <select
                  value={over[key] === undefined ? "" : String(over[key])}
                  onChange={(e) => setOver({ ...over, [key]: e.target.value === "" ? undefined : e.target.value === "true" })}
                >
                  <option value="">{t(`সাধারণ (${def ? yes : no})`, `General (${def ? yes : no})`)}</option>
                  <option value="true">{yes}</option>
                  <option value="false">{no}</option>
                </select>
              ) : (
                <input type="number" min={0} placeholder={t(`সাধারণ (${def})`, `General (${def})`)} value={String(over[key] ?? "")} onChange={(e) => setOver({ ...over, [key]: e.target.value })} />
              )}
            </label>
          );
        })}
        {error && <p className="error" role="alert">{error}</p>}
        {saved && <p className="ok" role="status">{t("সেভ হয়েছে", "Saved")}</p>}
        <button className="btn primary" disabled={busy}>{t("সেভ করুন", "Save")}</button>
      </form>
    </>
  );
}

type Flat = Omit<Settings, "adminLimits">;
export function SettingsForm({ initial }: { initial: Settings }) {
  const t = useT();
  const router = useRouter();
  const { busy, error, run } = useAction();
  const [s, setS] = useState(initial);
  const [saved, setSaved] = useState(false);

  const input = (label: string, value: string | number | boolean, onChange: (v: string | boolean) => void) =>
    typeof value === "boolean" ? (
      <label key={label} className="check"><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} /><span>{label}</span></label>
    ) : (
      <label key={label} className="field side">
        <span>{label}</span>
        <input type={typeof value === "number" ? "number" : "text"} min={0} value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
  // Number inputs stay numbers so the field type doesn't flip while typing.
  const field = (key: keyof Flat, label: string) =>
    input(label, s[key], (v) => setS({ ...s, [key]: typeof s[key] === "number" ? Number(v) : v }));

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(false);
        void run(async () => {
          await api("/api/settings", { method: "PUT", json: s });
          setSaved(true);
          router.refresh();
        });
      }}
    >
      <h2>{t("সাইট", "Site")}</h2>
      {field("siteName", t("সাইটের নাম", "Site name"))}
      {field("footerText", t("নিচের লেখা", "Footer text"))}
      {field("showExplore", t("সব ক্যাম্পেইনের তালিকা দেখান", "Show the public campaign list"))}
      {field("maintenance", t("সাইট সাময়িক বন্ধ রাখুন (admin-রা দেখতে পাবেন)", "Maintenance mode (admins can still see the site)"))}

      <h2>{t("সাধারণ মানুষের ক্যাম্পেইন", "Campaigns from the public")}</h2>
      {field("openCreation", t("অ্যাকাউন্ট ছাড়াই যে কেউ ক্যাম্পেইন বানাতে পারবেন", "Anyone can create a campaign without an account"))}
      {field("publicReview", t("প্রকাশের আগে আমার অনুমোদন লাগবে", "I approve them before they're published"))}
      {field("publicPerDay", t("একজন দিনে কয়টি বানাতে পারবেন", "Campaigns per person per day"))}
      {field("publicMaxFrames", t("প্রতি ক্যাম্পেইনে সর্বোচ্চ ফ্রেম", "Most frames per campaign"))}
      {field("publicMaxCaptions", t("প্রতি ক্যাম্পেইনে সর্বোচ্চ ক্যাপশন", "Most captions per campaign"))}
      {field("publicExpiryDays", t("ক্যাম্পেইন কত দিন চলবে (০ = সবসময়)", "Days a campaign runs (0 = no limit)"))}
      {field("autoHideReports", t("কয়টি রিপোর্টে নিজে থেকে লুকাবে (০ = কখনো না)", "Reports before a campaign is hidden for review (0 = never)"))}

      <h2>{t("সব admin-এর সাধারণ নিয়ম", "General limits for admins")}</h2>
      {limitFields(t).map(({ key, label }) =>
        input(label, s.adminLimits[key], (v) =>
          setS({ ...s, adminLimits: { ...s.adminLimits, [key]: typeof s.adminLimits[key] === "number" ? Number(v) : v } }),
        ),
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {saved && <p className="ok" role="status">{t("সেভ হয়েছে", "Saved")}</p>}
      <button className="btn primary" disabled={busy}>{t("সেভ করুন", "Save")}</button>
    </form>
  );
}
