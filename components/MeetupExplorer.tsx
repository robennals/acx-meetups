"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  Heart,
  MapPin,
  X,
  Search,
  Clock,
  Users,
} from "lucide-react";
import type {
  Meetup,
  RegionTree,
  InterestPin,
  TimeFilter,
  TypeFilter,
} from "@/lib/types";
import { EMPTY_FILTER, type MeetupFilter } from "@/lib/types";
import { sortByDistance } from "@/lib/distance";
import { matchesTimeFilter } from "@/lib/event-date";
import type { GeocodeResult } from "@/lib/geocode";
import type { MapHandle } from "./MeetupMap";
import RegionFilter from "./RegionFilter";
import LocationSearch from "./LocationSearch";
import FilterMenu, { type FilterOption } from "./FilterMenu";
import MeetupList, { type ListItem } from "./MeetupList";
import MeetupDetail from "./MeetupDetail";
import InterestList, { type PersonItem } from "./InterestList";
import InterestDialog from "./InterestDialog";
import AuthMenu from "./AuthMenu";
import { useBookmarks } from "@/hooks/useBookmarks";

const MeetupMap = dynamic(() => import("./MeetupMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-accentSoft/30" />,
});

const TIME_OPTIONS: FilterOption<TimeFilter>[] = [
  { value: "all", label: "All times" },
  { value: "previous", label: "Previous" },
  { value: "future", label: "Future" },
  { value: "nextMonth", label: "Next month" },
];

const TYPE_OPTIONS: FilterOption<TypeFilter>[] = [
  { value: "meetups", label: "Meetups" },
  { value: "people", label: "Interested people" },
  { value: "both", label: "Meetups & people" },
];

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
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("meetups");
  const [origin, setOrigin] = useState<GeocodeResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [interestPins, setInterestPins] = useState<InterestPin[]>([]);
  const [interestOpen, setInterestOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const mapRef = useRef<MapHandle>(null);
  const { ids: bookmarkIds, toggle: toggleBookmark } = useBookmarks(signedIn);

  // "Now" is captured once per mount so time filtering is stable across renders.
  const now = useMemo(() => new Date(), []);

  const showMeetups = typeFilter === "meetups" || typeFilter === "both";
  const showPeople = typeFilter === "people" || typeFilter === "both";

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
      if (!matchesTimeFilter(m.date, timeFilter, now)) return false;
      return true;
    });
  }, [meetups, filter, timeFilter, now]);

  const meetupItems: ListItem[] = useMemo(() => {
    if (origin) return sortByDistance(origin, filtered);
    return [...filtered].sort((a, b) =>
      (a.country + a.city).localeCompare(b.country + b.city),
    );
  }, [filtered, origin]);

  const peopleItems: PersonItem[] = useMemo(() => {
    if (!showPeople) return [];
    return origin ? sortByDistance(origin, interestPins) : interestPins;
  }, [interestPins, origin, showPeople]);

  const selectedMeetup: ListItem | null = useMemo(() => {
    if (!selectedId) return null;
    return meetupItems.find((m) => m.id === selectedId) ?? null;
  }, [selectedId, meetupItems]);

  // Fit map to the filtered set when the filter changes (unless searching).
  useEffect(() => {
    if (!origin && showMeetups) mapRef.current?.fitTo(filtered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, timeFilter]);

  function applyOrigin(r: GeocodeResult | null, zoom = 10) {
    setOrigin(r);
    if (r) mapRef.current?.flyTo(r.lng, r.lat, zoom);
  }

  function locateMe() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocateError("Geolocation isn’t available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocateError(null);
        applyOrigin(
          {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "Your location",
          },
          13,
        );
      },
      () =>
        setLocateError(
          "Couldn’t get your location. Check your browser’s location permission and try again.",
        ),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  function selectMeetup(id: string) {
    setSelectedId(id);
    const m = meetups.find((x) => x.id === id);
    if (m) mapRef.current?.flyTo(m.lng, m.lat, 11);
    setSheetOpen(true);
  }

  function selectInterest(id: string) {
    const p = interestPins.find((x) => x.id === id);
    if (p) mapRef.current?.flyTo(p.lng, p.lat, 11);
    setSheetOpen(true);
  }

  function backToList() {
    setSelectedId(null);
  }

  const defaultLoc = origin
    ? { lat: origin.lat, lng: origin.lng, label: origin.label }
    : mapRef.current?.getCenter() ?? { lat: 20, lng: 0 };

  const backLabel = origin
    ? origin.label
    : filter.state || filter.country || filter.region || "All meetups";

  // Summary text for the results header / mobile sheet handle.
  const summaryParts: string[] = [];
  if (showMeetups)
    summaryParts.push(
      `${meetupItems.length} meetup${meetupItems.length === 1 ? "" : "s"}`,
    );
  if (showPeople) summaryParts.push(`${peopleItems.length} interested`);
  let summary = summaryParts.join(" · ");
  if (origin && showMeetups) summary += " · nearest first";

  function results() {
    if (selectedMeetup) {
      return (
        <MeetupDetail
          meetup={selectedMeetup}
          bookmarked={bookmarkIds.has(selectedMeetup.id)}
          backLabel={backLabel}
          onToggleBookmark={toggleBookmark}
          onBack={backToList}
        />
      );
    }
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="border-b border-black/5 px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-400">
          {summary}
        </div>
        {showMeetups && (
          <MeetupList
            items={meetupItems}
            selectedId={selectedId}
            bookmarkedIds={bookmarkIds}
            onSelect={selectMeetup}
            onHover={() => {}}
            onToggleBookmark={toggleBookmark}
          />
        )}
        {showMeetups && showPeople && (
          <div className="border-y border-black/5 bg-paper px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-400">
            Interested people
          </div>
        )}
        {showPeople && (
          <InterestList items={peopleItems} onSelect={selectInterest} />
        )}
      </div>
    );
  }

  const timeTypeFilters = (
    <div className="flex gap-2">
      <FilterMenu
        value={timeFilter}
        options={TIME_OPTIONS}
        onChange={setTimeFilter}
        ariaLabel="Filter by time"
        icon={<Clock size={15} className="shrink-0 text-accent" />}
        className="min-w-0 flex-1"
      />
      <FilterMenu
        value={typeFilter}
        options={TYPE_OPTIONS}
        onChange={setTypeFilter}
        ariaLabel="Filter by type"
        icon={<Users size={15} className="shrink-0 text-accent" />}
        className="min-w-0 flex-1"
      />
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <header className="z-20 border-b border-black/10 bg-white">
        {/* Row 1: brand · (desktop search) · actions */}
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="shrink-0">
            <h1 className="font-serif text-lg font-bold tracking-tight text-ink">
              ACX Meetups
            </h1>
            <p className="hidden text-xs text-gray-500 sm:block">
              Meetups Everywhere · Spring 2026
            </p>
          </div>
          <div className="hidden flex-1 md:block">
            <LocationSearch origin={origin} onResult={(r) => applyOrigin(r)} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
            {dbEnabled && (
              <button
                onClick={() => setInterestOpen(true)}
                className="flex items-center gap-1.5 rounded-full bg-[#3b6fb8] px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#345f9e] sm:px-4"
              >
                <Heart size={15} />{" "}
                <span className="hidden sm:inline">I&apos;m interested</span>
              </button>
            )}
            {dbEnabled && <AuthMenu />}
          </div>
        </div>

        {/* Row 2 (mobile only): filters + expanding search */}
        <div className="flex items-center gap-2 px-4 pb-2.5 md:hidden">
          {mobileSearchOpen ? (
            <>
              <div className="flex-1">
                <LocationSearch
                  origin={origin}
                  onResult={(r) => {
                    applyOrigin(r);
                    if (r) setMobileSearchOpen(false);
                  }}
                />
              </div>
              <button
                onClick={() => setMobileSearchOpen(false)}
                aria-label="Close search"
                className="shrink-0 rounded-full border border-black/10 bg-white p-2.5 text-gray-500 shadow-sm"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <>
              <div className="min-w-0 flex-1">
                <RegionFilter
                  regionTree={regionTree}
                  value={filter}
                  onChange={setFilter}
                />
              </div>
              <FilterMenu
                value={timeFilter}
                options={TIME_OPTIONS}
                onChange={setTimeFilter}
                ariaLabel="Filter by time"
                icon={<Clock size={16} className="shrink-0 text-accent" />}
                labelHidden
                align="right"
                className="shrink-0"
              />
              <FilterMenu
                value={typeFilter}
                options={TYPE_OPTIONS}
                onChange={setTypeFilter}
                ariaLabel="Filter by type"
                icon={<Users size={16} className="shrink-0 text-accent" />}
                labelHidden
                align="right"
                className="shrink-0"
              />
              <button
                onClick={() => setMobileSearchOpen(true)}
                aria-label="Search a location"
                className="shrink-0 rounded-full border border-black/10 bg-white p-2.5 text-gray-600 shadow-sm"
              >
                <Search size={16} />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Body */}
      <div className="relative min-h-0 flex-1 md:grid md:grid-cols-[380px_1fr]">
        {/* Desktop list column */}
        <aside className="hidden min-h-0 flex-col border-r border-black/10 bg-white md:flex">
          {selectedMeetup ? (
            results()
          ) : (
            <>
              <div className="space-y-2 border-b border-black/5 p-3">
                {origin ? (
                  <AddressTitle
                    label={origin.label}
                    onClear={() => setOrigin(null)}
                  />
                ) : (
                  <RegionFilter
                    regionTree={regionTree}
                    value={filter}
                    onChange={setFilter}
                  />
                )}
                {timeTypeFilters}
              </div>
              {results()}
            </>
          )}
        </aside>

        {/* Map */}
        <div className="relative h-full min-h-[420px]">
          <MeetupMap
            ref={mapRef}
            meetups={showMeetups ? filtered : []}
            interestPins={showPeople ? interestPins : []}
            selectedId={selectedId}
            bookmarkedIds={bookmarkIds}
            searchOrigin={origin}
            onSelectMeetup={selectMeetup}
            onSelectInterest={selectInterest}
            onLocate={locateMe}
          />
          {locateError && (
            <div className="absolute left-1/2 top-3 z-20 flex max-w-[90%] -translate-x-1/2 items-center gap-2 rounded-lg bg-ink/90 px-3 py-2 text-xs text-white shadow-lg">
              {locateError}
              <button
                onClick={() => setLocateError(null)}
                aria-label="Dismiss"
                className="text-white/70 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          )}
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
            <span className="truncate text-sm font-medium capitalize">
              {selectedMeetup ? selectedMeetup.city.toLowerCase() : summary}
            </span>
            {sheetOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>
          {sheetOpen && results()}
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

/** The searched address shown as the list's title, with an × to clear it. */
function AddressTitle({
  label,
  onClear,
}: {
  label: string;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-sm shadow-sm">
      <span className="flex min-w-0 items-center gap-2">
        <MapPin size={16} className="shrink-0 text-accent" />
        <span className="truncate font-medium" title={label}>
          {label}
        </span>
      </span>
      <button
        onClick={onClear}
        aria-label="Clear location"
        className="shrink-0 rounded-full p-0.5 text-gray-400 hover:bg-black/5"
      >
        <X size={15} />
      </button>
    </div>
  );
}
