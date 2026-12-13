import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { slugify } from "@/lib/posts-admin";

const DIR = path.join(process.cwd(), "content/uploads");
const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
const MAX = 10 * 1024 * 1024;
const MAX_EDGE = 2000; // the content column is 672px; 2000 covers zoomed retina reads
const QUALITY = 82;

/** The declared MIME type is client-supplied; check the actual bytes too. */
function sniff(b: Buffer): string | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 6 && b.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  if (
    b.length > 12 &&
    b.subarray(0, 4).toString("ascii") === "RIFF" &&
    b.subarray(8, 12).toString("ascii") === "WEBP"
  )
    return "image/webp";
  if (b.length > 12 && b.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = b.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") return "image/avif";
  }
  return null;
}

export async function POST(req: Request) {
  // Next refuses to buffer a body this large, so check the header before parsing
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX + 1024 * 1024) {
    return NextResponse.json({ error: "File too large (max 10MB)." }, { status: 413 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: form === null ? "Upload failed — file is too large (max 10MB)." : "No file." },
      { status: form === null ? 413 : 400 },
    );
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: `Unsupported type: ${file.type}` }, { status: 415 });
  }
  if (file.size > MAX) {
    return NextResponse.json({ error: "File too large (max 10MB)." }, { status: 413 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "Empty file." }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const real = sniff(buf);
  if (!real || real !== file.type) {
    return NextResponse.json(
      { error: "That file is not really an image." },
      { status: 415 },
    );
  }

  let out = buf;
  let ext = real === "image/jpeg" ? "jpg" : real.split("/")[1];

  // Animated GIFs are stored as-is (re-encoding would kill the animation).
  // Everything else becomes a WebP: EXIF stripped (phone photos carry GPS),
  // orientation baked in, capped at MAX_EDGE.
  if (real !== "image/gif") {
    try {
      const pre = sharp(buf, { failOn: "none" })
        .rotate() // bake in EXIF orientation…
        .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true });
      const webp = await pre.webp({ quality: QUALITY }).toBuffer();
      // …and drop the metadata both times. A flat-color PNG screenshot can be
      // smaller than its lossy conversion, so for PNGs keep whichever wins.
      if (real === "image/png") {
        const png = await pre.png({ compressionLevel: 9 }).toBuffer();
        if (png.length < webp.length) {
          out = png;
          ext = "png";
        } else {
          out = webp;
          ext = "webp";
        }
      } else {
        out = webp;
        ext = "webp";
      }
    } catch {
      return NextResponse.json({ error: "Could not read that image file." }, { status: 415 });
    }
  }

  const base = slugify(String(form?.get("name") ?? "")) || "img";
  const name = `${base}-${Date.now().toString(36)}.${ext}`;

  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(path.join(DIR, name), out);

  return NextResponse.json({
    url: `/media/${name}`,
    name,
    bytes: out.length,
    originalBytes: buf.length,
  });
}
