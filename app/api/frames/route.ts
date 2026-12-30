import sharp from "sharp";
import { ApiError, ipHash, rateLimit, route } from "@/lib/api";
import { currentUser, limitsFor } from "@/lib/auth";
import { byManageKey } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { HEIGHT, shapeOf, WIDTH } from "@/lib/draw-frame";
import { deleteImages, saveImage } from "@/lib/storage";

const MAX = 4.4 * 1024 * 1024; // Vercel refuses request bodies over 4.5 MB

const isPng = (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
const isWebp = (b: Buffer) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP";

export const POST = route(async (req) => {
  const user = await currentUser();
  const key = req.headers.get("x-manage-key");
  if (!user) {
    // Creation may be closed while people still edit campaigns they already have.
    if (!(await limitsFor(null)).canCreate && !(key && (await byManageKey(key)))) throw new ApiError(403, "closed");
    await rateLimit(`upload:${ipHash(req)}`, 100, 60);
  }

  if (Number(req.headers.get("content-length")) > MAX) throw new ApiError(413, "imageLarge");
  const input = Buffer.from(await req.arrayBuffer());
  if (input.length > MAX) throw new ApiError(413, "imageLarge");
  // Checked by content, not by file name. In particular, SVG never reaches the image library.
  if (!isPng(input) && !isWebp(input)) throw new ApiError(400, "imageType");

  const open = () => sharp(input, { limitInputPixels: 40_000_000 });
  let full: Buffer, thumb: Buffer, height: number;
  try {
    const meta = await open().metadata();
    const shape = shapeOf(meta.width, meta.height);
    if (!shape) throw new ApiError(400, "imageShape");
    height = HEIGHT[shape];
    if ((await open().stats()).isOpaque) throw new ApiError(400, "imageOpaque");
    [full, thumb] = await Promise.all([
      open().resize(WIDTH, height, { fit: "fill" }).webp({ quality: 92, alphaQuality: 100 }).toBuffer(),
      open().resize(480, Math.round((height * 480) / WIDTH), { fit: "fill" }).webp({ quality: 80 }).toBuffer(),
    ]);
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError(400, "imageType");
  }

  const [path, thumbPath] = await Promise.all([saveImage(full), saveImage(thumb)]);
  const [row] = await db()`
    insert into frames (path, thumb_path, width, height, bytes)
    values (${path}, ${thumbPath}, ${WIDTH}, ${height}, ${full.length + thumb.length}) returning id`;
  await sweep();
  return { id: row.id };
});

/** Housekeeping: frames uploaded but never published, and expired rows. */
async function sweep() {
  const sql = db();
  const old = await sql`
    delete from frames where id in (
      select id from frames where campaign_id is null and created_at < now() - interval '1 day' limit 20
    ) returning path, thumb_path`;
  await deleteImages(old.flatMap((f) => [f.path, f.thumb_path]));
  await sql`delete from rate_limits where window_start < now() - interval '2 days'`;
  await sql`delete from sessions where expires_at < now()`;
}
