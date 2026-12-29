/** Campaigns made without an account, remembered on this device so the manage link isn't lost. */
export type Mine = { id: string; slug: string; title: string; key: string };
const KEY = "my-campaigns";

export function readMine(): Mine[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
export function saveMine(list: Mine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Private mode: the manage link on screen is still there to copy.
  }
}
