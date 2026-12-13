import { Suspense } from "react";
import type { Metadata } from "next";
import NewEditorClient from "./editor-client";

export const metadata: Metadata = { title: "New post", robots: { index: false } };

export default function NewPostPage() {
  return (
    <Suspense fallback={<p className="mt-6 text-sm text-[#9a9a9a]">Loading…</p>}>
      <NewEditorClient />
    </Suspense>
  );
}
