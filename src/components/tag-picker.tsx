"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  value: string[];
  options: string[];
  onChange: (next: string[]) => void;
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "-");

export default function TagPicker({ value, options, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const q = norm(query);
  const available = options.filter((o) => !value.includes(o) && (!q || o.includes(q)));
  const exact = available.find((o) => o === q);
  const canCreate = q.length > 0 && !value.includes(q) && !exact;

  const add = (tag: string) => {
    const t = norm(tag);
    if (!t) return;
    if (!value.includes(t)) onChange([...value, t]);
    setQuery("");
    setActive(0);
    input.current?.focus();
  };

  const remove = (tag: string) => onChange(value.filter((v) => v !== tag));

  const suggestions = canCreate ? [q, ...available] : available;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (suggestions[active]) add(suggestions[active]);
      else if (q) add(q);
      return;
    }
    if (e.key === "Backspace" && !query && value.length) {
      remove(value[value.length - 1]);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, suggestions.length - 1));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
      return;
    }
    if (e.key === "Escape") setOpen(false);
  };

  return (
    <div ref={box} className="relative mt-1">
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-[#dcdcdc] bg-white px-2 py-1.5 focus-within:border-[#2c2c2c]">
        {value.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 rounded-full bg-[#ececec] py-0.5 pl-2 pr-1 text-xs text-[#2c2c2c]"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => remove(tag)}
              className="flex h-4 w-4 items-center justify-center rounded-full text-[#6b6b6b] hover:bg-[#dcdcdc] hover:text-[#2c2c2c]"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={input}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={value.length ? "" : "Add a tag…"}
          className="h-6 min-w-[6rem] flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-[#9a9a9a]"
        />
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-[#dcdcdc] bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
          {suggestions.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => add(s)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-sm ${
                  i === active ? "bg-[#ececec]" : ""
                }`}
              >
                <span className={canCreate && i === 0 ? "italic text-[#6b6b6b]" : ""}>
                  {canCreate && i === 0 ? `Create “${s}”` : s}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
