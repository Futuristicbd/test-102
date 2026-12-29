"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readMine, type Mine } from "@/lib/my-campaigns";
import { useT } from "./client";

export function MyList() {
  const t = useT();
  const [list, setList] = useState<Mine[] | null>(null);
  useEffect(() => setList(readMine()), []);
  if (!list) return null;
  if (!list.length) {
    return (
      <>
        <p>{t("এই ডিভাইস থেকে কোনো ক্যাম্পেইন বানানো হয়নি। অন্য ডিভাইসে বানালে সেখানকার গোপন লিংকটি খুলুন।", "No campaigns were made on this device. If you made one elsewhere, open its private link.")}</p>
        <Link className="btn primary" href="/create">{t("ক্যাম্পেইন বানান", "Create a campaign")}</Link>
      </>
    );
  }
  return (
    <ul className="rows">
      {list.map((m) => (
        <li key={m.id}>
          <strong>{m.title}</strong>
          <span className="row">
            <Link className="btn small" href={`/c/${m.slug}`}>{t("দেখুন", "Open")}</Link>
            <Link className="btn small" href={`/manage/${m.key}`} prefetch={false}>{t("এডিট ও হিসাব", "Edit and stats")}</Link>
          </span>
        </li>
      ))}
    </ul>
  );
}
