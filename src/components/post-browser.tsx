"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.02 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease: EASE } },
};

const stillList = { hidden: {}, show: {} };
const stillItem = { hidden: {}, show: {} };

export type BrowserPost = {
  slug: string;
  title: string;
  date: string;
  categories: string[];
  summary: string;
};

type Props = {
  posts: BrowserPost[];
  categories: string[];
  initialSelected: string[];
};

function fmt(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function PostBrowser({ posts, categories, initialSelected }: Props) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [selected, setSelected] = useState<string[]>(initialSelected);
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  // debounce typing so filtering does not run on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const commit = (next: string[]) => {
    setSelected(next);
    const url = next.length ? `/?categories=${encodeURIComponent(next.join(","))}` : "/";
    startTransition(() => router.replace(url, { scroll: false }));
  };

  const toggle = (c: string) => {
    commit(selected.includes(c) ? selected.filter((x) => x !== c) : [...selected, c]);
  };

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return posts.filter((p) => {
      if (selected.length && !p.categories.some((c) => selected.includes(c))) return false;
      if (!q) return true;
      return `${p.title} ${p.summary} ${p.categories.join(" ")}`.toLowerCase().includes(q);
    });
  }, [posts, debounced, selected]);

  return (
    <>
      <div ref={panelRef} className="relative mb-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setDebounced(query);
            inputRef.current?.blur();
          }}
          className="flex items-stretch gap-2"
        >
          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search posts…"
              aria-label="Search posts"
              className="h-10 w-full rounded-full border border-[#dcdcdc] bg-white px-4 pr-9 text-sm outline-none transition-colors placeholder:text-[#9a9a9a] focus:border-[#2c2c2c]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base leading-none text-[#9a9a9a] hover:text-[#2c2c2c]"
              >
                ×
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-haspopup="true"
            className={`flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors ${
              selected.length
                ? "border-[#2c2c2c] bg-[#2c2c2c] text-[#f7f7f7]"
                : "border-[#dcdcdc] bg-white text-[#2c2c2c] hover:bg-[#ececec]"
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2 4h12M4.5 8h7M7 12h2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            {selected.length ? `Filter · ${selected.length}` : "Filter"}
          </button>
        </form>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.7 }}
              style={{ transformOrigin: "top right" }}
              className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-[#dcdcdc] bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
            >
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-xs uppercase tracking-wide text-[#9a9a9a]">Categories</span>
              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => commit([])}
                  className="text-xs text-[#6b6b6b] underline-offset-2 hover:text-[#2c2c2c] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <ul className="mt-1 max-h-64 overflow-y-auto">
              {categories.map((c) => {
                const on = selected.includes(c);
                return (
                  <li key={c}>
                    <button
                      type="button"
                      onClick={() => toggle(c)}
                      role="checkbox"
                      aria-checked={on}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-[#f2f2f2]"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          on ? "border-[#2c2c2c] bg-[#2c2c2c]" : "border-[#c9c9c9] bg-white"
                        }`}
                      >
                        {on && (
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                            <path
                              d="M2.5 6.5L5 9l4.5-5.5"
                              stroke="#f7f7f7"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                      <span className="flex-1">{c}</span>
                      <span className="text-xs text-[#9a9a9a]">
                        {posts.filter((p) => p.categories.includes(c)).length}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="mb-4 text-xs text-[#9a9a9a]">
        {debounced || selected.length
          ? `${filtered.length} of ${posts.length} posts`
          : `${posts.length} posts`}
      </p>

      {filtered.length === 0 ? (
        <p className="text-[#6b6b6b]">
          {debounced
            ? `No posts matching “${debounced}”.`
            : selected.length
              ? "No posts in the selected categories."
              : "No posts yet."}
        </p>
      ) : (
        <motion.ul
          key={`${debounced}|${selected.join(",")}`}
          variants={reduce ? stillList : listVariants}
          initial="hidden"
          animate="show"
          className="flex flex-col gap-4"
        >
          {filtered.map((p) => (
            <motion.li key={p.slug} variants={reduce ? stillItem : itemVariants}>
              <Link
                href={`/blog/${p.slug}`}
                className="group block rounded-xl border border-[#dcdcdc] bg-white p-5 transition-colors hover:border-[#b9b9b9]"
              >
                <h2 className="text-xl font-semibold tracking-tight group-hover:underline underline-offset-4">
                  {p.title}
                </h2>
                <p className="mt-1 text-[#6b6b6b]">{p.summary}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <ul className="flex flex-wrap gap-1.5">
                    {p.categories.map((c) => (
                      <li
                        key={c}
                        className="rounded-full border border-[#dcdcdc] bg-[#f7f7f7] px-2.5 py-0.5 text-[11px] leading-5 text-[#6b6b6b]"
                      >
                        {c}
                      </li>
                    ))}
                  </ul>
                  <span className="ml-auto shrink-0 text-xs text-[#9a9a9a]">{fmt(p.date)}</span>
                </div>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}
    </>
  );
}
