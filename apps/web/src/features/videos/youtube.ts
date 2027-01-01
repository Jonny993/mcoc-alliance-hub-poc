/** What the app keeps of a YouTube link: the video id and the second to start from. */
export interface YouTubeRef {
  id: string;
  startSeconds: number;
}

const ID = /^[A-Za-z0-9_-]{11}$/;

/** "1h2m3s", "90s" or "90" (YouTube's `t` and `start` values) as seconds; 0 when it is not one. */
export function parseStart(value: string | null): number {
  if (!value) return 0;
  if (/^\d+$/.test(value)) return Number(value);
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
  if (!match || !match[0]) return 0;
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
}

/**
 * The id and start time of a YouTube link (youtu.be, watch, shorts, live, embed), or null when it
 * is not one. Anything else (another site, a playlist alone) is refused, so only YouTube is ever
 * embedded.
 */
export function parseYouTube(link: string): YouTubeRef | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | undefined;
  if (host === "youtu.be") id = url.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, kind, rest] = url.pathname.split("/");
    if (kind === "watch") id = url.searchParams.get("v") ?? undefined;
    else if (kind && ["shorts", "live", "embed"].includes(kind)) id = rest;
  }
  if (!id || !ID.test(id)) return null;
  return {
    id,
    startSeconds: parseStart(url.searchParams.get("t") ?? url.searchParams.get("start")),
  };
}

/** The embedded player: no cookies until played, related videos from the same channel only, and on iPhone full screen at once (`playsinline=0`). */
export function embedUrl(ref: YouTubeRef, autoplay = true): string {
  const params = new URLSearchParams({
    rel: "0",
    autoplay: autoplay ? "1" : "0",
    playsinline: "0",
  });
  if (ref.startSeconds > 0) params.set("start", String(ref.startSeconds));
  return `https://www.youtube-nocookie.com/embed/${ref.id}?${params}`;
}

/** The link to the video on YouTube, at the same second. */
export function watchUrl(ref: YouTubeRef): string {
  const base = `https://www.youtube.com/watch?v=${ref.id}`;
  return ref.startSeconds > 0 ? `${base}&t=${ref.startSeconds}s` : base;
}
