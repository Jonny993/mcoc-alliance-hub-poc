"use client";

import { Button } from "@mcoc/ui/button";
import { ChampionCard, championClassLabels, type ChampionClass } from "@mcoc/ui/champion-card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { NativeSelect, SearchField } from "@mcoc/ui/input";
import { SlidersHorizontal } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useMemo, useState } from "react";

import { sectionHref } from "@/features/alliance/slug";
import { Field } from "@/features/defense/season-forms";

import { groupByDefender, searchVideos } from "./rules";
import type { VideoView } from "./types";

const classes = Object.keys(championClassLabels) as ChampionClass[];

/** The defenders that have videos, with a search ("strange hulkling node 3") and a Filters button. */
export function VideosList({ videos, slug }: { videos: VideoView[]; slug: string | undefined }) {
  const [query, setQuery] = useState("");
  const [season, setSeason] = useState("");
  const [tier, setTier] = useState("");
  const [node, setNode] = useState("");
  const [championClass, setChampionClass] = useState("");
  const [filtering, setFiltering] = useState(false);

  const seasons = useMemo(
    () => [...new Set(videos.map((video) => video.seasonNumber))].sort((a, b) => b - a),
    [videos],
  );
  const nodes = useMemo(
    () => [...new Set(videos.map((video) => video.node))].sort((a, b) => a - b),
    [videos],
  );
  const active = [season, tier, node, championClass].filter(Boolean).length;
  const groups = useMemo(
    () =>
      groupByDefender(
        searchVideos(videos, query).filter(
          (video) =>
            (season === "" || video.seasonNumber === Number(season)) &&
            (tier === "" || video.tier === Number(tier)) &&
            (node === "" || video.node === Number(node)) &&
            (championClass === "" || video.defender.championClass === championClass),
        ),
      ),
    [videos, query, season, tier, node, championClass],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <SearchField
          className="flex-1"
          placeholder="Search videos"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button
          variant="secondary"
          aria-label="Filters"
          onClick={() => setFiltering(true)}
          className="relative h-11 w-11 px-0 md:w-auto md:gap-1.5 md:px-3.5"
        >
          <SlidersHorizontal aria-hidden />
          <span className="max-md:hidden">Filters</span>
          {active > 0 && (
            <span className="bg-accent text-on-accent absolute -top-1 -right-1 grid size-5 place-items-center rounded-full text-[11px] font-bold md:static md:size-auto md:px-1.5">
              {active}
            </span>
          )}
        </Button>
      </div>

      {groups.length === 0 ? (
        <p className="rounded-card border-line bg-surface text-body text-fg-muted border p-4">
          {videos.length === 0
            ? "No fight videos yet. Add the first one with the + button."
            : "No video matches."}
        </p>
      ) : (
        <ul className="grid list-none grid-cols-3 gap-2.5 p-0 md:grid-cols-5 xl:grid-cols-7">
          {groups.map(({ defender, videos: list }) => (
            <li key={defender.id} className="min-w-0">
              <Link
                data-back
                href={sectionHref(slug, `/videos/${defender.id}`) as Route}
                className="rounded-card focus-visible:outline-accent-ink block focus-visible:outline-2"
              >
                <ChampionCard
                  wide
                  name={defender.name}
                  championClass={defender.championClass}
                  imageUrl={defender.portraitUrl}
                  fallbackImageUrl={defender.imageUrl}
                  value={`${list.length} ${list.length === 1 ? "video" : "videos"}`}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={filtering} onOpenChange={setFiltering}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Filters</DialogTitle>
            <DialogDescription>Show only some of the videos.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <Field label="Season">
              <NativeSelect value={season} onChange={(event) => setSeason(event.target.value)}>
                <option value="">All seasons</option>
                {seasons.map((number) => (
                  <option key={number} value={number}>
                    Season {number}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Tier">
              <NativeSelect value={tier} onChange={(event) => setTier(event.target.value)}>
                <option value="">Any tier</option>
                {[1, 2, 3].map((value) => (
                  <option key={value} value={value}>
                    Tier {value}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Node">
              <NativeSelect value={node} onChange={(event) => setNode(event.target.value)}>
                <option value="">Any node</option>
                {nodes.map((value) => (
                  <option key={value} value={value}>
                    Node {value}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Defender class">
              <NativeSelect
                value={championClass}
                onChange={(event) => setChampionClass(event.target.value)}
              >
                <option value="">All classes</option>
                {classes.map((value) => (
                  <option key={value} value={value}>
                    {championClassLabels[value]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setSeason("");
                setTier("");
                setNode("");
                setChampionClass("");
              }}
            >
              Clear
            </Button>
            <Button variant="primary" onClick={() => setFiltering(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
