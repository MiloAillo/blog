import { Suspense } from "react";
import type { Metadata } from "next";
import EditorClient from "./editor-client";

export const metadata: Metadata = { title: "Edit post", robots: { index: false } };

export default function EditPostPage() {
  return (
    <Suspense fallback={<p className="mt-6 text-sm text-[#9a9a9a]">Loading…</p>}>
      <EditorClient />
    </Suspense>
  );
}
