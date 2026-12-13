import fs from "fs";
import path from "path";
import matter from "gray-matter";

const DIR = path.join(process.cwd(), "content/blog");

export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  categories: string[];
  summary: string;
  draft?: boolean;
  image?: string;
};

function readMeta(file: string): PostMeta {
  const slug = file.replace(/\.mdx$/, "");
  const { data } = matter(fs.readFileSync(path.join(DIR, file), "utf8"));
  for (const key of ["title", "date", "categories", "summary"]) {
    if (data[key] === undefined) throw new Error(`content/blog/${file}: missing "${key}"`);
  }
  if (!Array.isArray(data.categories)) throw new Error(`content/blog/${file}: "categories" must be an array`);
  return { ...(data as Omit<PostMeta, "slug">), slug };
}

export function getAllPosts(): PostMeta[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map(readMeta)
    .filter((p) => !p.draft)
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

export function getAllCategories(): string[] {
  return [...new Set(getAllPosts().flatMap((p) => p.categories))].sort();
}

export function getPostBySlug(slug: string): { meta: PostMeta; content: string } | null {
  const file = `${slug}.mdx`;
  if (!/^[a-z0-9-]+$/i.test(slug) || !fs.existsSync(path.join(DIR, file))) return null;
  const raw = fs.readFileSync(path.join(DIR, file), "utf8");
  const { data, content } = matter(raw);
  const meta = { ...(data as Omit<PostMeta, "slug">), slug };
  if (meta.draft) return null;
  return { meta, content };
}

/**
 * Pull the first image URL out of post body content (markdown ![alt](url)
 * or HTML <img src="url">). Used as the link-preview image when the author
 * hasn't set a frontmatter `image`.
 */
export function firstImageInBody(content: string): string | null {
  const md = content.match(/!\[[^\]]*\]\(([^)]+)\)/);
  if (md?.[1]) return md[1];
  const html = content.match(/<img[^>]+src="([^"]+)"/i);
  if (html?.[1]) return html[1];
  return null;
}

export { formatDate } from "./format";
