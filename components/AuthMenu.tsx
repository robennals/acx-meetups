"use client";

import { useState, useRef, useEffect } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { LogIn, LogOut, Mail, User } from "lucide-react";

export default function AuthMenu() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  if (status === "authenticated") {
    return (
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1.5 text-sm shadow-sm hover:border-black/20"
        >
          <User size={15} className="text-accent" />
          <span className="max-w-[10rem] truncate">
            {session.user?.name || session.user?.email}
          </span>
        </button>
        {open && (
          <div className="absolute right-0 z-40 mt-2 w-44 overflow-hidden rounded-xl border border-black/10 bg-white shadow-xl">
            <button
              onClick={() => signOut()}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-paper"
            >
              <LogOut size={15} className="text-gray-400" /> Sign out
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-black"
      >
        <LogIn size={15} /> Sign in
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-xl border border-black/10 bg-white p-3 shadow-xl">
          <button
            onClick={() => signIn("google")}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-black/10 px-3 py-2 text-sm font-medium hover:bg-paper"
          >
            <GoogleIcon /> Continue with Google
          </button>
          <div className="mb-2 flex items-center gap-2 text-xs text-gray-400">
            <span className="h-px flex-1 bg-black/10" /> or email <span className="h-px flex-1 bg-black/10" />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) signIn("postmark", { email });
            }}
            className="flex gap-2"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-w-0 flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm outline-none focus:border-black/30"
            />
            <button
              type="submit"
              aria-label="Send magic link"
              className="flex items-center rounded-lg bg-ink px-3 text-white hover:bg-black"
            >
              <Mail size={15} />
            </button>
          </form>
          <p className="mt-2 text-center text-[11px] text-gray-400">
            We&apos;ll email you a sign-in link.
          </p>
        </div>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35 24 35c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.3 5.1 29.4 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 16 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.3 5.1 29.4 3 24 3 16 3 9.1 7.6 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 45c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.9 26.7 37 24 37c-5.3 0-9.7-3.5-11.3-8.3l-6.6 5.1C9 40.4 15.9 45 24 45z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.3 5.3C41.4 36 45 30.6 45 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}
