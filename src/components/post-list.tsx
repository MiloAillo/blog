"use client";

import { adminFetch } from "@/lib/admin-fetch";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Meta = {
  slug: string;
  title: string;
  date: string;
  draft: boolean;
};

export default function PostList() {
  const [posts, setPosts] = useState<Meta[] | null>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    const res = await adminFetch("/api/admin/posts", { cache: "no-store" }).catch(() => null);
    if (!res) return;
    if (res.status === 401) {
      router.replace("/admin/login");
      return;
    }
    setPosts(await res.json());
  }, [router]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    // a second read: coming back from the editor, its autosave may still be in flight
    const settle = setTimeout(load, 800);
    // the editor autosaves on the way out, so the list must re-read when it comes back
    const again = () => void load();
    window.addEventListener("focus", again);
    window.addEventListener("popstate", again);
    return () => {
      clearTimeout(first);
      clearTimeout(settle);
      window.removeEventListener("focus", again);
      window.removeEventListener("popstate", again);
    };
  }, [load]);

  const remove = async (slug: string) => {
    if (!confirm(`Delete “${slug}”? This cannot be undone.`)) return;
    await adminFetch(`/api/admin/posts?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
    setPosts((p) => (p ? p.filter((x) => x.slug !== slug) : p));
    router.refresh();
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Posts</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await adminFetch("/api/admin/login", { method: "DELETE" });
              router.replace("/admin/login");
            }}
            className="rounded-full border border-[#dcdcdc] px-3 py-1.5 text-xs text-[#6b6b6b] hover:bg-[#ececec]"
          >
            Sign out
          </button>
          <Link
            href="/admin/new"
            className="rounded-full bg-[#2c2c2c] px-3 py-1.5 text-xs text-[#f7f7f7]"
          >
            New post
          </Link>
        </div>
      </div>

      <ul className="mt-4 divide-y divide-[#e6e6e6] rounded-xl border border-[#dcdcdc] bg-white">
        {posts === null && <li className="px-4 py-3 text-sm text-[#9a9a9a]">Loading…</li>}
        {posts?.length === 0 && (
          <li className="px-4 py-3 text-sm text-[#9a9a9a]">No posts yet.</li>
        )}
        {posts?.map((p) => (
          <li key={p.slug} className="flex items-center gap-3 px-4 py-2.5">
            <Link href={`/admin/${p.slug}`} className="min-w-0 flex-1">
              <span className="block truncate text-sm">{p.title || p.slug}</span>
              <span className="block text-xs text-[#9a9a9a]">
                {p.date}
                {p.draft ? " · draft" : ""}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => remove(p.slug)}
              className="shrink-0 text-xs text-[#9a9a9a] hover:text-[#b3261e]"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
