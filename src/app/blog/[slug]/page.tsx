import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getAllPosts, getPostBySlug, firstImageInBody } from "@/lib/blog";
import PostHeader from "@/components/post-header";
import ShareButton from "@/components/share-button";

type Props = { params: Promise<{ slug: string }> };

// Known slugs are prerendered at build; a post created from the admin panel is
// rendered on demand (dynamicParams), and anything else hard-404s.
export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

const SITE_URL = "https://notes.milo.web.id";

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return { title: "Not found" };
  const previewImage = firstImageInBody(post.content) ?? "/og-default.png";
  return {
    title: post.meta.title,
    description: post.meta.summary,
    openGraph: {
      type: "article",
      title: post.meta.title,
      description: post.meta.summary,
      publishedTime: post.meta.date,
      images: [
        {
          url: new URL(previewImage, SITE_URL).toString(),
          width: 1200,
          height: 630,
          alt: post.meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.meta.title,
      description: post.meta.summary,
      images: [new URL(previewImage, SITE_URL).toString()],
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
        actions={<ShareButton />}
      />
      <div className="prose mt-8">
        <MDXRemote source={post.content} />
      </div>
    </article>
  );
}
