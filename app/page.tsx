import { getMeetups, getRegionTree } from "@/lib/meetups";
import { isDbConfigured } from "@/lib/env";
import HomeClient from "@/components/HomeClient";

export default function Home() {
  // Static data, embedded at build time — the map renders with no DB round-trip.
  const meetups = getMeetups();
  const regionTree = getRegionTree();

  return (
    <HomeClient meetups={meetups} regionTree={regionTree} dbEnabled={isDbConfigured} />
  );
}
