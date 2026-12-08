import { NextResponse, type NextRequest } from "next/server";
import { groq } from "next-sanity";
import { isSanityConfigured } from "@/sanity/env";
import { getSanityWriteClient, sanityClient } from "@/sanity/lib/client";
import {
  checkRateLimit,
  getClientIp,
  getEngagementDocId,
  sanitizeSlug,
} from "@/lib/comment-auth";

const ENGAGEMENT_QUERY = groq`
  *[_type == "blogEngagement" && slug == $slug][0] {
    "views": coalesce(views, 0),
    "likes": coalesce(likes, 0)
  }
`;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug: rawSlug } = await context.params;
  const slug = sanitizeSlug(rawSlug);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  if (!isSanityConfigured || !sanityClient) {
    return NextResponse.json({ views: 0, likes: 0, configured: false });
  }

  try {
    const data = await sanityClient.fetch<{
      views?: number;
      likes?: number;
    } | null>(ENGAGEMENT_QUERY, { slug });

    return NextResponse.json({
      views: data?.views ?? 0,
      likes: data?.likes ?? 0,
      configured: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load engagement" },
      { status: 500 },
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug: rawSlug } = await context.params;
  const slug = sanitizeSlug(rawSlug);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  if (!isSanityConfigured) {
    return NextResponse.json(
      { error: "Sanity CMS is not configured" },
      { status: 503 },
    );
  }

  let body: { action?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = body.action;
  if (action !== "view" && action !== "like" && action !== "unlike") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const ip = getClientIp(req.headers);
  const allowed = checkRateLimit(
    `engagement:${action}:${slug}:${ip}`,
    action === "view" ? 10 : 20,
    60_000,
  );
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const writeClient = getSanityWriteClient();
    const docId = getEngagementDocId(slug);

    await writeClient.createIfNotExists({
      _id: docId,
      _type: "blogEngagement",
      slug,
      views: 0,
      likes: 0,
    });

    let updated: { views?: number; likes?: number };

    if (action === "view") {
      updated = await writeClient
        .patch(docId)
        .setIfMissing({ views: 0, likes: 0 })
        .inc({ views: 1 })
        .commit<{ views?: number; likes?: number }>();
    } else if (action === "like") {
      updated = await writeClient
        .patch(docId)
        .setIfMissing({ views: 0, likes: 0 })
        .inc({ likes: 1 })
        .commit<{ views?: number; likes?: number }>();
    } else {
      const current = await writeClient.fetch<{ likes?: number } | null>(
        `*[_id == $docId][0]{ likes }`,
        { docId },
      );
      const nextLikes = Math.max(0, (current?.likes ?? 0) - 1);
      updated = await writeClient
        .patch(docId)
        .set({ likes: nextLikes })
        .commit<{ views?: number; likes?: number }>();
    }

    return NextResponse.json({
      views: updated.views ?? 0,
      likes: updated.likes ?? 0,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update engagement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
