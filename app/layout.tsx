import "@fontsource-variable/anek-bangla/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { LangProvider } from "@/components/client";
import { databaseUrl } from "@/lib/db-url.mjs";
import { getLang, getT } from "@/lib/lang";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const [{ siteName }, t] = [await getSettings(), await getT()];
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return {
    metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
    title: { default: siteName, template: `%s | ${siteName}` },
    description: t("যেকোনো ইভেন্টের ফটো ফ্রেম বানিয়ে শেয়ার করুন। সবাই নিজের ছবিতে ফ্রেম বসিয়ে ডাউনলোড করতে পারবে।", "Make a photo frame for any event and share it. Everyone can put it on their own photo and download it."),
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body>
        <LangProvider lang={lang}>{databaseUrl() ? children : <Setup />}</LangProvider>
      </body>
    </html>
  );
}

function Setup() {
  return (
    <main className="narrow">
      <h1>আর একটি ধাপ বাকি: ডাটাবেস</h1>
      <p>এই সাইটের ডাটাবেস এখনো যুক্ত হয়নি। Vercel-এ এই project খুলে:</p>
      <ol>
        <li>Storage ট্যাবে যান</li>
        <li>Neon (Postgres) বেছে একটি database তৈরি করে এই project-এ connect করুন</li>
        <li>একইভাবে একটি Blob store connect করুন (ফ্রেমের ছবির জন্য)</li>
        <li>Deployments ট্যাব থেকে Redeploy করুন</li>
      </ol>
    </main>
  );
}
