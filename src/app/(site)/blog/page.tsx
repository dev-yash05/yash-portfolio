import { Suspense } from "react";
import { getPosts } from "@/sanity/lib/queries";
import { BlogListClient } from "@/components/blog/BlogListClient";

async function BlogListContent() {
  const posts = await getPosts();
  return <BlogListClient posts={posts} />;
}

export default function BlogIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-6 py-12 space-y-6 animate-pulse">
          <div className="h-8 w-24 rounded bg-muted/70" />
          <div className="h-24 rounded-xl bg-muted/40" />
          <div className="h-24 rounded-xl bg-muted/40" />
        </div>
      }
    >
      <BlogListContent />
    </Suspense>
  );
}
