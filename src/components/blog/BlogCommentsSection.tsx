"use client";

import { useEffect, useState } from "react";
import { TrashIcon } from "@radix-ui/react-icons";
import type { PublicBlogComment } from "@/app/api/comments/[slug]/route";

interface StoredDeleteGrant {
  token: string;
  expiresAt: number;
}

const STORAGE_KEY = "blog:comment_delete_grants";

function loadDeleteGrants(): Record<string, StoredDeleteGrant> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredDeleteGrant>;
    const now = Date.now();
    const active: Record<string, StoredDeleteGrant> = {};
    for (const [id, grant] of Object.entries(parsed)) {
      if (grant && grant.expiresAt > now) {
        active[id] = grant;
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(active));
    return active;
  } catch {
    return {};
  }
}

function saveDeleteGrant(
  commentId: string,
  token: string,
  expiresAt: number,
): Record<string, StoredDeleteGrant> {
  const current = loadDeleteGrants();
  const next = { ...current, [commentId]: { token, expiresAt } };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

function removeDeleteGrant(commentId: string): Record<string, StoredDeleteGrant> {
  const current = loadDeleteGrants();
  delete current[commentId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  return current;
}

function formatCommentDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function BlogCommentsSection({ slug }: { slug: string }) {
  const [comments, setComments] = useState<PublicBlogComment[]>([]);
  const [grants, setGrants] = useState<Record<string, StoredDeleteGrant>>({});
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);

  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchComments() {
      const activeGrants = loadDeleteGrants();
      try {
        const res = await fetch(`/api/comments/${slug}`);
        if (res.ok) {
          const data = (await res.json()) as {
            comments: PublicBlogComment[];
            configured?: boolean;
          };
          if (!cancelled) {
            setGrants(activeGrants);
            setComments(data.comments ?? []);
            setConfigured(data.configured ?? true);
          }
        }
      } catch {
        if (!cancelled) {
          setGrants(activeGrants);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchComments();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authorName.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (body.trim().length < 2) {
      setError("Please enter a comment (at least 2 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/comments/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, body, website }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not post comment.");
        return;
      }

      if (data.comment) {
        setComments((prev) => [data.comment, ...prev]);
        if (data.deleteToken && data.expiresAt) {
          setGrants(
            saveDeleteGrant(data.comment._id, data.deleteToken, data.expiresAt),
          );
        }
      }
      setAuthorName("");
      setBody("");
    } catch {
      setError("Network error while posting comment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOwnComment = async (commentId: string) => {
    const grant = grants[commentId];
    if (!grant || deletingId) return;

    setDeletingId(commentId);
    setError(null);

    try {
      const res = await fetch(`/api/comments/item/${commentId}`, {
        method: "DELETE",
        headers: { "x-delete-token": grant.token },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not delete comment.");
        if (res.status === 403 || res.status === 404) {
          setGrants(removeDeleteGrant(commentId));
        }
        return;
      }

      setComments((prev) => prev.filter((c) => c._id !== commentId));
      setGrants(removeDeleteGrant(commentId));
    } catch {
      setError("Network error while deleting comment.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-6 border-t border-border pt-10">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground tracking-tight">
          Discussion
        </h2>
        <span className="text-xs font-mono text-muted-foreground">
          {comments.length} {comments.length === 1 ? "comment" : "comments"}
        </span>
      </div>

      {!configured ? (
        <div className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">
          Comments will be enabled once Sanity CMS environment variables are
          configured.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-border bg-card p-5 space-y-4 transition-colors"
        >
          {/* Honeypot field hidden from human users */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          <div className="space-y-1.5">
            <label
              htmlFor="comment-author"
              className="block text-xs font-medium text-foreground"
            >
              Name
            </label>
            <input
              id="comment-author"
              type="text"
              required
              maxLength={60}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="comment-body"
              className="block text-xs font-medium text-foreground"
            >
              Comment
            </label>
            <textarea
              id="comment-body"
              required
              rows={3}
              maxLength={1000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your thoughts or ask a question..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none transition-colors resize-y"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex items-center justify-between gap-4">
            <span className="text-[11px] text-muted-foreground">
              You can delete your own comment within 15 minutes of posting.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-foreground px-4 py-2 text-xs font-semibold text-background hover:bg-foreground/90 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              {submitting ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-20 rounded-xl border border-border bg-card/60" />
          <div className="h-20 rounded-xl border border-border bg-card/60" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No comments yet. Be the first to share a thought.
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => {
            const canSelfDelete = Boolean(grants[comment._id]);

            return (
              <div
                key={comment._id}
                className="rounded-xl border border-border bg-card p-4 space-y-2 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-foreground">
                      {comment.authorName}
                    </span>
                    <span className="text-muted-foreground/60">•</span>
                    <span className="text-muted-foreground font-mono">
                      {formatCommentDate(comment.createdAt)}
                    </span>
                  </div>

                  {canSelfDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteOwnComment(comment._id)}
                      disabled={deletingId === comment._id}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground hover:border-red-500/40 hover:text-red-500 transition-colors cursor-pointer"
                      aria-label="Delete your comment"
                    >
                      <TrashIcon className="h-3 w-3" />
                      <span>
                        {deletingId === comment._id ? "Deleting..." : "Delete"}
                      </span>
                    </button>
                  )}
                </div>

                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                  {comment.body}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
