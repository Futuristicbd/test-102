import sharp from "sharp";
import { bySlug } from "@/lib/campaigns";
import { colorOf } from "@/lib/colors";
import { db } from "@/lib/db";
import { readImage } from "@/lib/storage";

/** The preview image Facebook, WhatsApp and Messenger show for a shared campaign link. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const c = await bySlug((await ctx.params).slug);
  const [f] = c ? await db()`select path from frames where id = ${c.frames[0]}` : [];
  const frame = f && (await readImage(f.path));
  if (!c || !frame) return new Response("Not found", { status: 404 });

  const S = 570;
  const person = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#FFE3A3"/><circle cx="50" cy="42" r="17" fill="#3B1346"/>
    <path d="M14 100c0-22 16-34 36-34s36 12 36 34z" fill="#3B1346"/></svg>`);
  const card = await sharp(person)
    .composite([{ input: await sharp(frame).resize(S, S).toBuffer() }])
    .png()
    .toBuffer();
  const jpg = await sharp({ create: { width: 1200, height: 630, channels: 3, background: colorOf(c.color) } })
    .composite([{ input: card, left: 315, top: 30 }])
    .jpeg({ quality: 88 })
    .toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
