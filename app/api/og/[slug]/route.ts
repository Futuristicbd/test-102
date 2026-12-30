import sharp from "sharp";
import { bySlug } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { readImage } from "@/lib/storage";

/** The preview image Facebook, WhatsApp and Messenger show for a shared campaign link. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const c = await bySlug((await ctx.params).slug);
  const [f] = c ? await db()`select path from frames where id = ${c.frames[0]}` : [];
  const frame = f && (await readImage(f.path));
  if (!c || !frame) return new Response("Not found", { status: 404 });

  const [w, h] = c.tall[0] ? [480, 600] : [570, 570];
  // The same figure as public/sitter-1.webp. Drawn here because public/ isn't on the server's disk on Vercel.
  const person = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1080 1350" preserveAspectRatio="xMidYMin slice">
    <defs><radialGradient id="b" cx=".5" cy=".36" r=".85"><stop offset="0" stop-color="#EAF0F6"/><stop offset="1" stop-color="#A9BACB"/></radialGradient>
    <linearGradient id="f" gradientUnits="userSpaceOnUse" x1="200" y1="200" x2="700" y2="1350"><stop offset="0" stop-color="#4E6580"/><stop offset="1" stop-color="#22334A"/></linearGradient></defs>
    <path fill="url(#b)" d="M0 0h1080v1350H0z"/>
    <path fill="url(#f)" d="M543 170C390 170 325 290 330 450C334 600 300 730 275 850C330 930 756 930 811 850C786 730 752 600 756 450C761 290 696 170 543 170z"/>
    <path fill="url(#f)" d="M80 1420C80 1050 230 915 462 835H624C856 915 1006 1050 1006 1420z"/>
    <path fill="#8497AD" d="M462 640H624V845C600 905 486 905 462 845z"/>
    <path fill="#AEBECE" d="M405 440C480 420 560 370 600 310C640 350 672 400 681 440C684 590 625 712 543 712S402 590 405 440z"/></svg>`);
  const card = await sharp(person)
    .composite([{ input: await sharp(frame).resize(w, h).toBuffer() }])
    .png()
    .toBuffer();
  // The frame itself, out of focus, is the backdrop: it always matches.
  const jpg = await sharp(card)
    .resize(1200, 630, { fit: "cover" })
    .blur(38)
    .modulate({ brightness: 0.82 })
    .composite([{ input: card, left: (1200 - w) / 2, top: (630 - h) / 2 }])
    .jpeg({ quality: 88 })
    .toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
