import crypto from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { groq } from "next-sanity";
import { isSanityConfigured } from "@/sanity/env";
import { getSanityWriteClient, sanityClient } from "@/sanity/lib/client";
import {
  checkRateLimit,
  getClientIp,
  hashDeleteToken,
  sanitizeSlug,
} from "@/lib/comment-auth";

export interface PublicBlogComment {
  _id: string;
  postSlug: string;
  authorName: string;
  body: string;
  createdAt: string;
}

const COMMENTS_QUERY = groq`
  *[_type == "blogComment" && postSlug == $slug && approved == true]
    | order(createdAt desc) {
      _id,
      postSlug,
      authorName,
      body,
      createdAt
    }
`;

export const SELF_DELETE_WINDOW_MS = 15 * 60 * 1000;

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
    return NextResponse.json({ comments: [], configured: false });
  }

  try {
    const comments = await sanityClient.fetch<PublicBlogComment[]>(
      COMMENTS_QUERY,
      { slug },
    );
    return NextResponse.json({ comments, configured: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch comments" },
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

  let payload: { authorName?: string; body?: string; website?: string } = {};
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Honeypot trap for bots
  if (payload.website && payload.website.trim().length > 0) {
    return NextResponse.json({ ignored: true }, { status: 200 });
  }

  const authorName = (payload.authorName ?? "").trim();
  const commentBody = (payload.body ?? "").trim();

  if (authorName.length < 2 || authorName.length > 60) {
    return NextResponse.json(
      { error: "Name must be between 2 and 60 characters." },
      { status: 400 },
    );
  }

  if (commentBody.length < 2 || commentBody.length > 1000) {
    return NextResponse.json(
      { error: "Comment must be between 2 and 1000 characters." },
      { status: 400 },
    );
  }

  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`comment:${slug}:${ip}`, 5, 60_000)) {
    return NextResponse.json(
      { error: "Too many comments. Please wait a minute." },
      { status: 429 },
    );
  }

  try {
    const writeClient = getSanityWriteClient();
    const deleteToken = crypto.randomBytes(24).toString("hex");
    const deleteHash = hashDeleteToken(deleteToken);
    const createdAt = new Date().toISOString();

    const created = await writeClient.create({
      _type: "blogComment",
      postSlug: slug,
      authorName,
      body: commentBody,
      approved: true,
      createdAt,
      deleteHash,
    });

    revalidateTag(`comments:${slug}`, "max");

    const publicComment: PublicBlogComment = {
      _id: created._id,
      postSlug: slug,
      authorName,
      body: commentBody,
      createdAt,
    };

    return NextResponse.json(
      {
        comment: publicComment,
        deleteToken,
        expiresAt: Date.now() + SELF_DELETE_WINDOW_MS,
      },
      { status: 201 },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to submit comment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
