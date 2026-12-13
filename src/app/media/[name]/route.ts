import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const DIR = path.join(process.cwd(), "content/uploads");

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ name: string }> },
) {
  const { name } = await ctx.params;
  if (!/^[a-z0-9][a-z0-9.-]*\.(png|jpe?g|webp|gif|avif)$/i.test(name)) {
    return new NextResponse("Not found", { status: 404 });
  }
  try {
    const buf = await fs.readFile(path.join(DIR, name));
    const ext = name.split(".").pop()!.toLowerCase();
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "content-type": TYPES[ext] ?? "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
