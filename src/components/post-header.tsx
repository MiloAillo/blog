"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/format";

type Props = {
  title: string;
  summary: string;
  date: string;
  categories: string[];
  actions?: React.ReactNode;
};

function ArrowLeft({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

export default function PostHeader({ title, summary, date, categories, actions }: Props) {
  const head = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);

  // the compact bar appears once the real header has scrolled out of view
  useEffect(() => {
    const el = head.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setPinned(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div ref={head}>
        <Link
          href="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#dcdcdc] bg-white px-3 text-xs text-[#6b6b6b] transition-colors hover:border-[#b9b9b9] hover:text-[#2c2c2c] active:bg-[#f0f0f0]"
        >
          <ArrowLeft size={14} />
          All posts
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">{title}</h1>
        {summary && <p className="mt-2 text-[#6b6b6b]">{summary}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <ul className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <li
                key={c}
                className="rounded-full border border-[#dcdcdc] bg-[#f7f7f7] px-2.5 py-0.5 text-[11px] leading-5 text-[#6b6b6b]"
              >
                {c}
              </li>
            ))}
          </ul>
          <span className="ml-auto shrink-0 text-xs text-[#9a9a9a]">{formatDate(date)}</span>
          {actions && <span className="ml-2 shrink-0">{actions}</span>}
        </div>
        <hr className="mt-6 border-0 border-t border-[#dcdcdc]" />
      </div>

      <div
        aria-hidden={!pinned}
        className={`fixed inset-x-0 top-0 z-30 transition-all duration-200 ${
          pinned
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-full opacity-0"
        } motion-reduce:transition-none`}
      >
        <div className="border-b border-[#dcdcdc] bg-[#f7f7f7]/90 backdrop-blur">
          <div className="mx-auto flex h-12 max-w-3xl items-center gap-3 px-5">
            <Link
              href="/"
              aria-label="All posts"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#dcdcdc] bg-white text-[#6b6b6b] transition-colors hover:border-[#b9b9b9] hover:text-[#2c2c2c] active:bg-[#f0f0f0]"
            >
              <ArrowLeft size={14} />
            </Link>
            <span className="min-w-0 truncate text-sm font-medium">{title}</span>
          </div>
        </div>
      </div>
    </>
  );
}
