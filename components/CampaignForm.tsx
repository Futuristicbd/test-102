"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Editable } from "@/lib/campaigns";
import { COLORS, DEFAULT_COLOR, type Color } from "@/lib/colors";
import { HEIGHT, shapeOf, WIDTH } from "@/lib/draw-frame";
import { readMine, saveMine } from "@/lib/my-campaigns";
import type { Limits } from "@/lib/settings";
import { api, CopyButton, loadImage, RequestError, toBlob, useAction, useT } from "./client";
import { FrameMaker } from "./FrameMaker";
import { SharePanel } from "./SharePanel";

type Props = {
  limits: Pick<Limits, "maxFrames" | "maxCaptions" | "canCustomSlug" | "expiryDays" | "requireApproval">;
  staff: boolean;
  initial?: Editable;
  manageKey?: string;
};
type Created = { id: string; slug: string; status: string; manageKey: string | null };

/** Shrinks to 1080px in the browser: faster on mobile data, and under the server's size limit. */
async function prepare(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const shape = shapeOf(img.width, img.height);
    if (!shape) throw new RequestError("imageShape");
    const height = HEIGHT[shape];
    const c = document.createElement("canvas");
    c.width = WIDTH;
    c.height = height;
    const g = c.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(img, 0, 0, WIDTH, height);
    const px = g.getImageData(0, 0, WIDTH, height).data;
    let clear = false;
    for (let i = 3; i < px.length && !clear; i += 4) clear = px[i] < 250;
    if (!clear) throw new RequestError("imageOpaque");
    // Safari can't write WebP and gives a PNG instead, which is fine too.
    return await toBlob(c, "image/webp", 0.95);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CampaignForm({ limits, staff, initial, manageKey }: Props) {
  const t = useT();
  const router = useRouter();
  const upload = useRef<HTMLInputElement>(null);
  const [frames, setFrames] = useState<string[]>(initial?.frames ?? []);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [organizer, setOrganizer] = useState(initial?.organizer ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [captions, setCaptions] = useState<string[]>(initial?.captions.length ? initial.captions : [""]);
  const [color, setColor] = useState(initial?.color ?? DEFAULT_COLOR);
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [endsOn, setEndsOn] = useState(initial?.endsOn ?? "");
  const [listed, setListed] = useState(initial?.listed ?? true);
  const [making, setMaking] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const [saved, setSaved] = useState("");
  const frameAction = useAction();
  const submit = useAction();

  async function addFrame(blob: Blob) {
    const { id } = await api<{ id: string }>("/api/frames", { blob: await prepare(blob), manageKey });
    setFrames((f) => [...f, id]);
  }

  const save = () =>
    submit.run(async () => {
      setSaved("");
      const json = { title, organizer, description, color, slug, endsOn, listed, frames, captions };
      if (initial) {
        const r = await api<{ slug: string; status: string }>(`/api/campaigns/${initial.id}`, { method: "PUT", json, manageKey });
        setSlug(r.slug);
        setSaved(
          r.status === "pending"
            ? t("সেভ হয়েছে। অনুমোদনের পর আবার সবাই দেখতে পাবে।", "Saved. It goes public again after review.")
            : t("সেভ হয়েছে", "Saved"),
        );
        router.refresh();
        return;
      }
      const c = await api<Created>("/api/campaigns", { json });
      if (c.manageKey) saveMine([{ id: c.id, slug: c.slug, title, key: c.manageKey }, ...readMine()]);
      setCreated(c);
      window.scrollTo(0, 0);
    });

  if (created) return <Launched c={created} title={title} />;

  const full = frames.length >= limits.maxFrames;
  return (
    <form
      className="campaign-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <section>
        <h2>{t("ক্যাম্পেইনের নাম", "Campaign name")}</h2>
        <label className="field">
          <span className="sr">{t("ক্যাম্পেইনের নাম", "Campaign name")}</span>
          <input
            className="input-big"
            required
            minLength={2}
            maxLength={100}
            value={title}
            placeholder={t("যেমন: বিজয় দিবস ২০২৬", "For example: Victory Day 2026")}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
      </section>

      <section>
        <h2>{t("ফ্রেম", "Frames")}</h2>
        {frames.length > 0 && (
          <ul className="frame-list">
            {frames.map((id, i) => (
              <li key={id}>
                <img className="sitter" src={`/api/frames/${id}?thumb`} alt={t(`ফ্রেম ${i + 1}`, `Frame ${i + 1}`)} />
                {i === 0 ? (
                  <span className="hint">{t("শেয়ার করলে এটি দেখাবে", "Shown when shared")}</span>
                ) : (
                  <button type="button" className="text-btn" onClick={() => setFrames([id, ...frames.filter((f) => f !== id)])}>
                    {t("প্রথমে আনুন", "Move first")}
                  </button>
                )}
                <button type="button" className="text-btn danger" onClick={() => setFrames(frames.filter((f) => f !== id))}>
                  {t("সরান", "Remove")}
                </button>
              </li>
            ))}
          </ul>
        )}
        {full ? (
          <p className="hint">{t("ফ্রেমের সীমা পূর্ণ হয়েছে।", "You've added the maximum number of frames.")}</p>
        ) : (
          <>
            <div className="row">
              <button type="button" className="btn" aria-expanded={making} onClick={() => setMaking(!making)}>
                {t("এখানেই ফ্রেম বানান", "Make a frame here")}
              </button>
              <button type="button" className="btn" disabled={frameAction.busy} onClick={() => upload.current?.click()}>
                {frameAction.busy ? t("আপলোড হচ্ছে…", "Uploading…") : t("নিজের ফ্রেম আপলোড", "Upload your own")}
              </button>
              <input
                ref={upload}
                type="file"
                accept="image/png,image/webp"
                multiple
                hidden
                data-testid="frame"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])].slice(0, limits.maxFrames - frames.length);
                  e.target.value = "";
                  void frameAction.run(async () => {
                    for (const f of files) await addFrame(f);
                  });
                }}
              />
            </div>
            <p className="hint">
              {t("আপলোড করলে PNG দিন, ছবির জায়গাটা transparent রেখে। সাইজ: square 1080×1080 বা portrait 1080×1350।", "Upload a PNG with a transparent area for the photo. Size: square 1080×1080 or portrait 1080×1350.")}
            </p>
          </>
        )}
        {frameAction.error && <p className="error" role="alert">{frameAction.error}</p>}
        {making && !full && (
          <FrameMaker
            title={title}
            onDone={addFrame}
          />
        )}
      </section>

      <section>
        <h2>{t("ক্যাপশন", "Captions")}</h2>
        <p className="hint">{t("সবাই এক চাপে কপি করে নিজের পোস্টে দেবে।", "People copy these into their posts with one tap.")}</p>
        {captions.map((c, i) => (
          <div key={i} className="caption-input">
            <textarea
              rows={3}
              maxLength={2000}
              value={c}
              aria-label={t(`ক্যাপশন ${i + 1}`, `Caption ${i + 1}`)}
              placeholder={t("পোস্টের লেখা আর হ্যাশট্যাগ", "Post text and hashtags")}
              onChange={(e) => setCaptions(captions.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {captions.length > 1 && (
              <button type="button" className="text-btn danger" onClick={() => setCaptions(captions.filter((_, j) => j !== i))}>
                {t("সরান", "Remove")}
              </button>
            )}
          </div>
        ))}
        {captions.length < limits.maxCaptions && (
          <button type="button" className="btn small" onClick={() => setCaptions([...captions, ""])}>
            {t("আরেকটি ক্যাপশন", "Add another caption")}
          </button>
        )}
      </section>

      <details open={!!initial}>
        <summary>{t("আরও সেটিংস (চাইলে)", "More options")}</summary>
        <div className="stack">
          <label className="field">
            <span>{t("আয়োজক", "Organizer")}</span>
            <input maxLength={100} value={organizer} onChange={(e) => setOrganizer(e.target.value)} />
          </label>
          <label className="field">
            <span>{t("বিবরণ", "Description")}</span>
            <textarea rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <fieldset className="chips">
            <legend>{t("পেজের রং", "Page colour")}</legend>
            {(Object.keys(COLORS) as Color[]).map((c) => (
              <button key={c} type="button" className="swatch" aria-label={c} aria-pressed={color === c} style={{ background: COLORS[c] }} onClick={() => setColor(c)} />
            ))}
          </fieldset>
          {limits.canCustomSlug && (
            <label className="field">
              <span>{t("লিংকের শেষ অংশ (ইংরেজিতে)", "End of the link")}</span>
              <span className="prefixed">
                <span>/c/</span>
                <input
                  value={slug}
                  maxLength={60}
                  placeholder="victory-day"
                  autoCapitalize="none"
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                />
              </span>
              {initial && <span className="hint">{t("লিংক বদলালে পুরনো লিংক আর কাজ করবে না।", "If you change this, the old link stops working.")}</span>}
            </label>
          )}
          <label className="field">
            <span>{t("শেষ দিন", "Last day")}</span>
            <input type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
            <span className="hint">
              {limits.expiryDays > 0
                ? t(`সর্বোচ্চ ${limits.expiryDays} দিন চলবে।`, `Runs for at most ${limits.expiryDays} days.`)
                : t("খালি রাখলে সবসময় চলবে।", "Leave empty to keep it running.")}
            </span>
          </label>
          <label className="check">
            <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} />
            <span>{t("সাইটের ক্যাম্পেইন তালিকায় দেখান", "Show it in the site's campaign list")}</span>
          </label>
        </div>
      </details>

      <div className="submit">
        {submit.error && <p className="error" role="alert">{submit.error}</p>}
        {saved && <p className="ok" role="status">{saved}</p>}
        <button className="btn primary big" disabled={submit.busy || frameAction.busy}>
          {initial
            ? submit.busy ? t("সেভ হচ্ছে…", "Saving…") : t("সেভ করুন", "Save")
            : submit.busy ? t("চালু হচ্ছে…", "Launching…") : t("ক্যাম্পেইন চালু করুন", "Launch campaign")}
        </button>
        {!initial && !staff && (
          <p className="hint">{t("অ্যাকাউন্ট লাগবে না। অন্যের কপিরাইট বা আপত্তিকর কিছু দেবেন না।", "No account needed. Don't post offensive content or work you don't have rights to.")}</p>
        )}
      </div>
    </form>
  );
}

function Launched({ c, title }: { c: Created; title: string }) {
  const t = useT();
  const pending = c.status === "pending";
  return (
    <div className="launched">
      <h1>{pending ? t("জমা হয়েছে", "Submitted") : t("ক্যাম্পেইন চালু হয়েছে", "Your campaign is live")}</h1>
      <p>
        {pending
          ? t("অনুমোদন হলে এই লিংকে সবাই ক্যাম্পেইনটি দেখতে পাবে।", "Once it's approved, everyone can open it at this link.")
          : t("এই লিংক সবার সাথে শেয়ার করুন।", "Share this link with everyone.")}
      </p>
      <SharePanel slug={c.slug} title={title} />
      {c.manageKey && (
        <div className="secret">
          <h2>{t("এই গোপন লিংকটি নিজের কাছে রাখুন", "Keep this private link for yourself")}</h2>
          <p>
            {t(
              "ক্যাম্পেইন বদলাতে, বন্ধ করতে বা মুছতে এটি লাগবে। হারালে আর উদ্ধার করা যাবে না, আর যার কাছে থাকবে সে-ই বদলাতে পারবে।",
              "You need it to edit, pause or delete the campaign. It can't be recovered, and anyone who has it can make changes.",
            )}
          </p>
          <CopyButton className="btn" text={typeof location === "undefined" ? "" : `${location.origin}/manage/${c.manageKey}`}>
            {t("গোপন লিংক কপি", "Copy private link")}
          </CopyButton>
        </div>
      )}
      <div className="row">
        {!pending && <a className="btn primary" href={`/c/${c.slug}`}>{t("ক্যাম্পেইন দেখুন", "Open campaign")}</a>}
        <a className="btn" href={c.manageKey ? `/manage/${c.manageKey}` : `/staff/campaigns/${c.id}`}>{t("এডিট ও হিসাব", "Edit and stats")}</a>
      </div>
    </div>
  );
}
