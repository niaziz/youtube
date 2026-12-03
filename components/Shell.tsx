"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { ago, chHref, useStore } from "@/lib/store";
import {
  API_KEY_CHANGED_EVENT,
  API_KEY_PROMPT_DISMISSED_STORAGE,
  API_KEY_SETUP_EVENT,
  API_KEY_STORAGE,
  isShortVideo,
} from "@/lib/yt";
import { ChannelAvatar, invBtn, pill } from "./VideoCard";
import {
  BellIcon, ChevronDownIcon, ChevronRightIcon, ChevronUpIcon, CloseIcon, HomeIcon, ImportIcon,
  MenuIcon, MicIcon, PlusIcon, SearchIcon, SubsIcon, VideoPlusIcon,
} from "./icons";

type SRC = new () => {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start(): void;
};

function Logo() {
  return (
    <Link href="/" aria-label="YouTube Home" className="flex items-center gap-1 pr-1 sm:pr-2">
      <svg viewBox="0 0 28 20" className="h-4 w-6 sm:h-5 sm:w-7">
        <rect width="28" height="20" rx="5" fill="#f00" />
        <path d="M11 6l7 4-7 4z" fill="#fff" />
      </svg>
      <span className="text-lg font-bold leading-none tracking-tighter sm:text-[22px]">YouTube</span>
    </Link>
  );
}

function Modal({ title, hint, onClose, children }: { title: string; hint: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-xl bg-yt-modal p-6 shadow-xl">
        <h2 className="text-xl font-medium">{title}</h2>
        <p className="mb-3 mt-1 text-sm text-yt-sec">{hint}</p>
        {children}
      </div>
    </div>
  );
}

const iconBtn = "grid h-11 w-11 place-items-center rounded-full hover:bg-yt-chip";
const menuItem = "flex min-h-11 w-full items-center gap-4 px-4 py-3 text-left text-sm hover:bg-yt-chip";
const panel = "absolute right-0 top-12 z-50 rounded-xl border border-yt-line bg-yt-modal py-2 shadow-xl";
export default function Shell({ children }: { children: ReactNode }) {
  const { channels, videos, progress, importChannels, addVideos } = useStore();
  const router = useRouter();
  const rawPath = usePathname();
  let path = rawPath;
  try { path = decodeURIComponent(rawPath); } catch { /* keep raw */ }

  const [mini, setMini] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [menu, setMenu] = useState<"" | "create" | "bell">("");
  const [focus, setFocus] = useState(false);
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<"" | "ch" | "vid" | "key">("");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);
  const [apiKey, setApiKey] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [requiresApiKey, setRequiresApiKey] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error: unknown) => {
      console.error("Could not register offline support", error);
    });
  }, []);

  useEffect(() => {
    let active = true;
    const checkConnection = async () => {
      if (!navigator.onLine) {
        setOnline(false);
        return;
      }
      try {
        const response = await fetch(`/manifest.webmanifest?connection-check=${Date.now()}`, { cache: "no-store" });
        if (active) setOnline(response.ok);
      } catch {
        if (active) setOnline(false);
      }
    };
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", checkConnection);
    window.addEventListener("offline", handleOffline);
    const interval = window.setInterval(checkConnection, 30_000);
    void checkConnection();
    return () => {
      active = false;
      window.removeEventListener("online", checkConnection);
      window.removeEventListener("offline", handleOffline);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadApiKey = async () => {
      let savedKey: string;
      let dismissed: boolean;
      try {
        savedKey = window.localStorage.getItem(API_KEY_STORAGE)?.trim() ?? "";
        dismissed = window.localStorage.getItem(API_KEY_PROMPT_DISMISSED_STORAGE) === "1";
      } catch {
        setRequiresApiKey(true);
        setModal("key");
        setMsg("Browser storage is unavailable. Enable local storage to save your API key.");
        return;
      }
      if (!active) return;
      setApiKey(savedKey);
      setApiKeyInput(savedKey);
      if (savedKey || dismissed) return;

      try {
        const response = await fetch("/api/yt?type=key-status", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not check API key configuration.");
        const result = await response.json() as { configured: boolean };
        if (active) {
          setRequiresApiKey(!result.configured);
          setModal("key");
        }
      } catch {
        if (active) {
          setRequiresApiKey(true);
          setModal("key");
          setMsg("Could not check server key settings. Paste your API key to continue.");
        }
      }
    };
    void loadApiKey();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const requestApiKey = () => {
      setApiKeyInput(apiKey);
      setMsg("");
      setModal("key");
    };
    window.addEventListener(API_KEY_SETUP_EVENT, requestApiKey);
    return () => window.removeEventListener(API_KEY_SETUP_EVENT, requestApiKey);
  }, [apiKey]);

  // "Notifications": new (last 7 days) videos you haven't watched yet
  const fresh = useMemo(
    () => videos.filter((v) => !isShortVideo(v) && v.pub && Date.now() - v.pub < 7 * 864e5 && !progress[v.yt]).sort((a, b) => (b.pub ?? 0) - (a.pub ?? 0)),
    [videos, progress]
  );

  const close = () => {
    if (modal === "key" && requiresApiKey && !apiKey) return;
    if (modal === "key" && !apiKey) {
      try {
        window.localStorage.setItem(API_KEY_PROMPT_DISMISSED_STORAGE, "1");
      } catch (error) {
        console.error("Could not save API key prompt preference", error);
      }
    }
    setModal("");
    setText("");
    setMsg("");
  };
  const onFile = (f?: File) => f && f.text().then(setText);
  const open = (m: "ch" | "vid" | "key") => {
    setMenu("");
    if (m === "key") {
      setApiKeyInput(apiKey);
      setMsg("");
    }
    setModal(m);
  };

  const search = (term: string) => { if (term.trim()) router.push(`/search?q=${encodeURIComponent(term.trim())}`); };
  const voice = () => {
    const w = window as unknown as { SpeechRecognition?: SRC; webkitSpeechRecognition?: SRC };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) { alert("Voice search isn’t supported in this browser."); return; }
    const r = new C();
    r.lang = navigator.language;
    r.onresult = (e) => { const t = e.results[0][0].transcript; setQ(t); search(t); };
    r.start();
  };

  const submit = async () => {
    if (modal === "key") {
      const candidate = apiKeyInput.trim();
      if (!candidate) return setMsg("Paste your YouTube API key first.");
      setBusy(true);
      setMsg("");
      try {
        const response = await fetch("/api/yt?type=validate", {
          headers: { "x-youtube-api-key": candidate },
        });
        const result = await response.json() as { error?: string };
        if (!response.ok) {
          throw new Error(result.error === "quota"
            ? "This API key has exceeded its YouTube quota."
            : "The key was not accepted. Check the key and enable YouTube Data API v3.");
        }
        try {
          window.localStorage.setItem(API_KEY_STORAGE, candidate);
          window.localStorage.removeItem(API_KEY_PROMPT_DISMISSED_STORAGE);
        } catch {
          throw new Error("Could not save the key in this browser. Check its storage settings.");
        }
        setApiKey(candidate);
        setRequiresApiKey(false);
        setModal("");
        setText("");
        setMsg("");
        window.dispatchEvent(new Event(API_KEY_CHANGED_EVENT));
      } catch (error) {
        setMsg(error instanceof Error ? error.message : "Could not validate the API key.");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (modal === "ch") {
      const n = importChannels(text);
      if (!n) return setMsg("No new channels found.");
      close();
    } else {
      setBusy(true);
      const errs = await addVideos(text);
      setBusy(false);
      if (errs.length) setMsg(errs.join("\n")); else close();
    }
  };

  const item = (href: string, active: boolean, content: ReactNode) => (
    <Link key={href} href={href} onClick={() => setDrawer(false)}
      className={`flex h-11 items-center gap-6 rounded-lg px-3 hover:bg-yt-chip ${active ? "bg-yt-chip font-medium" : ""}`}>
      {content}
    </Link>
  );

  const shown = showAll ? channels : channels.slice(0, 7);
  const fullNav = (
    <nav className="space-y-0.5">
      {item("/", path === "/", <><HomeIcon /><span>Home</span></>)}
      <hr className="my-3 border-yt-line" />
      <div className="flex items-center gap-1 px-3 py-1.5 text-base font-medium">Subscriptions <ChevronRightIcon className="h-4 w-4" /></div>
      {shown.map((c) => item(chHref(c), path.toLowerCase() === chHref(c).toLowerCase(),
        <><ChannelAvatar c={c} size={24} /><span className="truncate">{c.name}</span></>))}
      {channels.length > 7 && (
        <button onClick={() => setShowAll((s) => !s)} className="flex h-11 w-full items-center gap-6 rounded-lg px-3 hover:bg-yt-chip">
          {showAll ? <ChevronUpIcon /> : <ChevronDownIcon />}<span>{showAll ? "Show less" : "Show more"}</span>
        </button>
      )}
    </nav>
  );
  const miniCls = "flex h-[74px] w-full flex-col items-center justify-center gap-1.5 rounded-lg text-[10px] hover:bg-yt-chip";
  const miniNav = (
    <nav className="space-y-1">
      <Link href="/" className={miniCls}><HomeIcon /><span>Home</span></Link>
      <button onClick={() => setMini(false)} className={miniCls}><SubsIcon /><span>Subscriptions</span></button>
    </nav>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-yt-bg text-yt-text">
      <header className="grid h-[104px] shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[56px_48px] items-center gap-x-1 px-2 sm:h-14 sm:grid-rows-1 sm:gap-x-2 sm:px-4">
        <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1 md:min-w-[200px]">
          <button aria-label="Guide" className={iconBtn}
            onClick={() => (window.innerWidth < 1100 || path.startsWith("/watch") ? setDrawer((d) => !d) : setMini((m) => !m))}>
            <MenuIcon />
          </button>
          <Logo />
        </div>

        <div className="col-span-3 row-start-2 mx-0 flex w-full min-w-0 max-w-none items-center gap-2 sm:col-start-2 sm:col-span-1 sm:row-start-1 sm:mx-auto sm:max-w-[728px] sm:gap-3 sm:pl-10">
          <form className="flex min-w-0 flex-1" onSubmit={(e) => { e.preventDefault(); search(q); }}>
            <div className={`flex h-10 min-w-0 flex-1 items-center rounded-l-full border pr-1 ${focus ? "border-yt-blue pl-3" : "border-yt-line pl-4"}`}>
              {focus && <SearchIcon className="mr-3 h-5 w-5 shrink-0" />}
              <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
                placeholder="Search" autoComplete="off" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none" />
              {q && (
                <button type="button" aria-label="Clear" onMouseDown={(e) => { e.preventDefault(); setQ(""); }}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-yt-chip">
                  <CloseIcon className="h-5 w-5" />
                </button>
              )}
            </div>
            <button type="submit" aria-label="Search"
              className="grid h-11 w-12 shrink-0 place-items-center rounded-r-full border border-l-0 border-yt-line bg-yt-chip hover:bg-yt-chiph sm:w-16">
              <SearchIcon />
            </button>
          </form>
          <button aria-label="Search with your voice" onClick={voice}
            className="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-yt-chip hover:bg-yt-chiph sm:grid">
            <MicIcon />
          </button>
        </div>

        <div className="col-start-3 row-start-1 flex items-center justify-end gap-1 md:min-w-[200px]">
          <div className="relative">
            <button aria-label="Create" onClick={() => setMenu((m) => (m === "create" ? "" : "create"))}
              className="flex h-10 items-center gap-1 rounded-full bg-yt-chip pl-3 pr-3 text-sm font-medium hover:bg-yt-chiph sm:pr-4">
              <PlusIcon /><span className="hidden sm:inline">Create</span>
            </button>
            {menu === "create" && (
              <div className={`${panel} w-56`}>
                <button className={menuItem} onClick={() => open("vid")}><VideoPlusIcon />Add video</button>
                <button className={menuItem} onClick={() => open("ch")}><ImportIcon />Import channels</button>
                <button className={menuItem} onClick={() => open("key")}>YouTube API key</button>
              </div>
            )}
          </div>
          <div className="relative">
            <button aria-label="Notifications" className={`${iconBtn} relative`} onClick={() => setMenu((m) => (m === "bell" ? "" : "bell"))}>
              <BellIcon />
              {fresh.length > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-medium leading-none text-white">
                  {fresh.length > 9 ? "9+" : fresh.length}
                </span>
              )}
            </button>
            {menu === "bell" && (
              <div className={`${panel} w-[min(360px,92vw)] max-h-[70vh] overflow-y-auto !py-0`}>
                <div className="border-b border-yt-line px-4 py-3 text-base font-medium">Notifications</div>
                {fresh.length === 0 && <p className="px-4 py-10 text-center text-sm text-yt-sec">Nothing new in the last 7 days.</p>}
                {fresh.slice(0, 8).map((v) => {
                  const c = channels.find((x) => x.id === v.channelId);
                  if (!c) return null;
                  return (
                    <Link key={v.id} href={`/watch/${v.id}`} onClick={() => setMenu("")} className="flex gap-3 px-4 py-3 hover:bg-yt-chip">
                      <ChannelAvatar c={c} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm">{c.name} uploaded: {v.title}</p>
                        <p className="mt-1 text-xs text-yt-sec">{ago(v.pub ?? v.ts)}</p>
                      </div>
                      <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-yt-chip">
                        <Image src={`https://i.ytimg.com/vi/${v.yt}/mqdefault.jpg`} alt="" fill sizes="96px" className="object-cover" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
          <span className="hidden text-xs text-yt-sec lg:inline">Saved on this device</span>
        </div>
      </header>
      {!online && (
        <div role="status" className="shrink-0 bg-yt-chip px-4 py-2 text-center text-xs text-yt-sec">
          Offline — saved library, loaded details, and cached thumbnails are available; video playback needs internet.
        </div>
      )}
      {menu && <div className="fixed inset-0 z-40" onClick={() => setMenu("")} />}

      <div className="relative flex min-h-0 flex-1">
        {!path.startsWith("/watch") && (
          <aside className={`hidden shrink-0 overflow-y-auto min-[1100px]:block ${mini ? "w-[72px] p-1" : "w-60 p-3"}`}>
            {mini ? miniNav : fullNav}
          </aside>
        )}
        {drawer && (
          <>
            <div className="absolute inset-0 z-20 bg-black/50" onClick={() => setDrawer(false)} />
            <aside className="absolute inset-y-0 left-0 z-30 w-60 overflow-y-auto bg-yt-bg p-3 shadow-xl">{fullNav}</aside>
          </>
        )}
        <main className="min-w-0 flex-1 overflow-y-auto overscroll-y-contain">{children}</main>
      </div>

      {modal && (
        <Modal onClose={close}
          title={modal === "ch" ? "Import channels" : modal === "key" ? "Connect YouTube" : "Add videos"}
          hint={modal === "ch"
            ? "Paste channel names (one per line), a JSON array, or upload YouTube Takeout’s subscriptions.csv. Only these channels will ever appear."
            : modal === "key"
              ? "Paste a YouTube Data API v3 key. It is saved in this browser and sent to this app to load channel data."
              : "Paste YouTube links, one per line. Title and channel are fetched automatically. Links from channels you haven’t imported are blocked."}>
          {modal === "key" ? (
            <div>
              <label htmlFor="youtube-api-key" className="mb-2 block text-sm font-medium">YouTube API key</label>
              <input id="youtube-api-key" type="password" autoComplete="off" spellCheck={false}
                value={apiKeyInput} onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Paste your API key"
                className="w-full rounded-lg border border-yt-line bg-transparent p-3 font-mono text-sm" />
              <p className="mt-2 text-xs text-yt-sec">Restrict the key to YouTube Data API v3 in Google Cloud. No sign-in is used.</p>
            </div>
          ) : (
            <>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6}
                placeholder={modal === "ch" ? "Fireship\nVeritasium\n3Blue1Brown" : "https://www.youtube.com/watch?v=..."}
                className="w-full rounded-lg border border-yt-line bg-transparent p-3 font-mono text-sm" />
              {modal === "ch" && <input type="file" accept=".csv,.json,.txt" className="mt-2 text-sm" onChange={(e) => onFile(e.target.files?.[0])} />}
            </>
          )}
          {msg && <p className="mt-2 whitespace-pre-line text-sm text-yt-sec">{msg}</p>}
          <div className="mt-4 flex justify-end gap-2">
            {!(modal === "key" && requiresApiKey && !apiKey) && <button className={pill} onClick={close}>Cancel</button>}
            <button disabled={busy} onClick={submit} className={invBtn}>
              {busy ? (modal === "key" ? "Checking key…" : "Checking…")
                : modal === "key" ? "Save key" : modal === "ch" ? "Import" : "Add"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
