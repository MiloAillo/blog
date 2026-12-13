"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  // already signed in? skip the form instead of asking for the password again
  useEffect(() => {
    const t = setTimeout(async () => {
      const res = await fetch("/api/admin/posts", { cache: "no-store" }).catch(() => null);
      if (res?.ok) router.replace("/admin");
    }, 0);
    return () => clearTimeout(t);
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await adminFetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Wrong password.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-xs">
      <h1 className="text-lg font-semibold">Sign in</h1>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoFocus
        autoComplete="current-password"
        placeholder="Password"
        className="mt-4 h-10 w-full rounded-full border border-[#dcdcdc] bg-white px-4 text-sm outline-none focus:border-[#2c2c2c]"
      />
      <button
        type="submit"
        disabled={busy}
        className="mt-3 h-10 w-full rounded-full bg-[#2c2c2c] text-sm text-[#f7f7f7] disabled:opacity-50"
      >
        {busy ? "Checking…" : "Sign in"}
      </button>
      {error && <p className="mt-3 text-xs text-[#b3261e]">{error}</p>}
    </form>
  );
}
