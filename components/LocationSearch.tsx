"use client";

import { useState } from "react";
import { Search, Loader2, X } from "lucide-react";
import { geocode, type GeocodeResult } from "@/lib/geocode";

type Props = {
  origin: GeocodeResult | null;
  onResult: (r: GeocodeResult | null) => void;
};

export default function LocationSearch({ origin, onResult }: Props) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    setBusy(true);
    setError(null);
    const r = await geocode(q);
    setBusy(false);
    if (!r) {
      setError("Couldn't find that place. Try a city, address, or postcode.");
      return;
    }
    onResult(r);
  }

  function clear() {
    setValue("");
    setError(null);
    onResult(null);
  }

  return (
    <div className="w-full">
      <form
        onSubmit={submit}
        className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 shadow-sm focus-within:border-black/25"
      >
        <Search size={16} className="shrink-0 text-gray-400" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Address, city, or postcode — find meetups near you"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        {busy && <Loader2 size={16} className="animate-spin text-gray-400" />}
        {origin && !busy && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear location"
            className="rounded-full p-0.5 text-gray-400 hover:bg-black/5"
          >
            <X size={15} />
          </button>
        )}
      </form>
      {error && <p className="mt-1 px-4 text-xs text-accent">{error}</p>}
      {origin && !error && (
        <p className="mt-1 truncate px-4 text-xs text-gray-500">
          Nearest to <span className="font-medium text-ink">{origin.label}</span>
        </p>
      )}
    </div>
  );
}
