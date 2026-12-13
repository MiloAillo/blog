"use client";

import { adminFetch } from "@/lib/admin-fetch";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import RichEditor from "@/components/rich-editor";
import TagPicker from "@/components/tag-picker";
import CriticalAlert from "@/components/critical-alert";

type Meta = { title: string; date: string; categories: string[]; summary: string };

// local date, not UTC: WIB is +7, so toISOString() would be yesterday until 07:00
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const td = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
  emDelimiter: "*",
  hr: "---",
});
td.use(gfm);

const clock = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const field =
  "h-10 w-full rounded-lg border border-[#dcdcdc] bg-white px-3 text-sm outline-none focus:border-[#2c2c2c]";

export default function PostEditor({ slug: initialSlug }: { slug?: string }) {
  const router = useRouter();
  const [ready, setReady] = useState(!initialSlug);
  const [meta, setMeta] = useState<Meta>({
    title: "",
    date: "",
    categories: [],
    summary: "",
  });
  const [isDraft, setIsDraft] = useState(true);
  const [slug, setSlug] = useState(initialSlug ?? "");
  // the slug that exists on disk. Editing the Slug field must not make the
  // editor think it is a new post, or the save overwrites the post that
  // already owns the typed slug.
  const [savedSlug, setSavedSlug] = useState(initialSlug ?? "");
  const [html, setHtml] = useState("");
  const [md, setMd] = useState("");
  const [mode, setMode] = useState<"write" | "markdown">("write");
  const [status, setStatus] = useState("");
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);
  const alertMessage = useRef("");
  const [missing, setMissing] = useState(false);
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [saveError, setSaveError] = useState<{ message: string } | null>(null);
  const dirty = useRef(false);
  const saving = useRef(false);
  const mounted = useRef(true);

  // the date is set on the client: reading the clock during prerender bakes it in
  useEffect(() => {
    if (initialSlug) return;
    const t = setTimeout(() => setMeta((m) => (m.date ? m : { ...m, date: today() })), 0);
    return () => clearTimeout(t);
  }, [initialSlug]);

  // the vocabulary the picker offers: every tag already used by a post
  useEffect(() => {
    const t = setTimeout(async () => {
      const res = await adminFetch("/api/admin/posts", { cache: "no-store" }).catch(() => null);
      if (!res?.ok) return;
      const posts: { categories?: string[] }[] = await res.json().catch(() => []);
      const all = new Set<string>();
      for (const post of posts) for (const c of post.categories ?? []) all.add(c);
      setTagOptions([...all].sort());
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // load existing post
  useEffect(() => {
    if (!initialSlug) return;
    (async () => {
      const res = await adminFetch(`/api/admin/posts?slug=${encodeURIComponent(initialSlug)}`);
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const p = await res.json();
      if (!p) {
        setMissing(true);
        setReady(true);
        return;
      }
      setMeta({
        title: p.title ?? "",
        date: p.date || today(),
        categories: p.categories ?? [],
        summary: p.summary ?? "",
      });
      setIsDraft(Boolean(p.draft));
      setMd(p.body ?? "");
      const r = await adminFetch("/api/admin/preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body: p.body ?? "" }),
      });
      const d = await r.json().catch(() => ({}));
      setHtml(r.ok ? String(d.html ?? "") : "");
      setReady(true);
    })();
  }, [initialSlug, router]);

  const mdRef = useRef<HTMLTextAreaElement>(null);
  const saveRef = useRef<(draft: boolean, silent?: boolean) => Promise<void>>(async () => {});

  const save = useCallback(
    async (nextDraft: boolean, silent = false) => {
      if (saving.current) {
        dirty.current = true;
        return;
      }
      if (!meta.title.trim()) {
        setStatus("Title needed to save");
        return;
      }
      saving.current = true;
      if (!silent) setStatus("Saving…");
      const body = mode === "write" ? td.turndown(html) : md;
      const payload = { ...meta, slug, draft: nextDraft, body };
      const res = await adminFetch("/api/admin/posts", {
        method: savedSlug ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        keepalive: true,
        body: JSON.stringify({ ...payload, original: savedSlug || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      saving.current = false;
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!res.ok) {
        setSaveError({ message: data.error ?? "Save failed" });
        setStatus("");
        dirty.current = true;
        return;
      }
      const realSlug = String(data.slug ?? slug);
      // after unmount the URL belongs to the list page — don't rewrite it
      if (!mounted.current) return;
      setSavedSlug(realSlug);
      if (realSlug !== slug) {
        setSlug(realSlug);
        window.history.replaceState(null, "", `/admin/${realSlug}`);
      }
      setStatus(`${nextDraft ? "Draft" : "Published"} · saved ${clock()}`);
      if (dirty.current) {
        dirty.current = false;
        setTimeout(() => void saveRef.current(nextDraft, true), 0);
      }
    },
    [meta, slug, savedSlug, html, md, mode, router],
  );

  // debounced autosave
  useEffect(() => {
    if (!ready || !dirty.current || saveError) return;
    const t = setTimeout(() => {
      dirty.current = false;
      save(isDraft);
    }, 1200);
    return () => clearTimeout(t);
  }, [meta, isDraft, html, md, mode, ready, save]);

  // flush when the tab goes away (crash, close, phone lock)
  const draftRef = useRef(isDraft);
  useEffect(() => {
    saveRef.current = save;
    draftRef.current = isDraft;
  }, [save, isDraft]);

  useEffect(() => {
    mounted.current = true;
    const flush = () => {
      if (!dirty.current) return;
      dirty.current = false;
      saveRef.current(draftRef.current, true);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      mounted.current = false;
      flush(); // client-side navigation: no pagehide, so flush on unmount
    };
  }, []);

  const touch = () => {
    dirty.current = true;
  };

  const dismissSaveError = () => setSaveError(null);

  const retrySave = () => {
    setSaveError(null);
    void save(isDraft);
  };

  const back = async () => {
    if (dirty.current) await save(isDraft, true);
    router.push("/admin");
    router.refresh();
  };

  if (!ready) {
    return <p className="mt-6 text-sm text-[#9a9a9a]">Loading…</p>;
  }

  if (missing) {
    return (
      <div className="mt-6">
        <p className="text-sm text-[#6b6b6b]">That post no longer exists.</p>
        <button
          type="button"
          onClick={() => router.replace("/admin")}
          className="mt-3 rounded-full border border-[#dcdcdc] px-3 py-1.5 text-xs text-[#6b6b6b] hover:bg-[#ececec]"
        >
          ← Back to posts
        </button>
      </div>
    );
  }

  return (
    <div className="pb-28">
      {saveError && (
        <div
          className="fixed top-0 left-0 right-0 z-50 bg-[#fbeaea] border border-[#b91c1c] px-4 py-3"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <span className="text-[#b91c1c] font-semibold">Save failed</span>
            <p className="flex-1 text-sm text-[#7f1d1d] leading-relaxed">
              {saveError.message}
            </p>
            <div className="flex gap-2 ml-3 shrink-0">
              <button
                type="button"
                onClick={retrySave}
                className="rounded-full border border-[#b91c1c] px-3 py-1 text-xs text-[#b91c1c] hover:bg-[#b91c1c] hover:text-white transition-colors"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={dismissSaveError}
                className="rounded-full border border-[#b91c1c] px-3 py-1 text-xs text-[#b91c1c] hover:bg-[#b91c1c] hover:text-white transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={back}
          className="rounded-full border border-[#dcdcdc] px-3 py-1.5 text-xs text-[#6b6b6b] hover:bg-[#ececec]"
        >
          ← Posts
        </button>

      </div>

      <input
        value={meta.title}
        onChange={(e) => {
          touch();
          setMeta({ ...meta, title: e.target.value });
        }}
        placeholder="Post title"
        className="mt-5 w-full bg-transparent text-2xl font-semibold tracking-tight outline-none placeholder:text-[#c4c4c4]"
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-[#6b6b6b]">
          Slug
          <input
            value={slug}
            onChange={(e) => {
              touch();
              setSlug(e.target.value);
            }}
            placeholder="auto from title"
            className={`mt-1 ${field}`}
          />
        </label>
        <label className="text-xs text-[#6b6b6b]">
          Date
          <input
            type="date"
            value={meta.date}
            onChange={(e) => {
              touch();
              setMeta({ ...meta, date: e.target.value || today() });
            }}
            className={`mt-1 ${field}`}
          />
        </label>
        <div className="text-xs text-[#6b6b6b]">
          Categories
          <TagPicker
            value={meta.categories}
            options={tagOptions}
            onChange={(categories) => {
              touch();
              setMeta({ ...meta, categories });
            }}
          />
        </div>
        <label className="text-xs text-[#6b6b6b]">
          Summary
          <input
            value={meta.summary}
            onChange={(e) => {
              touch();
              setMeta({ ...meta, summary: e.target.value });
            }}
            className={`mt-1 ${field}`}
          />
        </label>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <div className="flex rounded-full border border-[#dcdcdc] p-0.5 text-xs">
          <button
            type="button"
            onClick={async () => {
              if (mode === "markdown") {
                const r = await adminFetch("/api/admin/preview", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ body: md }),
                });
                const d = await r.json().catch(() => ({}));
                setHtml(r.ok ? String(d.html ?? "") : "");
                setMode("write");
              }
            }}
            className={`rounded-full px-3 py-1 ${mode === "write" ? "bg-[#2c2c2c] text-[#f7f7f7]" : ""}`}
          >
            Write
          </button>
          <button
            type="button"
            onClick={() => {
              if (mode === "write") {
                setMd(td.turndown(html));
                setMode("markdown");
              }
            }}
            className={`rounded-full px-3 py-1 ${mode === "markdown" ? "bg-[#2c2c2c] text-[#f7f7f7]" : ""}`}
          >
            Markdown
          </button>
        </div>
        {mode === "markdown" && (
          <label className="cursor-pointer rounded-full border border-[#dcdcdc] px-3 py-1.5 text-xs hover:bg-[#ececec]">
            Add image
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                const fd = new FormData();
                fd.append("file", f);
                fd.append("name", f.name || "img");
                const res = await adminFetch("/api/admin/upload", { method: "POST", body: fd });
                const d = await res.json().catch(() => ({}));
                if (!res.ok) {
                  setStatus(d.error ?? "Upload failed");
                  return;
                }
                touch();
                const el = mdRef.current;
                const snippet = `![${String(d.name ?? "").replace(/\.[a-z0-9]+$/i, "")}](${d.url})`;
                const at = el?.selectionStart ?? md.length;
                const end = el?.selectionEnd ?? at;
                setMd((prev) => prev.slice(0, at) + snippet + prev.slice(end));
                requestAnimationFrame(() => {
                  if (!el) return;
                  el.focus();
                  el.selectionStart = el.selectionEnd = at + snippet.length;
                });
              }}
            />
          </label>
        )}
      </div>

      {mode === "write" ? (
        <RichEditor
          html={html}
          onChange={(v) => {
            touch();
            setHtml(v);
          }}
          onUpload={async (file) => {
            setStatus("Uploading…");
            const fd = new FormData();
            fd.append("file", file);
            fd.append("name", file.name || "img");
            const res = await adminFetch("/api/admin/upload", { method: "POST", body: fd });
            const d = await res.json().catch(() => ({}));
            if (!res.ok) {
              setStatus(d.error ?? "Upload failed");
              return null;
            }
            setStatus("");
            return d.url as string;
          }}
        />
      ) : (
        <textarea
          ref={mdRef}
          value={md}
          onChange={(e) => {
            touch();
            setMd(e.target.value);
          }}
          spellCheck={false}
          className="mt-3 h-[55vh] w-full resize-y rounded-xl border border-[#dcdcdc] bg-white p-4 font-mono text-[13px] leading-relaxed outline-none focus:border-[#2c2c2c]"
        />
      )}

      <div className="sticky bottom-0 mt-4 flex items-center gap-2 border-t border-[#dcdcdc] bg-[#f7f7f7] py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <span className="min-w-0 flex-1 truncate text-xs text-[#9a9a9a]">
          {status || "Autosaves while you type"}
        </span>
        <button
          type="button"
          onClick={() => {
            setIsDraft(false);
            save(false);
          }}
          className="shrink-0 whitespace-nowrap rounded-full bg-[#2c2c2c] px-4 py-2 text-sm text-[#f7f7f7]"
        >
          {isDraft ? "Publish" : "Update"}
        </button>
        <button
          type="button"
          onClick={() => {
            setIsDraft(true);
            save(true);
          }}
          className="shrink-0 whitespace-nowrap rounded-full border border-[#dcdcdc] px-3 py-2 text-sm text-[#6b6b6b] hover:bg-[#ececec]"
        >
          {isDraft ? "Save draft" : "Unpublish"}
        </button>
      </div>
    </div>
  );
}
