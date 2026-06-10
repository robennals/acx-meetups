"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronUp, ChevronDown, Heart } from "lucide-react";
import type { Meetup, RegionTree, InterestPin } from "@/lib/types";
import { EMPTY_FILTER, type MeetupFilter } from "@/lib/types";
import { sortByDistance } from "@/lib/distance";
import type { GeocodeResult } from "@/lib/geocode";
import type { MapHandle } from "./MeetupMap";
import RegionFilter from "./RegionFilter";
import LocationSearch from "./LocationSearch";
import MeetupList, { type ListItem } from "./MeetupList";
import InterestDialog from "./InterestDialog";
import { useBookmarks } from "@/hooks/useBookmarks";

const MeetupMap = dynamic(() => import("./MeetupMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-accentSoft/30" />,
});

type Props = {
  meetups: Meetup[];
  regionTree: RegionTree;
  signedIn: boolean;
  dbEnabled: boolean;
};

export default function MeetupExplorer({
  meetups,
  regionTree,
  signedIn,
  dbEnabled,
}: Props) {
  const [filter, setFilter] = useState<MeetupFilter>(EMPTY_FILTER);
  const [origin, setOrigin] = useState<GeocodeResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [interestPins, setInterestPins] = useState<InterestPin[]>([]);
  const [interestOpen, setInterestOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const mapRef = useRef<MapHandle>(null);
  const { ids: bookmarkIds, toggle: toggleBookmark } = useBookmarks(signedIn);

  // Load public interest pins after first paint (cached endpoint, no DB on hit).
  useEffect(() => {
    fetch("/api/interest")
      .then((r) => (r.ok ? r.json() : []))
      .then((pins: InterestPin[]) => setInterestPins(pins))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return meetups.filter((m) => {
      if (filter.region && m.region !== filter.region) return false;
      if (filter.country && m.country !== filter.country) return false;
      if (filter.state && m.state !== filter.state) return false;
      return true;
    });
  }, [meetups, filter]);

  const listItems: ListItem[] = useMemo(() => {
    if (origin) return sortByDistance(origin, filtered);
    return [...filtered].sort((a, b) =>
      (a.country + a.city).localeCompare(b.country + b.city),
    );
  }, [filtered, origin]);

  // Fit map to the filtered set when the filter changes.
  useEffect(() => {
    if (!origin) mapRef.current?.fitTo(filtered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  // Fly to a searched location.
  useEffect(() => {
    if (origin) mapRef.current?.flyTo(origin.lng, origin.lat, 8);
  }, [origin]);

  function selectMeetup(id: string) {
    setSelectedId(id);
    const m = meetups.find((x) => x.id === id);
    if (m) mapRef.current?.flyTo(m.lng, m.lat, 11);
    setSheetOpen(true);
  }

  function selectInterest(id: string) {
    const p = interestPins.find((x) => x.id === id);
    if (p) mapRef.current?.flyTo(p.lng, p.lat, 9);
  }

  function openInterest() {
    setInterestOpen(true);
  }

  const defaultLoc = origin
    ? { lat: origin.lat, lng: origin.lng, label: origin.label }
    : mapRef.current?.getCenter() ?? { lat: 20, lng: 0 };

  return (
    <div className="flex h-full flex-col">
      {/* Control bar */}
      <div className="z-20 flex flex-col gap-2 border-b border-black/10 bg-paper/80 p-3 backdrop-blur md:flex-row md:items-center">
        <div className="flex-1">
          <LocationSearch origin={origin} onResult={setOrigin} />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 md:w-60">
            <RegionFilter regionTree={regionTree} value={filter} onChange={setFilter} />
          </div>
          {dbEnabled && (
            <button
              onClick={openInterest}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#3b6fb8] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#345f9e]"
            >
              <Heart size={15} /> <span className="hidden sm:inline">I&apos;m interested</span>
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="relative min-h-0 flex-1 md:grid md:grid-cols-[380px_1fr]">
        {/* Desktop list */}
        <aside className="hidden min-h-0 flex-col border-r border-black/10 bg-white md:flex">
          <div className="border-b border-black/5 px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-400">
            {listItems.length} meetup{listItems.length === 1 ? "" : "s"}
            {origin ? " · nearest first" : ""}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <MeetupList
              items={listItems}
              selectedId={selectedId}
              bookmarkedIds={bookmarkIds}
              onSelect={selectMeetup}
              onHover={() => {}}
              onToggleBookmark={toggleBookmark}
            />
          </div>
        </aside>

        {/* Map */}
        <div className="relative h-full min-h-[420px]">
          <MeetupMap
            ref={mapRef}
            meetups={filtered}
            interestPins={interestPins}
            selectedId={selectedId}
            bookmarkedIds={bookmarkIds}
            searchOrigin={origin}
            onSelectMeetup={selectMeetup}
            onSelectInterest={selectInterest}
          />
        </div>

        {/* Mobile bottom sheet */}
        <div
          className={`absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-2xl bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.12)] transition-[height] duration-300 md:hidden ${
            sheetOpen ? "h-[70%]" : "h-14"
          }`}
        >
          <button
            onClick={() => setSheetOpen((o) => !o)}
            className="flex items-center justify-between px-4 py-3"
          >
            <span className="text-sm font-medium">
              {listItems.length} meetup{listItems.length === 1 ? "" : "s"}
              {origin ? " · nearest first" : ""}
            </span>
            {sheetOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>
          {sheetOpen && (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <MeetupList
                items={listItems}
                selectedId={selectedId}
                bookmarkedIds={bookmarkIds}
                onSelect={selectMeetup}
                onHover={() => {}}
                onToggleBookmark={toggleBookmark}
              />
            </div>
          )}
        </div>
      </div>

      {dbEnabled && (
        <InterestDialog
          open={interestOpen}
          signedIn={signedIn}
          defaultLocation={defaultLoc}
          onClose={() => setInterestOpen(false)}
          onCreated={(pin) => setInterestPins((p) => [...p, pin])}
        />
      )}

      {/* subtle legend */}
      <div className="pointer-events-none absolute bottom-2 left-2 z-10 hidden gap-3 rounded-lg bg-white/85 px-3 py-1.5 text-xs shadow md:flex">
        <span className="flex items-center gap-1">
          <Dot className="bg-accent" /> meetup
        </span>
        <span className="flex items-center gap-1">
          <Dot className="bg-[#1a7f5a]" /> bookmarked
        </span>
        <span className="flex items-center gap-1">
          <Dot className="bg-[#3b6fb8]" /> interested
        </span>
      </div>
    </div>
  );
}

function Dot({ className }: { className: string }) {
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${className}`} />;
}
