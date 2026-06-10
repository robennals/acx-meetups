export type Meetup = {
  id: string;
  region: string;
  country: string;
  state: string | null;
  city: string;
  contact: string | null;
  contactInfo: string | null;
  time: string | null;
  /** ISO yyyy-mm-dd parsed from `time` (assumes the season year), or null. */
  date: string | null;
  location: string | null;
  plusCode: string;
  lat: number;
  lng: number;
  groupLink: string | null;
  notes: string | null;
};

export type InterestPin = {
  id: string;
  lat: number;
  lng: number;
  displayName: string;
  note: string | null;
  contactVisible: boolean;
  contactInfo: string | null;
  city: string | null;
  country: string | null;
  createdAt: number;
};

export type StateNode = { name: string; count: number };
export type CountryNode = {
  name: string;
  count: number;
  states: StateNode[];
};
export type RegionNode = {
  name: string;
  count: number;
  countries: CountryNode[];
};
export type RegionTree = RegionNode[];

export type MeetupFilter = {
  region: string | null;
  country: string | null;
  state: string | null;
};

export const EMPTY_FILTER: MeetupFilter = {
  region: null,
  country: null,
  state: null,
};

export type TimeFilter = "all" | "previous" | "future" | "nextMonth";
export type TypeFilter = "meetups" | "people" | "both";
