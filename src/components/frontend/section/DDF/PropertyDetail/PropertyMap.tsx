"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { DDFCard } from "@/lib/ddf";

export default function PropertyMap({
  center,
  property,
}: {
  center: [number, number];
  property: DDFCard;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Initialize map
    const map = L.map(mapRef.current).setView(center, 13);
    mapInstanceRef.current = map;

    // Add CARTO Voyager Raster Tile Layer via secure proxy
    L.tileLayer(
      `/api/map-tiles/{z}/{x}/{y}{r}.png`,
      {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 20,
      }
    ).addTo(map);

    // Fix missing default icons in Leaflet
    const defaultIcon = L.icon({
      iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
      iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
      shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
    });

    // Add ONLY the main property marker
    L.marker(center, { icon: defaultIcon })
      .addTo(map)
      .bindPopup(`<strong>${property.title}</strong><br/>${property.address}`)
      .openPopup(); // Optional: Opens the popup automatically on load

    // Cleanup on unmount
    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [center, property]);

  return <div ref={mapRef} style={{ height: "100%", width: "100%", zIndex: 1 }} />;
}
