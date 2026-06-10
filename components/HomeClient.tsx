"use client";

import { SessionProvider, useSession } from "next-auth/react";
import type { Meetup, RegionTree } from "@/lib/types";
import MeetupExplorer from "./MeetupExplorer";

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
        <Body meetups={meetups} regionTree={regionTree} dbEnabled={dbEnabled} />
      </div>
    </SessionProvider>
  );
}
