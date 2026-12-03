import { NextRequest, NextResponse } from "next/server";

const KEY = process.env.YOUTUBE_API_KEY;
interface Item {
  snippet: { description?: string; publishedAt: string; title: string };
  statistics?: { viewCount?: string; likeCount?: string };
}

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const suppliedKey = req.headers.get("x-youtube-api-key")?.trim();
  const key = suppliedKey || KEY;
  if (!key) return NextResponse.json({ error: "missing_key" }, { status: 500 });
  if (!/^[\w-]{11}$/.test(id)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const r = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({ part: "snippet,statistics", id, key })}`,
    suppliedKey ? { cache: "no-store" } : { next: { revalidate: 1800 } }
  );
  if (!r.ok) return NextResponse.json({ error: "api" }, { status: 502 });
  const d = (await r.json()) as { items?: Item[] };
  const v = d.items?.[0];
  if (!v) return NextResponse.json({ error: "notfound" }, { status: 404 });
  return NextResponse.json({
    description: v.snippet.description ?? "",
    views: Number(v.statistics?.viewCount ?? 0),
    likes: v.statistics?.likeCount ? Number(v.statistics.likeCount) : null,
    pub: Date.parse(v.snippet.publishedAt),
  });
}
