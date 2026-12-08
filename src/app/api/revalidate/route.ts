import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { parseBody } from "next-sanity/webhook";

interface WebhookPayload {
  _type?: string;
  slug?: { current?: string } | string;
  postSlug?: string;
}

export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "SANITY_REVALIDATE_SECRET is not configured" },
      { status: 500 },
    );
  }

  try {
    const { isValidSignature, body } = await parseBody<WebhookPayload>(
      req,
      secret,
    );

    if (!isValidSignature) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 },
      );
    }

    if (!body?._type) {
      return NextResponse.json(
        { error: "Missing _type in payload" },
        { status: 400 },
      );
    }

    const slugValue =
      typeof body.slug === "string" ? body.slug : body.slug?.current;

    switch (body._type) {
      case "experience":
        revalidateTag("experiences", "max");
        break;
      case "project":
        revalidateTag("projects", "max");
        if (slugValue) revalidateTag(`project:${slugValue}`, "max");
        break;
      case "post":
        revalidateTag("blogs", "max");
        if (slugValue) revalidateTag(`blog:${slugValue}`, "max");
        break;
      case "blogComment":
        if (body.postSlug) revalidateTag(`comments:${body.postSlug}`, "max");
        break;
      case "blogEngagement":
        // Engagement counters are fetched live; do not invalidate static pages.
        break;
      default:
        break;
    }

    return NextResponse.json({
      revalidated: true,
      type: body._type,
      now: Date.now(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Revalidation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
