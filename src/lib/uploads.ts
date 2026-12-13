import fs from "node:fs/promises";
import path from "node:path";

const BLOG = path.join(process.cwd(), "content/blog");
const UPLOADS = path.join(process.cwd(), "content/uploads");

// Files younger than this are never collected: an upload can exist before the
// post that references it is saved (or while the editor is still open).
const GRACE_MS = 24 * 60 * 60 * 1000;

/**
 * Deletes uploads no post references. Uploads land on disk the moment you pick
 * a file, so a browser crash or an abandoned draft leaves orphans behind.
 * Runs after every write/delete; files under 24h old are left alone.
 */
export async function sweepUploads(): Promise<string[]> {
  let names: string[];
  try {
    names = await fs.readdir(UPLOADS);
  } catch {
    return [];
  }

  const referenced = new Set<string>();
  const posts = (await fs.readdir(BLOG).catch(() => [])).filter((f) => f.endsWith(".mdx"));
  for (const f of posts) {
    const raw = await fs.readFile(path.join(BLOG, f), "utf8");
    for (const m of raw.matchAll(/\/media\/([^\s)"'\]]+)/g)) referenced.add(m[1]);
  }

  const removed: string[] = [];
  for (const name of names) {
    if (referenced.has(name)) continue;
    const full = path.join(UPLOADS, name);
    const st = await fs.stat(full).catch(() => null);
    if (!st || Date.now() - st.mtimeMs < GRACE_MS) continue;
    await fs.unlink(full).catch(() => {});
    removed.push(name);
  }
  return removed;
}
