"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import maplibregl, {
  Map as MlMap,
  GeoJSONSource,
  LngLatBoundsLike,
} from "maplibre-gl";
import type { Meetup, InterestPin } from "@/lib/types";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

export type MapHandle = {
  flyTo: (lng: number, lat: number, zoom?: number) => void;
  fitTo: (items: { lat: number; lng: number }[]) => void;
  getCenter: () => { lat: number; lng: number };
};

type Props = {
  meetups: Meetup[];
  interestPins: InterestPin[];
  selectedId: string | null;
  bookmarkedIds: Set<string>;
  searchOrigin: { lat: number; lng: number } | null;
  onSelectMeetup: (id: string) => void;
  onSelectInterest: (id: string) => void;
  onMapClick?: (lng: number, lat: number) => void;
  onLocate?: () => void;
};

/** A small map control button that triggers browser geolocation via callback. */
class LocateControl implements maplibregl.IControl {
  private container?: HTMLDivElement;
  constructor(private getHandler: () => (() => void) | undefined) {}
  onAdd() {
    const div = document.createElement("div");
    div.className = "maplibregl-ctrl maplibregl-ctrl-group";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.title = "Find my location";
    btn.setAttribute("aria-label", "Find my location");
    btn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin:auto"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
    btn.onclick = () => this.getHandler()?.();
    div.appendChild(btn);
    this.container = div;
    return div;
  }
  onRemove() {
    this.container?.remove();
  }
}

function meetupsToGeoJSON(meetups: Meetup[], bookmarked: Set<string>) {
  return {
    type: "FeatureCollection" as const,
    features: meetups.map((m) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [m.lng, m.lat] },
      properties: {
        id: m.id,
        city: m.city,
        country: m.country,
        time: m.time ?? "",
        bookmarked: bookmarked.has(m.id) ? 1 : 0,
      },
    })),
  };
}

function interestToGeoJSON(pins: InterestPin[]) {
  return {
    type: "FeatureCollection" as const,
    features: pins.map((p) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
      properties: { id: p.id, name: p.displayName },
    })),
  };
}

function boundsOf(items: { lat: number; lng: number }[]): LngLatBoundsLike | null {
  if (items.length === 0) return null;
  let minLng = 180,
    minLat = 90,
    maxLng = -180,
    maxLat = -90;
  for (const i of items) {
    minLng = Math.min(minLng, i.lng);
    maxLng = Math.max(maxLng, i.lng);
    minLat = Math.min(minLat, i.lat);
    maxLat = Math.max(maxLat, i.lat);
  }
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

const MeetupMap = forwardRef<MapHandle, Props>(function MeetupMap(
  {
    meetups,
    interestPins,
    selectedId,
    bookmarkedIds,
    searchOrigin,
    onSelectMeetup,
    onSelectInterest,
    onMapClick,
    onLocate,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const loadedRef = useRef(false);
  // keep latest callbacks without re-binding map handlers
  const cbRef = useRef({ onSelectMeetup, onSelectInterest, onMapClick, onLocate });
  cbRef.current = { onSelectMeetup, onSelectInterest, onMapClick, onLocate };

  useImperativeHandle(ref, () => ({
    flyTo(lng, lat, zoom = 11) {
      mapRef.current?.flyTo({ center: [lng, lat], zoom, speed: 1.2 });
    },
    fitTo(items) {
      const b = boundsOf(items);
      if (b && mapRef.current)
        mapRef.current.fitBounds(b, { padding: 64, maxZoom: 11, duration: 700 });
    },
    getCenter() {
      const c = mapRef.current?.getCenter();
      return c ? { lat: c.lat, lng: c.lng } : { lat: 20, lng: 0 };
    },
  }));

  // init map once
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: [10, 25],
      zoom: 1.4,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new LocateControl(() => cbRef.current.onLocate), "top-right");

    map.on("load", () => {
      map.addSource("meetups", {
        type: "geojson",
        data: meetupsToGeoJSON(meetups, bookmarkedIds),
        cluster: true,
        clusterRadius: 44,
        clusterMaxZoom: 9,
      });
      map.addSource("interest", {
        type: "geojson",
        data: interestToGeoJSON(interestPins),
      });
      map.addSource("origin", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "meetups",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#b8442a",
          "circle-opacity": 0.85,
          "circle-radius": ["step", ["get", "point_count"], 16, 10, 22, 30, 30],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fbfaf8",
        },
      });
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "meetups",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 12,
        },
        paint: { "text-color": "#fff" },
      });
      map.addLayer({
        id: "points",
        type: "circle",
        source: "meetups",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["case", ["==", ["get", "bookmarked"], 1], "#1a7f5a", "#b8442a"],
          "circle-radius": 7,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fbfaf8",
        },
      });
      map.addLayer({
        id: "point-selected",
        type: "circle",
        source: "meetups",
        filter: ["==", ["get", "id"], selectedId ?? "__none__"],
        paint: {
          "circle-color": "#1a1a1a",
          "circle-radius": 10,
          "circle-stroke-width": 3,
          "circle-stroke-color": "#fff",
        },
      });
      map.addLayer({
        id: "interest",
        type: "circle",
        source: "interest",
        paint: {
          "circle-color": "#3b6fb8",
          "circle-radius": 6,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fff",
        },
      });
      map.addLayer({
        id: "origin",
        type: "circle",
        source: "origin",
        paint: {
          "circle-color": "#111",
          "circle-radius": 8,
          "circle-stroke-width": 3,
          "circle-stroke-color": "#ffd34d",
        },
      });

      loadedRef.current = true;

      // interactions
      map.on("click", "clusters", (e) => {
        const f = map.queryRenderedFeatures(e.point, { layers: ["clusters"] })[0];
        const clusterId = f.properties?.cluster_id;
        const src = map.getSource("meetups") as GeoJSONSource;
        src.getClusterExpansionZoom(clusterId).then((zoom) => {
          map.easeTo({
            center: (f.geometry as GeoJSON.Point).coordinates as [number, number],
            zoom,
          });
        });
      });
      map.on("click", "points", (e) => {
        const id = e.features?.[0]?.properties?.id as string;
        if (id) cbRef.current.onSelectMeetup(id);
      });
      map.on("click", "interest", (e) => {
        const id = e.features?.[0]?.properties?.id as string;
        if (id) cbRef.current.onSelectInterest(id);
      });
      map.on("click", (e) => {
        const hits = map.queryRenderedFeatures(e.point, {
          layers: ["points", "clusters", "interest"],
        });
        if (hits.length === 0) cbRef.current.onMapClick?.(e.lngLat.lng, e.lngLat.lat);
      });
      for (const layer of ["clusters", "points", "interest"]) {
        map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // update meetup data
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    (map.getSource("meetups") as GeoJSONSource | undefined)?.setData(
      meetupsToGeoJSON(meetups, bookmarkedIds),
    );
  }, [meetups, bookmarkedIds]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    (map.getSource("interest") as GeoJSONSource | undefined)?.setData(
      interestToGeoJSON(interestPins),
    );
  }, [interestPins]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    map.setFilter("point-selected", ["==", ["get", "id"], selectedId ?? "__none__"]);
  }, [selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const data: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: searchOrigin
        ? [
            {
              type: "Feature",
              geometry: { type: "Point", coordinates: [searchOrigin.lng, searchOrigin.lat] },
              properties: {},
            },
          ]
        : [],
    };
    (map.getSource("origin") as GeoJSONSource | undefined)?.setData(data);
  }, [searchOrigin]);

  return <div ref={containerRef} className="h-full w-full" />;
});

export default MeetupMap;
