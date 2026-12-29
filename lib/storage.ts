import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";

const localDir = process.env.STORAGE_DIR ? path.resolve(process.env.STORAGE_DIR) : null;

// A Blob store is either public or private and the SDK must be told which. Set BLOB_ACCESS, or it's learned on first use.
const preset = process.env.BLOB_ACCESS;
let access: "public" | "private" | null = preset === "public" || preset === "private" ? preset : null;
async function withAccess<T>(fn: (a: "public" | "private") => Promise<T>): Promise<T> {
  if (access) return fn(access);
  try {
    const r = await fn("public");
    access = "public";
    return r;
  } catch (e) {
    if (!/access|private|public/i.test((e as Error).message)) throw e;
    const r = await fn("private");
    access = "private";
    return r;
  }
}

/** Saves an image under an unguessable name and returns its path. */
export async function saveImage(data: Buffer): Promise<string> {
  const name = `frames/${randomUUID()}.webp`;
  if (localDir) {
    await mkdir(path.join(localDir, "frames"), { recursive: true });
    await writeFile(path.join(localDir, name), data);
  } else {
    await withAccess((a) => put(name, data, { access: a, contentType: "image/webp", addRandomSuffix: false }));
  }
  return name;
}

export async function readImage(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!/^frames\/[0-9a-f-]{36}\.webp$/.test(name)) return null;
  if (localDir) {
    return readFile(path.join(localDir, name)).then((b) => new Uint8Array(b), () => null);
  }
  const res = await withAccess((a) => get(name, { access: a }));
  return res?.stream ? new Uint8Array(await new Response(res.stream).arrayBuffer()) : null;
}

/** Best effort: a leftover file must never block deleting a campaign. */
export async function deleteImages(names: string[]) {
  if (!names.length) return;
  try {
    if (localDir) await Promise.all(names.map((n) => rm(path.join(localDir, n), { force: true })));
    else await del(names);
  } catch (e) {
    console.error("Could not delete images", names, e);
  }
}
