import Link from "next/link";
import { isSanityConfigured } from "@/sanity/env";
import { SanityStudioClient } from "@/components/studio/SanityStudioClient";

export { metadata, viewport } from "next-sanity/studio";

export default function StudioPage() {
  if (!isSanityConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
        <div className="max-w-md rounded-xl border border-border bg-card p-6 space-y-4">
          <h1 className="text-lg font-bold">Sanity Studio Not Configured</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Set <code className="font-mono text-xs">NEXT_PUBLIC_SANITY_PROJECT_ID</code> and{" "}
            <code className="font-mono text-xs">NEXT_PUBLIC_SANITY_DATASET</code> in{" "}
            <code className="font-mono text-xs">.env.local</code>, then restart the dev server.
          </p>
          <Link
            href="/"
            className="inline-block rounded-md border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
          >
            Return to Portfolio
          </Link>
        </div>
      </div>
    );
  }

  return <SanityStudioClient />;
}
