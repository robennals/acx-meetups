"use client";

import { MapPin, Clock, User, Users, ExternalLink } from "lucide-react";
import type { Meetup } from "@/lib/types";
import BookmarkButton from "./BookmarkButton";
import { cn } from "@/lib/utils";

export type ListItem = Meetup & { distanceKm?: number };

type Props = {
  items: ListItem[];
  selectedId: string | null;
  bookmarkedIds: Set<string>;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onToggleBookmark: (id: string) => void;
};

function placeLine(m: Meetup): string {
  return [m.state, m.country].filter(Boolean).join(", ");
}

function Detail({ m }: { m: Meetup }) {
  return (
    <div className="mt-2 space-y-1.5 border-t border-black/5 pt-2 text-sm text-gray-700">
      {m.time && (
        <p className="flex items-start gap-2">
          <Clock size={14} className="mt-0.5 shrink-0 text-gray-400" />
          <span>{m.time}</span>
        </p>
      )}
      {m.location && (
        <p className="flex items-start gap-2">
          <MapPin size={14} className="mt-0.5 shrink-0 text-gray-400" />
          <span>{m.location}</span>
        </p>
      )}
      {m.contact && (
        <p className="flex items-start gap-2">
          <User size={14} className="mt-0.5 shrink-0 text-gray-400" />
          <span>
            {m.contact}
            {m.contactInfo ? ` · ${m.contactInfo}` : ""}
          </span>
        </p>
      )}
      {m.groupLink && (
        <p className="flex items-start gap-2">
          <Users size={14} className="mt-0.5 shrink-0 text-gray-400" />
          <span className="break-all">{m.groupLink}</span>
        </p>
      )}
      {m.notes && <p className="text-xs italic text-gray-500">{m.notes}</p>}
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
      >
        Open in Maps <ExternalLink size={12} />
      </a>
    </div>
  );
}

export default function MeetupList({
  items,
  selectedId,
  bookmarkedIds,
  onSelect,
  onHover,
  onToggleBookmark,
}: Props) {
  if (items.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-gray-400">
        No meetups match — try widening your filter or clearing the location.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-black/5">
      {items.map((m) => {
        const selected = m.id === selectedId;
        return (
          <li
            key={m.id}
            onMouseEnter={() => onHover(m.id)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onSelect(m.id)}
            className={cn(
              "cursor-pointer px-4 py-3 transition-colors",
              selected ? "bg-accentSoft/40" : "hover:bg-paper",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate font-serif text-base font-semibold capitalize text-ink">
                  {m.city.toLowerCase()}
                </h3>
                <p className="truncate text-xs text-gray-500">{placeLine(m)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {m.distanceKm !== undefined && (
                  <span className="whitespace-nowrap text-xs font-medium text-gray-500">
                    {m.distanceKm < 1
                      ? "<1 km"
                      : `${Math.round(m.distanceKm).toLocaleString()} km`}
                  </span>
                )}
                <BookmarkButton
                  active={bookmarkedIds.has(m.id)}
                  onToggle={() => onToggleBookmark(m.id)}
                />
              </div>
            </div>
            {!selected && m.time && (
              <p className="mt-0.5 truncate text-xs text-gray-500">{m.time}</p>
            )}
            {selected && <Detail m={m} />}
          </li>
        );
      })}
    </ul>
  );
}
