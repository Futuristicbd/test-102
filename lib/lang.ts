import { cookies } from "next/headers";
import { makeT, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "en" ? "en" : "bn";
}
export const getT = async () => makeT(await getLang());
