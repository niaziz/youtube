export type ChannelInfo = {
  ytId: string; title: string; handle: string; description: string; avatar: string; banner: string;
  subs: number | null; videos: number; views: number; country: string; joined: string; uploads: string; at: number;
};
export type ApiVideo = { yt: string; title: string; pub: number; views: number; dur: number; chId: string; isShort?: boolean };
export type ApiPlaylist = { id: string; title: string; desc: string; count: number; thumb: string };

export const API_KEY_STORAGE = "channelhub.youtubeApiKey.v1";
export const API_KEY_PROMPT_DISMISSED_STORAGE = "channelhub.youtubeApiKeyPromptDismissed.v1";
export const API_KEY_CHANGED_EVENT = "channelhub:youtube-api-key-changed";
export const API_KEY_SETUP_EVENT = "channelhub:request-youtube-api-key";

export function getYoutubeApiKey(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(API_KEY_STORAGE) ?? "";
}

export function isShortVideo(video: { dur?: number; isShort?: boolean }) {
  // The public API has no Shorts flag; use YouTube's current three-minute limit.
  return video.isShort === true || (video.dur !== undefined && video.dur > 0 && video.dur <= 180);
}

const cache = new Map<string, Promise<unknown>>();

export function ytGet<T>(params: Record<string, string | undefined>): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const query = qs.toString();
  const apiKey = getYoutubeApiKey();
  const cacheKey = `${query}\n${apiKey}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit as Promise<T>;
  const p = fetch("/api/yt?" + query, {
    headers: apiKey ? { "x-youtube-api-key": apiKey } : undefined,
  }).then(async (r) => {
    const d = await r.json();
    if (!r.ok) throw new Error(d.error ?? "error");
    return d as T;
  });
  cache.set(cacheKey, p);
  p.catch(() => cache.delete(cacheKey));
  return p;
}

export const compact = (n: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 }).format(n);
