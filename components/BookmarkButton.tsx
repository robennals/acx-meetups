"use client";

import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BookmarkButton({
  active,
  onToggle,
  className,
}: {
  active: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={active ? "Remove bookmark" : "Bookmark this meetup"}
      aria-pressed={active}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={cn(
        "rounded-full p-1.5 transition-colors hover:bg-black/5",
        active ? "text-[#1a7f5a]" : "text-gray-400",
        className,
      )}
    >
      <Bookmark size={18} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
