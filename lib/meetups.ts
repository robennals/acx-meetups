import meetupsData from "@/data/meetups.json";
import regionsData from "@/data/regions.json";
import type { Meetup, RegionTree } from "./types";

/**
 * Static, build-time data access. The app imports these JSON files directly so
 * the map renders from the CDN bundle with no database round-trip.
 */

export function getMeetups(): Meetup[] {
  return meetupsData as Meetup[];
}

export function getRegionTree(): RegionTree {
  return regionsData as RegionTree;
}
