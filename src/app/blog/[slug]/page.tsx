import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getAllPosts, getPostBySlug } from "@/lib/blog";
import PostHeader from "@/components/post-header";

type Props = { params: Promise<{ slug: string }> };

// Known slugs are prerendered at build; a post created from the admin panel is
// rendered on demand (dynamicParams), and anything else hard-404s.
export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return { title: "Not found" };
  return {
    title: post.meta.title,
    description: post.meta.summary,
    openGraph: {
      type: "article",
      title: post.meta.title,
      description: post.meta.summary,
      publishedTime: post.meta.date,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  return (
    <article>
      <PostHeader
        title={post.meta.title}
        summary={post.meta.summary}
        date={post.meta.date}
        categories={post.meta.categories}
      />
      <div className="prose mt-8">
        <MDXRemote source={post.content} />
      </div>
    </article>
  );
}
