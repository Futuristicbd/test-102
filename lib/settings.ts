import { cache } from "react";
import { db } from "./db";
import { databaseUrl } from "./db-url.mjs";

export type Limits = {
  maxCampaigns: number;
  maxFrames: number;
  maxCaptions: number;
  storageMB: number;
  expiryDays: number; // 0 = never
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canCustomSlug: boolean;
  requireApproval: boolean;
};

export type Settings = {
  siteName: string;
  footerText: string;
  openCreation: boolean;
  publicReview: boolean;
  showExplore: boolean;
  maintenance: boolean;
  autoHideReports: number;
  publicPerDay: number;
  publicMaxFrames: number;
  publicMaxCaptions: number;
  publicExpiryDays: number; // 0 = never
  adminLimits: Limits;
};

export const DEFAULTS: Settings = {
  siteName: "FrameMela",
  footerText: "",
  openCreation: true,
  publicReview: false,
  showExplore: true,
  maintenance: false,
  autoHideReports: 5,
  publicPerDay: 20,
  publicMaxFrames: 5,
  publicMaxCaptions: 5,
  publicExpiryDays: 0,
  adminLimits: {
    maxCampaigns: 50,
    maxFrames: 10,
    maxCaptions: 10,
    storageMB: 200,
    expiryDays: 0,
    canCreate: true,
    canEdit: true,
    canDelete: true,
    canCustomSlug: true,
    requireApproval: false,
  },
};

export const getSettings = cache(async (): Promise<Settings> => {
  if (!databaseUrl()) return DEFAULTS;
  const [row] = await db()`select data from settings where id = 1`;
  const data = (row?.data ?? {}) as Partial<Settings>;
  return { ...DEFAULTS, ...data, adminLimits: { ...DEFAULTS.adminLimits, ...data.adminLimits } };
});

/** Keeps only known keys with the right type. Empty values are dropped, so the default applies. */
export function cleanShape<T extends object>(shape: T, input: unknown): Partial<T> {
  const src = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, def] of Object.entries(shape)) {
    const v = src[key];
    if (v === undefined || v === null) continue;
    if (typeof def === "object") out[key] = cleanShape(def, v);
    else if (typeof def === "number") {
      if (v !== "" && Number(v) >= 0) out[key] = Math.min(Math.floor(Number(v)), 1_000_000);
    } else if (typeof v === typeof def) out[key] = typeof v === "string" ? v.trim().slice(0, 300) : v;
  }
  return out as Partial<T>;
}
