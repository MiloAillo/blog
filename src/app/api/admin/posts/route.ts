import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  createPost,
  deletePost,
  listPosts,
  postExists,
  slugify,
  writePost,
  type AdminPost,
} from "@/lib/posts-admin";
import { sweepUploads } from "@/lib/uploads";

function normalize(input: Record<string, unknown>): AdminPost {
  const title = String(input?.title ?? "").trim();
  const slug = slugify(String(input?.slug || title));
  if (!title) throw new Error("Title is required.");
  if (!slug) throw new Error("Slug is required.");

  const rawDate = String(input?.date ?? "");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : new Date().toISOString().slice(0, 10);

  const cats = Array.isArray(input?.categories)
    ? input.categories
    : String(input?.categories ?? "").split(",");

  return {
    slug,
    title,
    date,
    categories: cats
      .map((c) => String(c).trim().toLowerCase())
      .filter(Boolean),
    summary: String(input?.summary ?? "").trim(),
    draft: Boolean(input?.draft),
    body: String(input?.body ?? ""),
  };
}

const err = (e: unknown) =>
  NextResponse.json({ error: e instanceof Error ? e.message : "Failed." }, { status: 400 });

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug");
  // opening the admin panel is the natural moment to collect abandoned uploads
  await sweepUploads();
  const posts = await listPosts();
  if (slug) return NextResponse.json(posts.find((p) => p.slug === slug) ?? null);
  return NextResponse.json(
    posts.map((p) => ({
      slug: p.slug,
      title: p.title,
      date: p.date,
      categories: p.categories,
      summary: p.summary,
      draft: p.draft,
    })),
  );
}

export async function POST(req: Request) {
  try {
    const p = normalize(await req.json());
    // a new post must never clobber an existing one: suffix instead of overwrite
    const slug = await createPost(p);
    p.slug = slug;
    await sweepUploads();
    revalidatePath("/");
    revalidatePath(`/blog/${p.slug}`);
    return NextResponse.json({ ok: true, slug: p.slug });
  } catch (e) {
    return err(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const { original, ...rest } = await req.json();
    const p = normalize(rest);
    // An edit must name the file it is editing. Without this, a PATCH whose
    // slug happens to match another post silently overwrites that post.
    if (!original) {
      return NextResponse.json({ error: "original slug is required." }, { status: 400 });
    }
    if (!(await postExists(String(original)))) {
      return NextResponse.json({ error: "That post no longer exists." }, { status: 404 });
    }
    const renaming = String(original) !== p.slug;
    if (renaming) {
      // exclusive create: never clobber the post that already owns this slug
      try {
        await createPost(p, false);
      } catch (e) {
        return NextResponse.json(
          { error: e instanceof Error ? e.message : "Slug is taken." },
          { status: 409 },
        );
      }
      // the new file exists, so the old one can go
      await deletePost(String(original));
    } else {
      await writePost(p);
    }
    await sweepUploads();
    revalidatePath("/");
    revalidatePath(`/blog/${p.slug}`);
    return NextResponse.json({ ok: true, slug: p.slug });
  } catch (e) {
    return err(e);
  }
}

export async function DELETE(req: Request) {
  try {
    const slug = new URL(req.url).searchParams.get("slug") ?? "";
    await deletePost(slug);
    await sweepUploads();
    revalidatePath("/");
    revalidatePath(`/blog/${slug}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return err(e);
  }
}
