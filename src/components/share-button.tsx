"use client";

import { useEffect, useState } from "react";

export default function ShareButton({ url: urlProp }: { url?: string }) {
  const [url, setUrl] = useState(urlProp ?? "");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!url && typeof window !== "undefined") setUrl(window.location.href);
  }, [url]);

  const share = async () => {
    if (!url) return;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ url });
        return;
      }
      await navigator.clipboard.writeText(url);
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-label={copied ? "Copied" : "Share"}
      className="px-2 py-1 text-[#6b6b6b] hover:text-[#2c2c2c]"
    >
      {copied ? "Copied" : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.42" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
      )}
    </button>
  );
}
