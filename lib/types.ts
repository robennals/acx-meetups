export type Meetup = {
  id: string;
  region: string;
  country: string;
  state: string | null;
  city: string;
  contact: string | null;
  contactInfo: string | null;
  time: string | null;
  location: string | null;
  plusCode: string;
  lat: number;
  lng: number;
  groupLink: string | null;
  notes: string | null;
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
