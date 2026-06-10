"use client";

import { useState } from "react";
import { X, MapPin, Loader2 } from "lucide-react";
import type { InterestPin } from "@/lib/types";
import { geocode } from "@/lib/geocode";

type Props = {
  open: boolean;
  signedIn: boolean;
  defaultLocation: { lat: number; lng: number; label?: string };
  onClose: () => void;
  onCreated: (pin: InterestPin) => void;
};

export default function InterestDialog({
  open,
  signedIn,
  defaultLocation,
  onClose,
  onCreated,
}: Props) {
  const [displayName, setDisplayName] = useState("");
  const [note, setNote] = useState("");
  const [share, setShare] = useState(false);
  const [contactInfo, setContactInfo] = useState("");
  const [loc, setLoc] = useState(defaultLocation);
  const [addr, setAddr] = useState(defaultLocation.label ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function locate() {
    if (!addr.trim()) return;
    setBusy(true);
    const r = await geocode(addr);
    setBusy(false);
    if (r) setLoc({ lat: r.lat, lng: r.lng, label: r.label });
    else setError("Couldn't find that address.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/interest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lat: loc.lat,
          lng: loc.lng,
          displayName: displayName.trim(),
          note: note.trim() || null,
          contactVisible: share,
          contactInfo: share ? contactInfo.trim() || null : null,
          label: loc.label ?? null,
        }),
      });
      if (!res.ok) throw new Error("save failed");
      const pin = (await res.json()) as InterestPin;
      onCreated(pin);
      onClose();
    } catch {
      setError("Something went wrong saving your pin. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold">
            I&apos;d come to a meetup here
          </h2>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-ink">
            <X size={20} />
          </button>
        </div>

        {!signedIn ? (
          <p className="py-6 text-center text-sm text-gray-500">
            Please sign in first so we can save your pin and let you edit it later.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-sm">
            <p className="text-gray-500">
              Drop a pin so an organizer can see there&apos;s interest in your area —
              even if there&apos;s no meetup yet.
            </p>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Location</label>
              <div className="flex gap-2">
                <input
                  value={addr}
                  onChange={(e) => setAddr(e.target.value)}
                  placeholder="City, address, or postcode"
                  className="min-w-0 flex-1 rounded-lg border border-black/10 px-3 py-2 outline-none focus:border-black/30"
                />
                <button
                  type="button"
                  onClick={locate}
                  className="flex items-center gap-1 rounded-lg border border-black/10 px-3 hover:bg-paper"
                >
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-gray-400">
                {loc.lat.toFixed(3)}, {loc.lng.toFixed(3)}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">
                Display name
              </label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How you'll appear on the map"
                className="w-full rounded-lg border border-black/10 px-3 py-2 outline-none focus:border-black/30"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">
                Note (optional)
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Would love a regular meetup in town!"
                className="w-full rounded-lg border border-black/10 px-3 py-2 outline-none focus:border-black/30"
              />
            </div>

            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={share}
                onChange={(e) => setShare(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Share my contact so people can reach me
                <span className="block text-[11px] text-gray-400">
                  Leave unchecked to just show that someone&apos;s interested here.
                </span>
              </span>
            </label>

            {share && (
              <input
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="Email, Telegram, etc."
                className="w-full rounded-lg border border-black/10 px-3 py-2 outline-none focus:border-black/30"
              />
            )}

            {error && <p className="text-xs text-accent">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-ink py-2.5 font-medium text-white hover:bg-black disabled:opacity-50"
            >
              {busy ? "Saving…" : "Add my pin"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
