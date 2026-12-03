"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ago, chHref, handleOf, metaLine, pct, recommend, useStore } from "@/lib/store";
import { API_KEY_CHANGED_EVENT, compact, getYoutubeApiKey } from "@/lib/yt";
import { ChannelAvatar, Thumb } from "@/components/VideoCard";
import Player from "@/components/Player";
import {
  BellIcon, ChevronDownIcon, DownloadIcon, ExternalIcon, MoreIcon, ShareIcon, ThumbDownIcon, ThumbUpIcon, TrashIcon,
} from "@/components/icons";

type Detail = { description: string; views: number; likes: number | null; pub: number };
type Like = "" | "up" | "down";

const LIKES = "youtube.likes";
const btn = "inline-flex h-10 items-center gap-2 rounded-full bg-yt-chip px-4 text-sm font-medium hover:bg-yt-chiph";
const menuItem = "flex w-full items-center gap-4 px-4 py-2 text-left text-sm hover:bg-yt-chip";
const panel = "absolute top-11 z-40 rounded-xl border border-yt-line bg-yt-modal py-2 shadow-xl";

function useLike(yt: string) {
  const [v, setV] = useState<Like>("");
  useEffect(() => {
    try { const m = JSON.parse(localStorage.getItem(LIKES) ?? "{}"); setV(m[yt] ?? ""); } catch { /* ignore */ }
  }, [yt]);
  const set = (n: "up" | "down") => {
    const next: Like = v === n ? "" : n;
    setV(next);
    try {
      const m = JSON.parse(localStorage.getItem(LIKES) ?? "{}");
      if (next) m[yt] = next; else delete m[yt];
      localStorage.setItem(LIKES, JSON.stringify(m));
    } catch { /* ignore */ }
  };
  return [v, set] as const;
}

export default function WatchPage() {
  const { id } = useParams<{ id: string }>();
  return <Watch key={id} id={id} />;
}

function Watch({ id }: { id: string }) {
  const { videos, channels, progress, info, setProgress, removeVideo, removeChannel, ready } = useStore();
  const router = useRouter();
  const seeds = useRef<Record<string, number>>({});
  const startRef = useRef<number | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [more, setMore] = useState(false);
  const [menu, setMenu] = useState<"" | "sub" | "more">("");
  const [toast, setToast] = useState("");
  const [relTab, setRelTab] = useState<"all" | "channel">("all");

  const v = videos.find((x) => x.id === id);
  const c = v && channels.find((x) => x.id === v.channelId);
  const [like, setLike] = useLike(v?.yt ?? "");

  // resume where you left off (unless you already finished it)
  if (v && ready && startRef.current === null) {
    const p = progress[v.yt];
    startRef.current = p && pct(p) < 95 ? p.t : 0;
  }

  const yt = v?.yt;
  useEffect(() => {
    if (!yt) return;
    let dead = false;
    let requestId = 0;
    const loadDetail = () => {
      const currentRequestId = ++requestId;
      const apiKey = getYoutubeApiKey();
      fetch(`/api/video?id=${yt}`, {
        headers: apiKey ? { "x-youtube-api-key": apiKey } : undefined,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (!dead && currentRequestId === requestId && d) setDetail(d); })
        .catch(() => {});
    };
    loadDetail();
    window.addEventListener(API_KEY_CHANGED_EVENT, loadDetail);
    return () => {
      dead = true;
      window.removeEventListener(API_KEY_CHANGED_EVENT, loadDetail);
    };
  }, [yt]);

  const rel = useMemo(() => {
    const others = videos.filter((x) => x.id !== id);
    others.forEach((x) => { if (seeds.current[x.id] === undefined) seeds.current[x.id] = Math.random(); });
    return recommend(others, progress, seeds.current, v?.channelId);
  }, [videos, progress, id, v?.channelId]);

  if (!ready) return null;
  if (!v || !c) return <p className="p-10 text-yt-sec">Video not found.</p>;

  const p = progress[v.yt];
  const subs = info[c.id]?.subs;
  const url = `https://www.youtube.com/watch?v=${v.yt}`;
  const views = detail?.views ?? v.views;
  const pub = detail?.pub ?? v.pub;
  const list = relTab === "channel" ? rel.filter((x) => x.channelId === v.channelId) : rel;

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2500); };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: v.title, url }); return; } catch { /* cancelled */ } }
    try { await navigator.clipboard.writeText(url); flash("Link copied to clipboard"); } catch { flash(url); }
  };
  const unsub = () => {
    setMenu("");
    if (confirm("Unsubscribe and remove this channel and its videos?")) { removeChannel(c.id); router.push("/"); }
  };
  const chip = (on: boolean) =>
    `inline-flex h-10 shrink-0 items-center rounded-lg px-3 text-sm font-medium ${on ? "bg-yt-text text-yt-bg" : "bg-yt-chip hover:bg-yt-chiph"}`;

  return (
    <div className="mx-auto flex max-w-[1800px] flex-col gap-6 p-4 lg:flex-row lg:p-6">
      {menu && <div className="fixed inset-0 z-30" onClick={() => setMenu("")} />}

      <div className="min-w-0 flex-1">
        <div className="aspect-video overflow-hidden rounded-xl bg-black">
          <Player yt={v.yt} start={startRef.current ?? 0} onProgress={setProgress} />
        </div>
        <h1 className="mt-3 text-xl font-semibold leading-7">{v.title}</h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-3">
          <Link href={chHref(c)}><ChannelAvatar c={c} size={40} /></Link>
          <Link href={chHref(c)} className="mr-3 leading-tight">
            <span className="block text-base font-medium">{c.name}</span>
            <span className="block text-xs text-yt-sec">{subs ? `${compact(subs)} subscribers` : handleOf(c)}</span>
          </Link>
          <div className="relative">
            <button className={btn} onClick={() => setMenu((m) => (m === "sub" ? "" : "sub"))}>
              <BellIcon className="h-5 w-5" />Subscribed<ChevronDownIcon className="h-4 w-4" />
            </button>
            {menu === "sub" && (
              <div className={`${panel} left-0 w-48`}>
                <button className={menuItem} onClick={unsub}>Unsubscribe</button>
              </div>
            )}
          </div>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <div className="flex h-9 items-center rounded-full bg-yt-chip">
              <button onClick={() => setLike("up")} className="flex h-9 items-center gap-2 rounded-l-full pl-4 pr-3 text-sm font-medium hover:bg-yt-chiph">
                <ThumbUpIcon className={`h-5 w-5 ${like === "up" ? "fill-current" : ""}`} />
                {detail?.likes != null ? compact(detail.likes + (like === "up" ? 1 : 0)) : "Like"}
              </button>
              <span className="h-6 w-px bg-yt-line" />
              <button onClick={() => setLike("down")} aria-label="Dislike" className="grid h-9 w-12 place-items-center rounded-r-full pl-1 hover:bg-yt-chiph">
                <ThumbDownIcon className={`h-5 w-5 ${like === "down" ? "fill-current" : ""}`} />
              </button>
            </div>
            <button className={btn} onClick={share}><ShareIcon className="h-5 w-5" />Share</button>
            <a className={btn} href={url} target="_blank" rel="noopener noreferrer"
              title="Downloads are offered by YouTube Premium. This opens the video on YouTube.">
              <DownloadIcon className="h-5 w-5" />Download
            </a>
            <div className="relative">
              <button aria-label="More actions" className="grid h-9 w-9 place-items-center rounded-full bg-yt-chip hover:bg-yt-chiph"
                onClick={() => setMenu((m) => (m === "more" ? "" : "more"))}>
                <MoreIcon className="h-5 w-5" />
              </button>
              {menu === "more" && (
                <div className={`${panel} right-0 w-60`}>
                  <a className={menuItem} href={url} target="_blank" rel="noopener noreferrer"><ExternalIcon className="h-5 w-5" />Open on YouTube</a>
                  <button className={menuItem} onClick={() => { removeVideo(v.id); router.push("/"); }}>
                    <TrashIcon className="h-5 w-5" />Remove from library
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`mt-4 rounded-xl bg-yt-chip p-3 text-sm ${more ? "" : "cursor-pointer hover:bg-yt-chiph"}`} onClick={() => !more && setMore(true)}>
          <p className="font-medium">
            {views !== undefined && <>{more ? views.toLocaleString() : compact(views)} views </>}
            {pub ? <span className="ml-1">{ago(pub)}</span> : null}
            {p && p.d > 0 && <span className="ml-2 font-normal text-yt-sec">· {Math.round(pct(p))}% watched</span>}
          </p>
          {detail?.description ? (
            <>
              <p className={`mt-2 whitespace-pre-wrap break-words ${more ? "" : "line-clamp-2"}`}>{detail.description}</p>
              <button className="mt-1 font-medium" onClick={(e) => { e.stopPropagation(); setMore((m) => !m); }}>
                {more ? "Show less" : "...more"}
              </button>
            </>
          ) : null}
        </div>
      </div>

      <div className="w-full shrink-0 lg:w-[402px]">
        <div className="no-scrollbar mb-3 flex gap-3 overflow-x-auto">
          <button className={chip(relTab === "all")} onClick={() => setRelTab("all")}>All</button>
          <button className={chip(relTab === "channel")} onClick={() => setRelTab("channel")}>From {c.name}</button>
        </div>
        <div className="space-y-2">
          {list.map((x) => {
            const k = channels.find((ch) => ch.id === x.channelId);
            if (!k) return null;
            return (
              <Link key={x.id} href={`/watch/${x.id}`} className="flex gap-2">
                <Thumb yt={x.yt} dur={x.dur} className="w-40 shrink-0 rounded-lg sm:w-44" />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-medium">{x.title}</p>
                  <p className="text-xs text-yt-sec">{k.name}</p>
                  <p className="text-xs text-yt-sec">{metaLine(x)}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-6 z-50 rounded-lg bg-[#212121] px-4 py-3 text-sm text-white shadow-lg">{toast}</div>
      )}
    </div>
  );
}
