import type { Metadata } from "next";
import PostList from "@/components/post-list";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminPage() {
  return <PostList />;
}
