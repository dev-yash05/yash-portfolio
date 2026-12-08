"use client";

import { useEffect, useState } from "react";
import { EyeOpenIcon, HeartFilledIcon, HeartIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";

interface BlogEngagementBarProps {
  slug: string;
  variant?: "inline" | "action";
}

export function BlogEngagementBar({
  slug,
  variant = "action",
}: BlogEngagementBarProps) {
  const [views, setViews] = useState<number | null>(null);
  const [likes, setLikes] = useState<number | null>(null);
  const [hasLiked, setHasLiked] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const likedKey = `blog:liked:${slug}`;
    const viewedKey = `blog:viewed:${slug}`;

    let cancelled = false;

    async function syncEngagement() {
      const storedLiked = localStorage.getItem(likedKey) === "1";
      try {
        const alreadyViewed = sessionStorage.getItem(viewedKey) === "1";

        if (!alreadyViewed && variant === "action") {
          sessionStorage.setItem(viewedKey, "1");
          const res = await fetch(`/api/engagement/${slug}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "view" }),
          });
          if (res.ok) {
            const data = (await res.json()) as { views: number; likes: number };
            if (!cancelled) {
              setHasLiked(storedLiked);
              setViews(data.views);
              setLikes(data.likes);
            }
            return;
          }
        }

        const res = await fetch(`/api/engagement/${slug}`);
        if (res.ok) {
          const data = (await res.json()) as { views: number; likes: number };
          if (!cancelled) {
            setHasLiked(storedLiked);
            setViews(data.views);
            setLikes(data.likes);
          }
        }
      } catch {
        if (!cancelled) {
          setHasLiked(storedLiked);
        }
      }
    }

    syncEngagement();

    return () => {
      cancelled = true;
    };
  }, [slug, variant]);

  const handleToggleLike = async () => {
    if (isUpdating) return;
    const nextLiked = !hasLiked;
    const prevLikes = likes ?? 0;

    setIsUpdating(true);
    setHasLiked(nextLiked);
    setLikes(Math.max(0, prevLikes + (nextLiked ? 1 : -1)));
    localStorage.setItem(`blog:liked:${slug}`, nextLiked ? "1" : "0");

    try {
      const res = await fetch(`/api/engagement/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: nextLiked ? "like" : "unlike" }),
      });
      if (res.ok) {
        const data = (await res.json()) as { views: number; likes: number };
        setViews(data.views);
        setLikes(data.likes);
      } else {
        setHasLiked(!nextLiked);
        setLikes(prevLikes);
        localStorage.setItem(`blog:liked:${slug}`, !nextLiked ? "1" : "0");
      }
    } catch {
      setHasLiked(!nextLiked);
      setLikes(prevLikes);
      localStorage.setItem(`blog:liked:${slug}`, !nextLiked ? "1" : "0");
    } finally {
      setIsUpdating(false);
    }
  };

  if (variant === "inline") {
    return (
      <span className="inline-flex items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <EyeOpenIcon className="h-3.5 w-3.5" />
          {views === null ? "—" : views.toLocaleString()} views
        </span>
        <span className="inline-flex items-center gap-1.5">
          <HeartIcon className="h-3.5 w-3.5" />
          {likes === null ? "—" : likes.toLocaleString()} likes
        </span>
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors">
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 font-mono">
          <EyeOpenIcon className="h-3.5 w-3.5" />
          {views === null ? "—" : views.toLocaleString()} views
        </span>
        <span className="text-border">•</span>
        <span>Enjoyed this post?</span>
      </div>

      <button
        type="button"
        onClick={handleToggleLike}
        disabled={isUpdating}
        aria-pressed={hasLiked}
        className={cn(
          "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
          hasLiked
            ? "border-accent/40 bg-accent-bg text-accent"
            : "border-border bg-muted/50 text-foreground hover:bg-muted hover:border-foreground/30",
        )}
      >
        {hasLiked ? (
          <HeartFilledIcon className="h-3.5 w-3.5" />
        ) : (
          <HeartIcon className="h-3.5 w-3.5" />
        )}
        <span>{hasLiked ? "Liked" : "Like"}</span>
        <span className="font-mono text-[11px] opacity-80">
          {likes === null ? 0 : likes.toLocaleString()}
        </span>
      </button>
    </div>
  );
}
