import { Suspense } from "react";
import { getAllPosts, getAllCategories, formatDate } from "@/lib/blog";
import PostBrowser from "@/components/post-browser";

type Props = { searchParams: Promise<{ categories?: string | string[] }> };

async function Browser({ searchParams }: Props) {
  const { categories: raw } = await searchParams;
  const categories = getAllCategories();
  const requested = (Array.isArray(raw) ? raw.join(",") : raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const initialSelected = requested.filter((c) => categories.includes(c));
  return (
    <PostBrowser
      posts={getAllPosts()}
      categories={categories}
      initialSelected={initialSelected}
    />
  );
}

export default function Home({ searchParams }: Props) {
  const posts = getAllPosts();
  const categories = getAllCategories();
  const latest = posts[0]?.date;
  const meta = [
    `${posts.length} posts`,
    `${categories.length} tags`,
    latest ? `last updated ${formatDate(latest)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div>
      <p className="text-[#6b6b6b]">Things I build, break, and learn.</p>
      <p className="mt-1.5 mb-5 text-xs text-[#9a9a9a]">{meta}</p>
      <Suspense fallback={<p className="text-[#6b6b6b]">Loading posts…</p>}>
        <Browser searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
