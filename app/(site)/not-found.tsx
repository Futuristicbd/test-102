import Link from "next/link";
import { getT } from "@/lib/lang";

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="narrow">
      <h1>{t("এই পাতাটি নেই", "This page isn't here")}</h1>
      <p>{t("ক্যাম্পেইনটি শেষ বা বন্ধ হয়ে থাকতে পারে, অথবা লিংকে ভুল আছে।", "The campaign may have ended or been paused, or the link has a typo.")}</p>
      <Link className="btn" href="/">{t("প্রথম পাতায় যান", "Go to the home page")}</Link>
    </main>
  );
}
