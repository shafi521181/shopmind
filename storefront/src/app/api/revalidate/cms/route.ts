import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

/**
 * On-demand CMS cache invalidation.
 * Secret must match backend CMS_REVALIDATE_SECRET (server-only).
 */
export async function POST(request: Request) {
  const secret = process.env.CMS_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: "revalidate_not_configured" }, { status: 503 });
  }

  const header = request.headers.get("x-cms-revalidate-secret");
  if (!header || header !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: { paths?: string[]; tags?: string[]; slug?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const paths = Array.isArray(body.paths) && body.paths.length > 0 ? body.paths : ["/"];
  for (const path of paths) {
    if (typeof path === "string" && path.startsWith("/")) {
      revalidatePath(path);
    }
  }

  const tags = Array.isArray(body.tags) ? body.tags : [];
  for (const tag of tags) {
    if (typeof tag === "string" && tag.length > 0) {
      revalidateTag(tag);
    }
  }

  return NextResponse.json({ ok: true, paths, tags, slug: body.slug ?? null });
}
