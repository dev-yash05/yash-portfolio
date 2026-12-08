import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { isSanityConfigured } from "@/sanity/env";
import { getSanityWriteClient } from "@/sanity/lib/client";
import {
  hashDeleteToken,
  timingSafeEqualStr,
} from "@/lib/comment-auth";
import { SELF_DELETE_WINDOW_MS } from "@/app/api/comments/[slug]/route";

interface CommentRecord {
  _id: string;
  postSlug?: string;
  createdAt?: string;
  deleteHash?: string;
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
    return NextResponse.json({ error: "Invalid comment ID" }, { status: 400 });
  }

  if (!isSanityConfigured) {
    return NextResponse.json(
      { error: "Sanity CMS is not configured" },
      { status: 503 },
    );
  }

  const adminSecret = req.headers.get("x-admin-secret");
  const deleteToken = req.headers.get("x-delete-token");
  const expectedAdminSecret = process.env.SANITY_REVALIDATE_SECRET;

  const isAdminAuthorized = Boolean(
    adminSecret &&
      expectedAdminSecret &&
      timingSafeEqualStr(adminSecret, expectedAdminSecret),
  );

  if (!isAdminAuthorized && !deleteToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const writeClient = getSanityWriteClient();
    const existing = await writeClient.fetch<CommentRecord | null>(
      `*[_type == "blogComment" && _id == $id][0]{ _id, postSlug, createdAt, deleteHash }`,
      { id },
    );

    if (!existing) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    if (!isAdminAuthorized) {
      if (!deleteToken || !existing.deleteHash) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const providedHash = hashDeleteToken(deleteToken);
      if (!timingSafeEqualStr(providedHash, existing.deleteHash)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const createdMs = existing.createdAt
        ? Date.parse(existing.createdAt)
        : 0;
      if (
        Number.isNaN(createdMs) ||
        Date.now() - createdMs > SELF_DELETE_WINDOW_MS
      ) {
        return NextResponse.json(
          { error: "Self-delete window (15 minutes) has expired." },
          { status: 403 },
        );
      }
    }

    await writeClient.delete(id);

    if (existing.postSlug) {
      revalidateTag(`comments:${existing.postSlug}`, "max");
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete comment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
