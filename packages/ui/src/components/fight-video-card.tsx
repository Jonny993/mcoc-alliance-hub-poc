"use client";

import { ExternalLink, MonitorPlay, Play } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "../lib/cn";
import { Button } from "./button";
import { type ChampionClass } from "./champion-card";
import { ChampionPortrait } from "./champion-portrait";

export interface FightVideoChampion {
  name: string;
  championClass: ChampionClass;
  imageUrl?: string | null | undefined;
  /** Tried when `imageUrl` fails to load (the wiki picture). */
  fallbackImageUrl?: string | null | undefined;
  /** Stars, rank and ascension when the video says them, for example "7★ R5 A2". */
  version?: string | undefined;
}

export interface FightVideoCardProps {
  /** The counter that won the fight, and the defender it was filmed against. */
  counter: FightVideoChampion;
  defender: FightVideoChampion;
  /** Address of the embedded player (loaded only once the card is tapped). */
  embedSrc: string;
  /** The video on YouTube, for when the embed cannot play it. */
  watchHref: string;
  /** A few words on how the fight goes. */
  note?: string | undefined;
  /** Badges and the author, under the note. */
  meta?: ReactNode;
  /** Actions on the video, such as remove. */
  actions?: ReactNode;
  className?: string;
}

/** A champion's name, with its version next to it in a quieter colour when it is known. */
function Side({ champion }: { champion: FightVideoChampion }) {
  return (
    <span className="flex min-w-0 items-baseline gap-1.5">
      <span className="truncate">{champion.name}</span>
      {champion.version && (
        <span className="text-fg-muted shrink-0 text-[12px] font-normal">{champion.version}</span>
      )}
    </span>
  );
}

function Portrait({ champion }: { champion: FightVideoChampion }) {
  return (
    <span
      className="rounded-card bg-surface-2 relative aspect-square h-[68%] overflow-hidden border-2 shadow-lg"
      style={{ borderColor: `var(--class-${champion.championClass})` }}
    >
      {(champion.imageUrl ?? champion.fallbackImageUrl) && (
        <ChampionPortrait
          src={champion.imageUrl ?? champion.fallbackImageUrl ?? ""}
          fallbackSrc={champion.fallbackImageUrl}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}

interface YouTubePlayer {
  playVideo: () => void;
}
interface YouTubeApi {
  Player: new (
    element: HTMLIFrameElement,
    options: { events: { onReady: (event: { target: YouTubePlayer }) => void } },
  ) => unknown;
}
type YouTubeWindow = Window & {
  YT?: YouTubeApi;
  onYouTubeIframeAPIReady?: () => void;
};

let apiPromise: Promise<YouTubeApi> | null = null;
/** Loads YouTube's player script once (only ever called on the iPhone, for a card near the screen). */
function loadYouTubeApi(): Promise<YouTubeApi> {
  const win = window as YouTubeWindow;
  if (win.YT?.Player) return Promise.resolve(win.YT);
  apiPromise ??= new Promise((resolve, reject) => {
    const previous = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (win.YT) resolve(win.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("YouTube player script failed to load"));
    };
    document.head.append(script);
  });
  return apiPromise;
}

function isMobileSafari(): boolean {
  const { userAgent, vendor, platform, maxTouchPoints } = navigator;
  return (
    vendor.includes("Apple") &&
    !/CriOS|FxiOS|EdgiOS/.test(userAgent) &&
    (/^iP/.test(platform) || (platform === "MacIntel" && maxTouchPoints > 1))
  );
}

function withParams(src: string, params: Record<string, string>): string {
  const url = new URL(src);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  if (params.enablejsapi) url.searchParams.set("origin", window.location.origin);
  return url.toString();
}

/**
 * The player, drawn at 960x540 and scaled down to the card: YouTube picks the starting quality
 * from the size of the player, so this starts in HD instead of the smallest size (an experiment:
 * YouTube does not let a page choose the quality).
 */
function ScaledFrame({
  src,
  title,
  prepared,
  onPlayer,
}: {
  src: string;
  title: string;
  prepared: boolean;
  onPlayer: (player: YouTubePlayer) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0.3);

  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const update = () => setScale(node.clientWidth / 960);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = frame.current;
    if (!prepared || !element) return;
    let cancelled = false;
    loadYouTubeApi()
      .then((api) => {
        if (cancelled) return;
        new api.Player(element, { events: { onReady: (event) => onPlayer(event.target) } });
      })
      .catch(() => {
        // Without the script the tap simply loads the player as usual.
      });
    return () => {
      cancelled = true;
    };
    // `onPlayer` only stores the player; it must not restart the setup.
  }, [prepared]);

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <iframe
        ref={frame}
        title={title}
        src={src}
        width={960}
        height={540}
        className="absolute top-0 left-0 origin-top-left border-0 bg-black"
        style={{ transform: `scale(${scale})` }}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}

/**
 * A fight video of the alliance: the counter and the defender side by side, a play button and the
 * few words about the fight. Tapping the poster loads the YouTube player in its place and starts
 * it (on iPhone it opens full screen); nothing from YouTube loads before that.
 */
export function FightVideoCard({
  counter,
  defender,
  embedSrc,
  watchHref,
  note,
  meta,
  actions,
  className,
}: FightVideoCardProps) {
  const [playing, setPlaying] = useState<"full" | "page" | null>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const article = useRef<HTMLElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const [mobileSafari, setMobileSafari] = useState(false);

  useEffect(() => {
    setMobileSafari(isMobileSafari());
  }, []);
  // iPhone Safari only lets a video start inside the tap itself. So on the iPhone the player is
  // prepared (paused, hidden under the poster) once the card is close to the screen, and the tap
  // just tells it to play: one tap instead of two.
  useEffect(() => {
    const node = article.current;
    if (!mobileSafari || !node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [mobileSafari]);

  const prepare = mobileSafari && near;
  const preparedSrc = prepare ? withParams(embedSrc, { autoplay: "0", enablejsapi: "1" }) : null;
  let frameSrc: string | null = null;
  if (playing === "page") frameSrc = withParams(embedSrc, { playsinline: "1" });
  else if (playing === "full") frameSrc = ready ? preparedSrc : embedSrc;
  else frameSrc = preparedSrc;

  function play(mode: "full" | "page") {
    if (mode === "full" && ready && player.current) player.current.playVideo();
    setPlaying(mode);
  }

  return (
    <article
      ref={article}
      data-slot="fight-video-card"
      className={cn(
        "border-line bg-surface rounded-card flex flex-col overflow-hidden border",
        className,
      )}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {frameSrc && (
          <ScaledFrame
            src={frameSrc}
            title={`${counter.name} vs ${defender.name}`}
            prepared={frameSrc === preparedSrc}
            onPlayer={(value) => {
              player.current = value;
              setReady(true);
            }}
          />
        )}
        {!playing && (
          <div className="absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_0%,var(--surface-2),var(--bg))]">
            <button
              type="button"
              onClick={() => play("full")}
              aria-label={`Play ${counter.name} vs ${defender.name}`}
              className="absolute inset-0 cursor-pointer"
            >
              <span className="absolute inset-0 flex items-center justify-between px-5">
                <Portrait champion={counter} />
                <Portrait champion={defender} />
              </span>
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid size-14 place-items-center rounded-full bg-white/90 text-black shadow-lg">
                  <Play aria-hidden className="ml-0.5 size-6 fill-current" />
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => play("page")}
              aria-label="Play here, not full screen"
              className="absolute right-2 bottom-3 grid size-9 cursor-pointer place-items-center rounded-full bg-black/60 text-white"
            >
              <MonitorPlay aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5 p-3">
        <h3 className="flex flex-col text-[15px] leading-5 font-semibold">
          <Side champion={counter} />
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="text-fg-muted shrink-0 text-[12px] font-normal">vs</span>
            <Side champion={defender} />
          </span>
        </h3>
        {note && <p className="text-fg-muted text-[13px] whitespace-pre-line">{note}</p>}
        <div className="flex items-end justify-between gap-2">
          {meta && <div className="flex min-w-0 flex-col items-start gap-1.5">{meta}</div>}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {actions}
            <Button asChild variant="secondary" size="icon" title="Open on YouTube">
              <a
                href={watchHref}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Open on YouTube"
              >
                <ExternalLink aria-hidden className="size-4" />
              </a>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
