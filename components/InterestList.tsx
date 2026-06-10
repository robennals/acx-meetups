"use client";

import { Heart } from "lucide-react";
import type { InterestPin } from "@/lib/types";

export type PersonItem = InterestPin & { distanceKm?: number };

export default function InterestList({
  items,
  onSelect,
}: {
  items: PersonItem[];
  onSelect: (id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-gray-400">
        No interested people here yet. Be the first — tap &ldquo;I&apos;m
        interested.&rdquo;
      </div>
    );
  }

  return (
    <ul className="divide-y divide-black/5">
      {items.map((p) => (
        <li
          key={p.id}
          onClick={() => onSelect(p.id)}
          className="cursor-pointer px-4 py-3 transition-colors hover:bg-paper"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-serif text-base font-semibold text-ink">
                {p.displayName}
              </h3>
              <p className="truncate text-xs text-gray-500">
                {[p.city, p.country].filter(Boolean).join(", ") || "Interested"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {p.distanceKm !== undefined && (
                <span className="whitespace-nowrap text-xs font-medium text-gray-500">
                  {p.distanceKm < 1
                    ? "<1 km"
                    : `${Math.round(p.distanceKm).toLocaleString()} km`}
                </span>
              )}
              <Heart size={16} className="text-[#3b6fb8]" fill="currentColor" />
            </div>
          </div>
          {p.note && (
            <p className="mt-0.5 truncate text-xs text-gray-500">{p.note}</p>
          )}
          {p.contactVisible && p.contactInfo && (
            <p className="mt-0.5 truncate text-xs text-accent">{p.contactInfo}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
