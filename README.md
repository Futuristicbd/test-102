# FrameMela

যেকোনো ইভেন্টের ফটো ফ্রেম বানিয়ে শেয়ার করুন। সবাই নিজের ছবিতে ফ্রেম বসিয়ে square বা portrait সাইজে ডাউনলোড করতে পারবে, ক্যাপশনসহ।

A Twibbonize-style photo frame site: Next.js, Postgres (Neon) and Vercel Blob. Bangla first, with an English switch.

## কে কী করতে পারে

| | কাজ |
|---|---|
| **যে কেউ** | লিংক খুলে ছবি দেওয়া, ফ্রেম বদলানো, টানা/জুম/ঘোরানো, ক্যাপশন কপি, ডাউনলোড, সরাসরি পোস্ট। ছবি ফোনেই থাকে, সার্ভারে যায় না। |
| **যে কেউ (অ্যাকাউন্ট ছাড়া)** | নতুন ক্যাম্পেইন চালু। সাথে একটি গোপন লিংক পান, সেটি দিয়ে এডিট, সাময়িক বন্ধ, মুছে ফেলা ও হিসাব দেখা যায়। |
| **Admin** | প্রতিটি ইভেন্টের জন্য আলাদা পেজ: নিজস্ব লিংক, রং, ফ্রেম, ক্যাপশন, শেষ দিন। শুধু নিজের ক্যাম্পেইন দেখেন। |
| **Super admin** | Admin যোগ/বন্ধ/মুছে ফেলা, প্রত্যেকের আলাদা সীমা, অনুমোদন, রিপোর্ট দেখা, ক্যাম্পেইন সরানো, সাইটের সেটিংস, কাজের লগ। |

ডিজাইনার না থাকলে সাইটের ভেতরেই ফ্রেম বানানো যায় (৫টি ধরন, রং, লেখা, লোগো)।
ফ্রেম দুই সাইজে হয়: square 1080×1080 (1:1) আর portrait 1080×1350 (4:5)। এক ক্যাম্পেইনে দুটোই রাখা যায়। নিজের ফ্রেম আপলোড করলে এই অনুপাতের PNG/WebP লাগবে, ছবির জায়গাটা transparent রেখে।

## Deploy on Vercel

1. Import this repo as a Vercel project.
2. **Storage → Neon (Postgres)**: create a database and connect it to the project (adds `DATABASE_URL`).
3. **Storage → Blob**: create a store and connect it (adds `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN`).
4. Add environment variables: `APP_SECRET` (long random string), `SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD`.
5. Redeploy. The build creates the tables and the first super admin.
6. Log in at `/login`. You must choose a new password the first time.

Until a database is connected, the site shows a page with these steps.

## Run locally

Needs Node 22+ and Postgres. Without Blob, set `STORAGE_DIR` and images go to that folder.

```bash
cp .env.example .env.local   # then edit it
npm install
set -a; . ./.env.local; set +a
npm run db:migrate
npm run dev
```

## Test

`tests/e2e.mjs` drives a real browser through every role. It needs a running server with a **fresh** database
(and `INSECURE_COOKIES=1` when testing `next start` over plain http):

```bash
BASE_URL=http://localhost:3000 npm run test:e2e
```

## How it is put together

- `migrations/` SQL files, applied once each by `scripts/migrate.mjs` at build time. Add a new file, never edit an old one.
- `lib/campaigns.ts` all campaign reads, writes and permission checks.
- `lib/settings.ts` site settings and admin limits. An admin's own limits override the general ones.
- `lib/draw-frame.ts` the frame maker. `components/Editor.tsx` the photo editor.
- `lib/i18n.ts` texts are written in place as `t("বাংলা", "English")`.

Good to know:

- Vercel rejects request bodies over 4.5 MB, so frames are shrunk to 1080 px in the browser first.
- Frames are served from our own domain (`/api/frames/…`). From another domain the canvas couldn't be downloaded.
- The private manage link and session tokens are stored only as hashes; a lost manage link can't be recovered, but a super admin can still edit the campaign.
- Views and downloads are counted per visitor using a keyed hash of the IP address. The address itself is not stored.
