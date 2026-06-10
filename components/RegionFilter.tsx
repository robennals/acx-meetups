"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, X, Globe } from "lucide-react";
import type { RegionTree, MeetupFilter } from "@/lib/types";
import { EMPTY_FILTER } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  regionTree: RegionTree;
  value: MeetupFilter;
  onChange: (f: MeetupFilter) => void;
};

function labelFor(f: MeetupFilter): string {
  return f.state || f.country || f.region || "All meetups";
}

export default function RegionFilter({ regionTree, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // Which drill level are we showing? region list / country list / state list.
  const activeRegion = value.region
    ? regionTree.find((r) => r.name === value.region)
    : null;
  const activeCountry =
    activeRegion && value.country
      ? activeRegion.countries.find((c) => c.name === value.country)
      : null;

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (name: string) => !q || name.toLowerCase().includes(q);
    if (activeCountry) {
      return activeCountry.states
        .filter((s) => match(s.name))
        .map((s) => ({ name: s.name, count: s.count, kind: "state" as const }));
    }
    if (activeRegion) {
      return activeRegion.countries
        .filter((c) => match(c.name))
        .map((c) => ({
          name: c.name,
          count: c.count,
          kind: "country" as const,
          drillable: c.states.length > 0,
        }));
    }
    return regionTree
      .filter((r) => match(r.name))
      .map((r) => ({ name: r.name, count: r.count, kind: "region" as const, drillable: true }));
  }, [activeRegion, activeCountry, regionTree, query]);

  function pick(item: { name: string; kind: string; drillable?: boolean }) {
    setQuery("");
    if (item.kind === "region") {
      onChange({ region: item.name, country: null, state: null });
    } else if (item.kind === "country") {
      onChange({ ...value, country: item.name, state: null });
      if (!item.drillable) setOpen(false);
    } else {
      onChange({ ...value, state: item.name });
      setOpen(false);
    }
  }

  function back() {
    setQuery("");
    if (value.state) onChange({ ...value, state: null });
    else if (value.country) onChange({ ...value, country: null, state: null });
    else if (value.region) onChange(EMPTY_FILTER);
  }

  const crumbs = [value.region, value.country, value.state].filter(Boolean) as string[];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-black/20"
      >
        <span className="flex items-center gap-2 truncate">
          <Globe size={16} className="shrink-0 text-accent" />
          <span className="truncate">{labelFor(value)}</span>
        </span>
        <span className="flex items-center gap-1">
          {(value.region || value.country || value.state) && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange(EMPTY_FILTER);
              }}
              className="rounded-full p-0.5 text-gray-400 hover:bg-black/5"
              aria-label="Clear filter"
            >
              <X size={14} />
            </span>
          )}
          <ChevronDown size={16} className="text-gray-400" />
        </span>
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-72 overflow-hidden rounded-xl border border-black/10 bg-white shadow-xl">
          {crumbs.length > 0 && (
            <button
              type="button"
              onClick={back}
              className="flex w-full items-center gap-1 border-b border-black/5 bg-paper px-3 py-2 text-left text-xs text-gray-500 hover:text-ink"
            >
              <ChevronRight size={12} className="rotate-180" />
              {crumbs.join(" › ")}
            </button>
          )}
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter…"
            className="w-full border-b border-black/5 px-3 py-2 text-sm outline-none"
          />
          <div className="max-h-72 overflow-y-auto py-1">
            {items.length === 0 && (
              <p className="px-3 py-4 text-center text-sm text-gray-400">No matches</p>
            )}
            {items.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => pick(item)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-paper",
                )}
              >
                <span className="truncate">{item.name}</span>
                <span className="flex items-center gap-1.5 text-xs text-gray-400">
                  {item.count}
                  {"drillable" in item && item.drillable && (
                    <ChevronRight size={13} className="text-gray-300" />
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
