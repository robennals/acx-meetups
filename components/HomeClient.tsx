"use client";

import { SessionProvider, useSession } from "next-auth/react";
import type { Meetup, RegionTree } from "@/lib/types";
import MeetupExplorer from "./MeetupExplorer";
import AuthMenu from "./AuthMenu";

function Header({ dbEnabled }: { dbEnabled: boolean }) {
  return (
    <header className="flex items-center justify-between border-b border-black/10 bg-white px-4 py-2.5">
      <div className="min-w-0">
        <h1 className="font-serif text-lg font-bold tracking-tight text-ink">
          ACX Meetups
        </h1>
        <p className="hidden text-xs text-gray-500 sm:block">
          Meetups Everywhere · Spring 2026
        </p>
      </div>
      {dbEnabled && <AuthMenu />}
    </header>
  );
}

function Body({
  meetups,
  regionTree,
  dbEnabled,
}: {
  meetups: Meetup[];
  regionTree: RegionTree;
  dbEnabled: boolean;
}) {
  const { status } = useSession();
  return (
    <MeetupExplorer
      meetups={meetups}
      regionTree={regionTree}
      signedIn={status === "authenticated"}
      dbEnabled={dbEnabled}
    />
  );
}

export default function HomeClient({
  meetups,
  regionTree,
  dbEnabled,
}: {
  meetups: Meetup[];
  regionTree: RegionTree;
  dbEnabled: boolean;
}) {
  return (
    <SessionProvider>
      <div className="flex h-[100dvh] flex-col">
        <Header dbEnabled={dbEnabled} />
        <div className="min-h-0 flex-1">
          <Body meetups={meetups} regionTree={regionTree} dbEnabled={dbEnabled} />
        </div>
      </div>
    </SessionProvider>
  );
}
