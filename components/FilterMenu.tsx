"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type FilterOption<T extends string> = { value: T; label: string };

/** A compact pill dropdown for single-choice filters (time, type, …). */
export default function FilterMenu<T extends string>({
  value,
  options,
  onChange,
  icon,
  ariaLabel,
  className,
  labelHidden = false,
  align = "left",
}: {
  value: T;
  options: FilterOption<T>[];
  onChange: (v: T) => void;
  icon?: React.ReactNode;
  ariaLabel: string;
  className?: string;
  /** Show only the icon + chevron (compact pill, e.g. on mobile). */
  labelHidden?: boolean;
  /** Which edge the dropdown panel aligns to. */
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div className={cn("relative", className)} ref={ref}>
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-1.5 rounded-full border border-black/10 bg-white px-3 py-2 text-sm font-medium shadow-sm transition hover:border-black/20"
      >
        <span className="flex items-center gap-1.5 truncate">
          {icon}
          {!labelHidden && <span className="truncate">{current.label}</span>}
        </span>
        <ChevronDown size={15} className="shrink-0 text-gray-400" />
      </button>
      {open && (
        <div
          className={cn(
            "absolute z-30 mt-2 w-48 overflow-hidden rounded-xl border border-black/10 bg-white shadow-xl",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-paper",
                o.value === value && "font-semibold text-accent",
              )}
            >
              {o.label}
              {o.value === value && <Check size={15} className="shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
