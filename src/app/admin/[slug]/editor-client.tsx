"use client";

import { useParams } from "next/navigation";
import PostEditor from "@/components/post-editor";

export default function EditorClient() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";
  return <PostEditor slug={slug} />;
}
