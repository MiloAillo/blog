import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const DIR = path.join(process.cwd(), "content/blog");

export type AdminPost = {
  slug: string;
  title: string;
  date: string;
  categories: string[];
  summary: string;
  draft: boolean;
  body: string;
};

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

const validSlug = (s: string) => /^[a-z0-9][a-z0-9-]*$/.test(s);

export async function listPosts(): Promise<AdminPost[]> {
  let files: string[] = [];
  try {
    files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".mdx"));
  } catch {
    return [];
  }
  const out: AdminPost[] = [];
  for (const f of files) {
    const raw = await fs.readFile(path.join(DIR, f), "utf8");
    const { data, content } = matter(raw);
    out.push({
      slug: f.replace(/\.mdx$/, ""),
      title: String(data.title ?? ""),
      date: String(data.date ?? "").slice(0, 10),
      categories: Array.isArray(data.categories) ? data.categories.map(String) : [],
      summary: String(data.summary ?? ""),
      draft: Boolean(data.draft),
      body: content.replace(/^\n+/, ""),
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Creates a new file, refusing to touch an existing one. `wx` is the atomic
 * primitive: two parallel saves with the same title would otherwise both see
 * "slug is free" and the second would overwrite the first.
 * Returns the slug actually used (suffixed when taken, unless suffix=false).
 */
export async function createPost(p: AdminPost, suffix = true): Promise<string> {
  if (!validSlug(p.slug)) throw new Error("invalid slug");
  const file = matter.stringify(p.body, {
    title: p.title,
    date: p.date,
    categories: p.categories,
    summary: p.summary,
    ...(p.draft ? { draft: true } : {}),
  });
  await fs.mkdir(DIR, { recursive: true });
  for (let n = 1; n < 1000; n++) {
    const slug = n === 1 ? p.slug : `${p.slug}-${n}`;
    try {
      const fh = await fs.open(path.join(DIR, `${slug}.mdx`), "wx");
      await fh.writeFile(file, "utf8");
      await fh.close();
      return slug;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === "EEXIST" && suffix) continue;
      if (code === "EEXIST") throw new Error(`Slug “${slug}” is already used by another post.`);
      throw e;
    }
  }
  throw new Error("Could not allocate a slug.");
}

export async function writePost(p: AdminPost) {
  if (!validSlug(p.slug)) throw new Error("invalid slug");
  const file = matter.stringify(p.body, {
    title: p.title,
    date: p.date,
    categories: p.categories,
    summary: p.summary,
    ...(p.draft ? { draft: true } : {}),
  });
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(path.join(DIR, `${p.slug}.mdx`), file, "utf8");
}

export async function deletePost(slug: string) {
  if (!validSlug(slug)) throw new Error("invalid slug");
  // idempotent: a post deleted in another tab is not an error here
  await fs.unlink(path.join(DIR, `${slug}.mdx`)).catch(() => {});
}

export async function postExists(slug: string) {
  if (!validSlug(slug)) return false;
  try {
    await fs.access(path.join(DIR, `${slug}.mdx`));
    return true;
  } catch {
    return false;
  }
}

/** "hello" -> "hello-2" -> "hello-3" when the slug is taken. */
export async function uniqueSlug(base: string) {
  let slug = base;
  for (let n = 2; await postExists(slug); n++) slug = `${base}-${n}`;
  return slug;
}
