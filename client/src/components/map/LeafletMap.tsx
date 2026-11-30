import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { cn } from '../../lib/cn';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  flagged?: boolean;
}

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  markers: MapMarker[];
  className?: string;
}

export function LeafletMap({
  center = [19.076, 72.8777],
  zoom = 11,
  markers,
  className,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, { zoomControl: true }).setView(center, zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (markers.length > 0) {
      const bounds: L.LatLngTuple[] = [];
      for (const m of markers) {
        const marker = L.circleMarker([m.lat, m.lng], {
          radius: 7,
          color: m.flagged ? '#991B1B' : '#C8430A',
          fillColor: m.flagged ? '#FDF0F0' : '#FFF3ED',
          fillOpacity: 0.95,
          weight: 2,
        });
        marker.bindPopup(
          `<div style="font-size:12px;line-height:1.4"><strong>${m.title}</strong>${
            m.subtitle ? `<br/><span>${m.subtitle}</span>` : ''
          }</div>`
        );
        marker.addTo(group);
        bounds.push([m.lat, m.lng]);
      }
      if (bounds.length === 1) {
        map.setView(bounds[0], Math.max(zoom, 13));
      } else {
        map.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 });
      }
    } else {
      map.setView(center, zoom);
    }
  }, [markers, center, zoom]);

  return (
    <div
      ref={containerRef}
      className={cn('w-full h-64 rounded-md border border-border overflow-hidden bg-subtle', className)}
    />
  );
}
