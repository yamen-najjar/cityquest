'use client';
import { useEffect, useRef, useState } from 'react';
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Chapter } from '@/content/types';
import type { Locale } from '@/i18n/config';
import { webglAvailable } from '../three/support';
import { DemoMap } from './DemoMap';

// Keyless fallback style (OpenStreetMap raster) used when NEXT_PUBLIC_MAP_STYLE_URL is unset, so the map
// works in dev, CI and fresh clones with no API key. For production, set a style from a provider with a
// domain-restricted key (e.g. MapTiler) — OSM's tile servers are for light/dev use only, and sending
// tile requests to them shares the player's IP (named in the privacy policy).
const OSM_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

type LatLng = { lat: number; lng: number };
type Labels = { title: string; note: string; destination: string; done: string };

// MapLibre's built-in control strings, in the player's language (English is the library default).
const MAP_LOCALE: Record<Locale, Record<string, string>> = {
  en: {},
  de: {
    'Map.Title': 'Karte',
    'Marker.Title': 'Kartenmarkierung',
    'AttributionControl.MapFeedback': 'Rückmeldung zur Karte',
    'NavigationControl.ZoomIn': 'Vergrößern',
    'NavigationControl.ZoomOut': 'Verkleinern',
    'CooperativeGesturesHandler.WindowsHelpText': 'Mit Strg + Scrollen zoomen',
    'CooperativeGesturesHandler.MacHelpText': 'Mit ⌘ + Scrollen zoomen',
    'CooperativeGesturesHandler.MobileHelpText': 'Mit zwei Fingern die Karte bewegen',
    'AttributionControl.ToggleAttribution': 'Quellenangabe umschalten',
  },
  nl: {
    'Map.Title': 'Kaart',
    'Marker.Title': 'Kaartmarkering',
    'AttributionControl.MapFeedback': 'Feedback over de kaart',
    'NavigationControl.ZoomIn': 'Inzoomen',
    'NavigationControl.ZoomOut': 'Uitzoomen',
    'CooperativeGesturesHandler.WindowsHelpText': 'Gebruik Ctrl + scrollen om te zoomen',
    'CooperativeGesturesHandler.MacHelpText': 'Gebruik ⌘ + scrollen om te zoomen',
    'CooperativeGesturesHandler.MobileHelpText': 'Gebruik twee vingers om de kaart te verplaatsen',
    'AttributionControl.ToggleAttribution': 'Bronvermelding tonen/verbergen',
  },
  ar: {
    'Map.Title': 'الخريطة',
    'Marker.Title': 'علامة على الخريطة',
    'AttributionControl.MapFeedback': 'ملاحظات حول الخريطة',
    'NavigationControl.ZoomIn': 'تكبير',
    'NavigationControl.ZoomOut': 'تصغير',
    'CooperativeGesturesHandler.WindowsHelpText': 'استخدم Ctrl + التمرير للتكبير',
    'CooperativeGesturesHandler.MacHelpText': 'استخدم ⌘ + التمرير للتكبير',
    'CooperativeGesturesHandler.MobileHelpText': 'استخدم إصبعين لتحريك الخريطة',
    'AttributionControl.ToggleAttribution': 'إظهار/إخفاء المصدر',
  },
};

function pin(n: number, state: 'solved' | 'current' | 'upcoming', label: string): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', label);
  // Uses the theme tokens defined on :root in globals.css where they exist; navy-600 has no token.
  const bg = state === 'solved' ? 'var(--gold)' : state === 'current' ? 'var(--ivory)' : '#273C5E';
  const fg = state === 'upcoming' ? 'var(--gold)' : 'var(--navy)';
  el.textContent = String(n);
  el.style.cssText = `width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:700 13px/1 system-ui,sans-serif;color:${fg};background:${bg};border:2px solid var(--gold);box-shadow:0 2px 6px rgba(0,0,0,.5);${
    state === 'current' ? 'outline:4px solid rgba(221,182,106,.3);' : ''
  }`;
  return el;
}

export default function RealMap(props: {
  chapters: Chapter[];
  current: number;
  solved: string[];
  locale: Locale;
  labels: Labels;
  userPosition?: LatLng | null;
}) {
  const { chapters, current, solved, locale, labels, userPosition } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const loadedRef = useRef(false);
  const [failed, setFailed] = useState(false);

  const located = chapters.map((c, i) => ({ c, i })).filter((x) => x.c.checkpoint.coordinates);
  const here = chapters[current];

  function renderMarkers() {
    const map = mapRef.current;
    if (!map) return;
    for (const m of markersRef.current) m.remove();
    markersRef.current = located.map((x) => {
      const state = solved.includes(x.c.id) ? 'solved' : x.i === current ? 'current' : 'upcoming';
      const coord = x.c.checkpoint.coordinates!;
      const label = `${x.i + 1}. ${x.c.checkpoint.name[locale]}`;
      const marker = new maplibregl.Marker({ element: pin(x.i + 1, state, label) }).setLngLat([coord.lng, coord.lat]).addTo(map);
      // addTo() resets the element's aria-label to the default "Map marker"; set ours back afterwards.
      marker.getElement().setAttribute('aria-label', label);
      return marker;
    });
  }

  function fit() {
    const map = mapRef.current;
    if (!map || located.length === 0) return;
    const b = new maplibregl.LngLatBounds();
    for (const x of located) b.extend([x.c.checkpoint.coordinates!.lng, x.c.checkpoint.coordinates!.lat]);
    // Deliberately not fitting to the player's position: panning there would fetch tiles for their real
    // location and so reveal it. The map stays on the adventure's checkpoints.
    map.fitBounds(b, { padding: 48, maxZoom: 16, duration: 0 });
  }

  // Initialise the map once. If WebGL is missing or MapLibre throws, fall back to the stylised map so the
  // game never crashes.
  useEffect(() => {
    if (!containerRef.current || mapRef.current || located.length === 0) return;
    if (!webglAvailable()) {
      setFailed(true);
      return;
    }
    const first = located[0]!.c.checkpoint.coordinates!;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: process.env.NEXT_PUBLIC_MAP_STYLE_URL || OSM_STYLE,
        center: [first.lng, first.lat],
        zoom: 13,
        attributionControl: { compact: true },
        cooperativeGestures: true,
        locale: MAP_LOCALE[locale],
      });
    } catch {
      setFailed(true);
      return;
    }
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    // Markers are DOM overlays and don't need the style to be loaded, so show them immediately — the pins
    // still appear even if a remote style or the tiles fail to load.
    renderMarkers();
    map.on('load', () => {
      loadedRef.current = true;
      map.addSource('route', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: located.map((x) => [x.c.checkpoint.coordinates!.lng, x.c.checkpoint.coordinates!.lat]) } },
      });
      map.addLayer({ id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#DDB66A', 'line-width': 3, 'line-opacity': 0.6, 'line-dasharray': [2, 1.5] } });
      fit();
    });
    map.on('error', (e) => console.error('map error', e?.error?.message ?? e));
    return () => {
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
      markersRef.current = [];
      userMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-colour markers when the current chapter or solved set changes.
  useEffect(() => {
    if (loadedRef.current || mapRef.current) renderMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, solved.length]);

  // Show / move the player's own position (passed in during GPS checks in M2).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!userPosition) {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      return;
    }
    const el = userMarkerRef.current?.getElement() ?? document.createElement('div');
    el.style.cssText = 'width:16px;height:16px;border-radius:50%;background:#6FA8DC;border:2px solid #fff;box-shadow:0 0 0 6px rgba(111,168,220,.25)';
    if (!userMarkerRef.current) {
      userMarkerRef.current = new maplibregl.Marker({ element: el }).setLngLat([userPosition.lng, userPosition.lat]).addTo(map);
      // Decorative: the "you're here" status text announces the position, so hide the dot from SR.
      userMarkerRef.current.getElement().setAttribute('aria-hidden', 'true');
    } else {
      userMarkerRef.current.setLngLat([userPosition.lng, userPosition.lat]);
    }
  }, [userPosition]);

  // No WebGL / map failed to start: the stylised map keeps the game playable.
  if (failed) return <DemoMap chapters={chapters} current={current} solved={solved} locale={locale} labels={labels} />;

  return (
    <figure className="m-0 overflow-hidden rounded-2xl border border-white/10 bg-navy-800" role="group" aria-label={`${labels.title}. ${labels.note}`}>
      <div ref={containerRef} className="h-72 w-full" />
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-xs">
        {here ? (
          <span>
            <span className="text-ivory-mute">{labels.destination}: </span>
            <span className="text-ivory">{here.checkpoint.name[locale]}</span>
          </span>
        ) : (
          <span className="text-gold">{labels.done}</span>
        )}
        <span className="text-ivory-mute">{labels.note}</span>
      </figcaption>
    </figure>
  );
}
