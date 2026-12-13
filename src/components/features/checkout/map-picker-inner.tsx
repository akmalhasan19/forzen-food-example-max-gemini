"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface MapPickerInnerProps {
  lat?: number;
  lng?: number;
  onSelect: (lat: number, lng: number) => void;
}

const FALLBACK_LAT = -6.2088;
const FALLBACK_LNG = 106.8456;

export default function MapPickerInner({ lat, lng, onSelect }: MapPickerInnerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const initialLat =
      typeof lat === "number" && Number.isFinite(lat) ? lat : FALLBACK_LAT;
    const initialLng =
      typeof lng === "number" && Number.isFinite(lng) ? lng : FALLBACK_LNG;

    const map = L.map(mapRef.current).setView([initialLat, initialLng], 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const icon = L.icon({
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
    });

    const marker = L.marker([initialLat, initialLng], { icon, draggable: true }).addTo(map);
    markerRef.current = marker;

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onSelectRef.current(pos.lat, pos.lng);
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      onSelectRef.current(e.latlng.lat, e.latlng.lng);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
    // Initialize map once on mount; external coordinate changes are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      return;
    }

    const current = marker.getLatLng();
    const moved =
      Math.abs(current.lat - lat) > 1e-6 || Math.abs(current.lng - lng) > 1e-6;
    if (moved) {
      marker.setLatLng([lat, lng]);
      map.setView([lat, lng], map.getZoom(), { animate: true });
    }
  }, [lat, lng]);

  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-500">
        Klik peta atau geser pin untuk menentukan lokasi pengiriman Anda.
      </p>
      <div ref={mapRef} className="h-64 w-full rounded-lg border" />
    </div>
  );
}
