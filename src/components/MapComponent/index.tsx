import { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Earthquake } from "@/types/earthquake";
import { createPopupContent } from "@/components/popup-content";
import { createEarthquakeMarkerElement } from "@/components/EarthquakeMarker";
import {
  NEPAL_BOUNDS,
  NEPAL_MAX_BOUNDS,
  NEPAL_MASK_GEOJSON,
  NEPAL_BORDER_GEOJSON,
  NEPAL_PROVINCES_GEOJSON,
  NEPAL_PROVINCE_LABELS_GEOJSON,
} from "@/data/nepal-geo";
import { AlertCircle, Loader2, Map as MapIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface MapComponentProps {
  earthquakes: Earthquake[];
  selectedEarthquake?: Earthquake | null;
  onMarkerClick: (earthquake: Earthquake) => void;
  isDataLoading?: boolean;
  isVisible?: boolean;
}

const OSM_FALLBACK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm-tiles",
      type: "raster",
      source: "osm",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function prefersDarkMode(): boolean {
  return (
    typeof window !== "undefined" &&
    (document.documentElement.classList.contains("dark") ||
      window.matchMedia("(prefers-color-scheme: dark)").matches)
  );
}

/**
 * Adds the Nepal-only inverse mask, 7 province boundaries, national border,
 * and province labels on top of the active map style.
 */
function applyNepalOverlayLayers(mapInstance: maplibregl.Map) {
  const isDark = prefersDarkMode();

  if (!mapInstance.getSource("nepal-mask")) {
    mapInstance.addSource("nepal-mask", {
      type: "geojson",
      data: NEPAL_MASK_GEOJSON,
    });
  }
  if (!mapInstance.getSource("nepal-provinces")) {
    mapInstance.addSource("nepal-provinces", {
      type: "geojson",
      data: NEPAL_PROVINCES_GEOJSON,
    });
  }
  if (!mapInstance.getSource("nepal-border")) {
    mapInstance.addSource("nepal-border", {
      type: "geojson",
      data: NEPAL_BORDER_GEOJSON,
    });
  }
  if (!mapInstance.getSource("nepal-province-labels")) {
    mapInstance.addSource("nepal-province-labels", {
      type: "geojson",
      data: NEPAL_PROVINCE_LABELS_GEOJSON,
    });
  }

  // 1. Inverse mask covering everything outside Nepal
  if (!mapInstance.getLayer("nepal-mask-fill")) {
    mapInstance.addLayer({
      id: "nepal-mask-fill",
      type: "fill",
      source: "nepal-mask",
      paint: {
        "fill-color": isDark ? "#111722" : "#f6f8fb",
        "fill-opacity": 1,
      },
    });
  }

  // 2. Subtle tint & region boundary lines for Nepal's 7 provinces
  if (!mapInstance.getLayer("nepal-provinces-fill")) {
    mapInstance.addLayer({
      id: "nepal-provinces-fill",
      type: "fill",
      source: "nepal-provinces",
      paint: {
        "fill-color": isDark ? "#60a5fa" : "#1e3a5f",
        "fill-opacity": 0.035,
      },
    });
  }

  if (!mapInstance.getLayer("nepal-provinces-line")) {
    mapInstance.addLayer({
      id: "nepal-provinces-line",
      type: "line",
      source: "nepal-provinces",
      paint: {
        "line-color": isDark ? "#94a3b8" : "#475569",
        "line-width": 1.15,
        "line-opacity": 0.6,
        "line-dasharray": [3, 2],
      },
    });
  }

  // 3. Crisp outer national border of Nepal
  if (!mapInstance.getLayer("nepal-border-line")) {
    mapInstance.addLayer({
      id: "nepal-border-line",
      type: "line",
      source: "nepal-border",
      paint: {
        "line-color": isDark ? "#cbd5e1" : "#1e3a5f",
        "line-width": 2,
        "line-opacity": 0.9,
      },
    });
  }

  // 4. Province labels (only if the active style provides font glyphs)
  const style = mapInstance.getStyle();
  if (style?.glyphs && !mapInstance.getLayer("nepal-province-labels-text")) {
    mapInstance.addLayer({
      id: "nepal-province-labels-text",
      type: "symbol",
      source: "nepal-province-labels",
      layout: {
        "text-field": ["get", "name"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 6, 10, 8, 12],
        "text-transform": "uppercase",
        "text-letter-spacing": 0.08,
        "text-allow-overlap": false,
      },
      paint: {
        "text-color": isDark ? "#cbd5e1" : "#334155",
        "text-halo-color": isDark ? "#0f172a" : "#ffffff",
        "text-halo-width": 1.4,
        "text-opacity": 0.85,
      },
    });
  }
}

export default function MapComponent({
  earthquakes,
  selectedEarthquake = null,
  onMarkerClick,
  isDataLoading = false,
  isVisible = true,
}: MapComponentProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<{ [key: string]: maplibregl.Marker }>({});
  const [isMapReady, setIsMapReady] = useState(false);
  const isMapReadyRef = useRef(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const fallbackAppliedRef = useRef(false);
  const apiKey = import.meta.env.VITE_MAPTILER_API_KEY;

  // Computes and locks minZoom so the user can always view all of Nepal, never further out
  const syncNepalZoomFloor = useCallback((mapInstance: maplibregl.Map, fit = false) => {
    const isCompact =
      mapContainer.current !== null && mapContainer.current.clientWidth < 520;
    const pad = isCompact ? 18 : 32;
    const camera = mapInstance.cameraForBounds(NEPAL_BOUNDS, { padding: pad });
    const floorZoom = camera?.zoom ? Math.max(4.0, camera.zoom - 0.1) : 5.0;
    mapInstance.setMinZoom(floorZoom);

    if (fit) {
      mapInstance.fitBounds(NEPAL_BOUNDS, {
        padding: pad,
        duration: 0,
      });
    }
  }, []);

  // Render markers cleanly without touching the root element's transform
  const renderMarkers = useCallback(() => {
    if (!map.current) return;

    timeoutsRef.current.forEach((t) => clearTimeout(t));
    timeoutsRef.current = [];

    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    if (!earthquakes || earthquakes.length === 0) return;

    const reducedMotion = prefersReducedMotion();
    const sortedQuakes = [...earthquakes].sort(
      (a, b) => b.magnitude - a.magnitude
    );

    sortedQuakes.forEach((earthquake, index) => {
      if (!earthquake.coordinates || earthquake.coordinates.length < 2) return;

      const el = createEarthquakeMarkerElement(earthquake);
      const inner = el.querySelector<HTMLElement>(".custom-quake-marker-inner");

      if (inner && !reducedMotion) {
        inner.style.opacity = "0";
        inner.style.transform = "scale(0.6)";
        inner.style.transition =
          "opacity 220ms cubic-bezier(0.25, 1, 0.5, 1), transform 240ms cubic-bezier(0.22, 1, 0.36, 1)";
      }

      const popupContent = createPopupContent(earthquake, () =>
        onMarkerClick(earthquake)
      );

      const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        maxWidth: "300px",
        offset: 18,
        className: "earthquake-popup-container",
      }).setDOMContent(popupContent);

      const marker = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([earthquake.coordinates[0], earthquake.coordinates[1]])
        .setPopup(popup)
        .addTo(map.current!);

      // Only show hover tooltip for fine mouse pointers; touch taps open the fluid sheet directly
      el.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse" && !popup.isOpen()) {
          marker.togglePopup();
        }
      });

      el.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "mouse" && popup.isOpen()) {
          marker.togglePopup();
        }
      });

      const selectMarker = (e: Event) => {
        e.stopPropagation();
        if (popup.isOpen()) {
          marker.togglePopup();
        }
        onMarkerClick(earthquake);
      };

      el.addEventListener("click", selectMarker);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectMarker(e);
        }
      });

      markersRef.current[earthquake.id] = marker;

      if (inner && !reducedMotion) {
        const delay = Math.min(index * 20, 240);
        const timeout = setTimeout(() => {
          inner.style.opacity = "1";
          inner.style.transform = "scale(1)";
        }, delay);
        timeoutsRef.current.push(timeout);
      }
    });
  }, [earthquakes, onMarkerClick]);

  // Initialize MapLibre map instance once, locked to Nepal
  useEffect(() => {
    if (!mapContainer.current) return;

    const initialStyle: string | maplibregl.StyleSpecification = apiKey
      ? `https://api.maptiler.com/maps/basic-v2/style.json?key=${apiKey}`
      : OSM_FALLBACK_STYLE;

    let mapInstance: maplibregl.Map;
    try {
      const isCompact = mapContainer.current.clientWidth < 520;
      mapInstance = new maplibregl.Map({
        container: mapContainer.current,
        style: initialStyle,
        bounds: NEPAL_BOUNDS,
        fitBoundsOptions: { padding: isCompact ? 16 : 28 },
        maxBounds: NEPAL_MAX_BOUNDS,
        maxZoom: 13,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: {
          compact: true,
          customAttribution: "© Earthquake Data from USGS",
        },
      });
    } catch (err) {
      console.error("MapLibre initialization error:", err);
      setMapError(
        "Interactive map requires WebGL, which is unavailable on this device. Switch to List view to browse events."
      );
      return;
    }

    mapInstance.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right"
    );
    mapInstance.addControl(
      new maplibregl.ScaleControl({ unit: "metric" }),
      "bottom-left"
    );

    const markReady = () => {
      isMapReadyRef.current = true;
      setIsMapReady(true);
      setMapError(null);
    };

    mapInstance.on("style.load", () => {
      applyNepalOverlayLayers(mapInstance);
      syncNepalZoomFloor(mapInstance, true);
      markReady();
    });

    mapInstance.on("load", markReady);

    mapInstance.on("error", (e) => {
      // If MapTiler style fails to load, gracefully fall back to OSM raster tiles once
      if (!fallbackAppliedRef.current && apiKey && !isMapReadyRef.current) {
        fallbackAppliedRef.current = true;
        console.warn("MapTiler style failed, switching to fallback tiles:", e);
        mapInstance.setStyle(OSM_FALLBACK_STYLE);
      }
    });

    map.current = mapInstance;

    // Keep map canvas and Nepal zoom floor synced with container resizes / rotation
    const resizeObserver = new ResizeObserver(() => {
      mapInstance.resize();
      if (isMapReadyRef.current) {
        syncNepalZoomFloor(mapInstance, false);
      }
    });
    resizeObserver.observe(mapContainer.current);

    return () => {
      resizeObserver.disconnect();
      timeoutsRef.current.forEach((t) => clearTimeout(t));
      timeoutsRef.current = [];
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [apiKey, syncNepalZoomFloor]);

  // Re-render markers whenever earthquakes change
  useEffect(() => {
    renderMarkers();
  }, [renderMarkers]);

  // Ensure crisp resize when switching back from List view
  useEffect(() => {
    if (isVisible && map.current) {
      map.current.resize();
    }
  }, [isVisible]);

  // Smoothly focus selected earthquake on the map
  useEffect(() => {
    if (!selectedEarthquake || !map.current) return;
    const [lng, lat] = selectedEarthquake.coordinates;
    if (typeof lng !== "number" || typeof lat !== "number") return;

    map.current.flyTo({
      center: [lng, lat],
      zoom: Math.max(map.current.getZoom(), 8),
      duration: prefersReducedMotion() ? 0 : 600,
      essential: true,
    });
  }, [selectedEarthquake]);

  return (
    <div className="relative w-full h-full bg-muted/20">
      {/* 1. Underlying MapLibre Canvas Container */}
      <div
        ref={mapContainer}
        className="w-full h-full"
        role="region"
        aria-label="Interactive seismic map of Nepal"
      />

      {/* 2. WebGL / Map Engine Fallback State */}
      {mapError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-card p-6 text-center">
          <div className="max-w-sm space-y-3">
            <div className="size-11 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <AlertCircle className="size-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Map Unavailable
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {mapError}
            </p>
          </div>
        </div>
      )}

      {/* 3. Pre-initialization Map Skeleton Placeholder */}
      {!isMapReady && !mapError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-card">
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <MapIcon className="size-6" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-foreground">
                Loading Seismic Map…
              </p>
              <Skeleton className="h-3 w-44 mx-auto" />
            </div>
          </div>
        </div>
      )}

      {/* 4. In-Map Live Data Updating Pill Overlay */}
      {isMapReady && isDataLoading && (
        <div className="absolute top-3 left-3 z-20 pointer-events-none animate-in fade-in duration-200">
          <div className="apple-glass-pill flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium text-foreground">
            <Loader2 className="size-3.5 animate-spin text-primary shrink-0" />
            <span>Updating telemetry…</span>
          </div>
        </div>
      )}
    </div>
  );
}
