"use client";

import {
  ArrowLeft,
  MapPin,
  Clock,
  User,
  Users,
  ExternalLink,
} from "lucide-react";
import type { ListItem } from "./MeetupList";
import BookmarkButton from "./BookmarkButton";

type Props = {
  meetup: ListItem;
  bookmarked: boolean;
  backLabel: string;
  onToggleBookmark: (id: string) => void;
  onBack: () => void;
};

function placeLine(m: ListItem): string {
  return [m.state, m.country].filter(Boolean).join(", ");
}

function Field({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <p className="flex items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-gray-400">{icon}</span>
      <span>{children}</span>
    </p>
  );
}

export default function MeetupDetail({
  meetup: m,
  bookmarked,
  backLabel,
  onToggleBookmark,
  onBack,
}: Props) {
  return (
    <div className="flex h-full flex-col">
      <button
        onClick={onBack}
        className="flex w-full items-center gap-1.5 border-b border-black/5 px-4 py-2.5 text-left text-sm font-medium text-gray-500 transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} className="shrink-0" />
        <span className="truncate">{backLabel}</span>
      </button>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-accent">
              {m.region}
            </p>
            <h2 className="font-serif text-2xl font-bold capitalize leading-tight text-ink">
              {m.city.toLowerCase()}
            </h2>
            <p className="text-sm text-gray-500">{placeLine(m)}</p>
          </div>
          <BookmarkButton
            active={bookmarked}
            onToggle={() => onToggleBookmark(m.id)}
          />
        </div>

        {m.distanceKm !== undefined && (
          <p className="mt-2 inline-block rounded-full bg-paper px-2.5 py-1 text-xs font-medium text-gray-600">
            {m.distanceKm < 1
              ? "Less than 1 km away"
              : `${Math.round(m.distanceKm).toLocaleString()} km away`}
          </p>
        )}

        <div className="mt-4 space-y-3 text-sm text-gray-700">
          {m.time && <Field icon={<Clock size={16} />}>{m.time}</Field>}
          {m.location && <Field icon={<MapPin size={16} />}>{m.location}</Field>}
          {m.contact && (
            <Field icon={<User size={16} />}>
              {m.contact}
              {m.contactInfo ? ` · ${m.contactInfo}` : ""}
            </Field>
          )}
          {m.groupLink && (
            <Field icon={<Users size={16} />}>
              <span className="break-all">{m.groupLink}</span>
            </Field>
          )}
          {m.notes && (
            <p className="rounded-lg bg-paper p-3 text-xs italic text-gray-500">
              {m.notes}
            </p>
          )}
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-black/10 px-3 py-2 text-sm font-medium text-accent transition-colors hover:bg-paper"
        >
          Open in Maps <ExternalLink size={14} />
        </a>
      </div>
    </div>
  );
}
