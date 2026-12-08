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
import {
  NEPAL_CITIES_GEOJSON,
  NEPAL_FAULTS_GEOJSON,
} from "@/data/nepal-overlays";
import { MAGNITUDE_THRESHOLDS } from "@/config/magnitude-thresholds";
import { trackEvent } from "@/lib/analytics";
import {
  LayersAnimatedIcon,
  LocateAnimatedIcon,
} from "@/components/icons/AnimatedIcons";
import { AlertCircle, Loader2, Map as MapIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface MapComponentProps {
  earthquakes: Earthquake[];
  selectedEarthquake?: Earthquake | null;
  onMarkerClick: (earthquake: Earthquake) => void;
  isDataLoading?: boolean;
  isVisible?: boolean;
}

interface OverlayToggles {
  provinces: boolean;
  cities: boolean;
  faults: boolean;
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

/**
 * Picks a font stack that already exists in the active MapLibre style so text labels
 * never fail silently due to missing glyphs.
 */
function detectStyleFont(mapInstance: maplibregl.Map): string[] | null {
  const style = mapInstance.getStyle();
  if (!style?.glyphs || !style.layers) return null;

  for (const layer of style.layers) {
    if (layer.type === "symbol" && layer.layout && "text-font" in layer.layout) {
      const font = layer.layout["text-font"];
      if (Array.isArray(font) && font.length > 0 && typeof font[0] === "string") {
        return font as string[];
      }
    }
  }
  return ["Noto Sans Regular"];
}

/**
 * Adds Nepal-only inverse mask, 7-province boundaries & labels, major cities,
 * and Himalayan tectonic fault lines to the active MapLibre style.
 */
function applyNepalOverlayLayers(
  mapInstance: maplibregl.Map,
  overlays: OverlayToggles
) {
  const fontStack = detectStyleFont(mapInstance);

  // Sources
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
      generateId: true,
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
  if (!mapInstance.getSource("nepal-faults")) {
    mapInstance.addSource("nepal-faults", {
      type: "geojson",
      data: NEPAL_FAULTS_GEOJSON,
    });
  }
  if (!mapInstance.getSource("nepal-cities")) {
    mapInstance.addSource("nepal-cities", {
      type: "geojson",
      data: NEPAL_CITIES_GEOJSON,
    });
  }

  // 1. Inverse mask hiding areas outside Nepal in clean neutral light gray
  if (!mapInstance.getLayer("nepal-mask-fill")) {
    mapInstance.addLayer({
      id: "nepal-mask-fill",
      type: "fill",
      source: "nepal-mask",
      paint: {
        "fill-color": "#f4f4f5",
        "fill-opacity": 1,
      },
    });
  }

  // 2. Interactive 7-province fill & hover highlight
  const provinceVis = overlays.provinces ? "visible" : "none";
  if (!mapInstance.getLayer("nepal-provinces-fill")) {
    mapInstance.addLayer({
      id: "nepal-provinces-fill",
      type: "fill",
      source: "nepal-provinces",
      layout: { visibility: provinceVis },
      paint: {
        "fill-color": "#1d4ed8",
        "fill-opacity": [
          "case",
          ["boolean", ["feature-state", "hover"], false],
          0.1,
          0.02,
        ],
      },
    });
  }

  if (!mapInstance.getLayer("nepal-provinces-line")) {
    mapInstance.addLayer({
      id: "nepal-provinces-line",
      type: "line",
      source: "nepal-provinces",
      layout: { visibility: provinceVis },
      paint: {
        "line-color": "#71717a",
        "line-width": 1.1,
        "line-opacity": 0.65,
        "line-dasharray": [3, 2],
      },
    });
  }

  // 3. Himalayan Fault Belt (MCT & MFT)
  const faultVis = overlays.faults ? "visible" : "none";
  if (!mapInstance.getLayer("nepal-faults-line")) {
    mapInstance.addLayer({
      id: "nepal-faults-line",
      type: "line",
      source: "nepal-faults",
      layout: {
        visibility: faultVis,
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": "#b91c1c",
        "line-width": 1.5,
        "line-opacity": 0.5,
        "line-dasharray": [4, 3],
      },
    });
  }

  // 4. Crisp outer national border of Nepal
  if (!mapInstance.getLayer("nepal-border-line")) {
    mapInstance.addLayer({
      id: "nepal-border-line",
      type: "line",
      source: "nepal-border",
      paint: {
        "line-color": "#27272a",
        "line-width": 1.85,
        "line-opacity": 0.9,
      },
    });
  }

  // 5. Major Cities dots & labels
  const cityVis = overlays.cities ? "visible" : "none";
  if (!mapInstance.getLayer("nepal-cities-circle")) {
    mapInstance.addLayer({
      id: "nepal-cities-circle",
      type: "circle",
      source: "nepal-cities",
      layout: { visibility: cityVis },
      paint: {
        "circle-radius": ["case", ["get", "capital"], 4.5, 3],
        "circle-color": ["case", ["get", "capital"], "#1d4ed8", "#3f3f46"],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 1.5,
      },
    });
  }

  if (fontStack && !mapInstance.getLayer("nepal-cities-label")) {
    mapInstance.addLayer({
      id: "nepal-cities-label",
      type: "symbol",
      source: "nepal-cities",
      layout: {
        visibility: cityVis,
        "text-field": ["get", "name"],
        "text-font": fontStack,
        "text-size": ["case", ["get", "capital"], 11.5, 10],
        "text-offset": [0, 1.15],
        "text-anchor": "top",
        "text-allow-overlap": false,
      },
      paint: {
        "text-color": "#18181b",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.4,
      },
    });
  }

  // 6. Province labels
  if (fontStack && !mapInstance.getLayer("nepal-province-labels-text")) {
    mapInstance.addLayer({
      id: "nepal-province-labels-text",
      type: "symbol",
      source: "nepal-province-labels",
      layout: {
        visibility: provinceVis,
        "text-field": ["get", "name"],
        "text-font": fontStack,
        "text-size": ["interpolate", ["linear"], ["zoom"], 5.5, 9.5, 8, 12],
        "text-transform": "uppercase",
        "text-letter-spacing": 0.12,
        "text-allow-overlap": false,
      },
      paint: {
        "text-color": "#27272a",
        "text-halo-color": "rgba(255, 255, 255, 0.94)",
        "text-halo-width": 1.6,
        "text-opacity": 0.8,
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
  const hoveredProvinceIdRef = useRef<number | string | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const isMapReadyRef = useRef(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [layersOpen, setLayersOpen] = useState(false);
  const [overlays, setOverlays] = useState<OverlayToggles>({
    provinces: true,
    cities: true,
    faults: true,
  });
  const overlaysRef = useRef(overlays);
  overlaysRef.current = overlays;

  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const fallbackAppliedRef = useRef(false);
  const apiKey = import.meta.env.VITE_MAPTILER_API_KEY;
  const shouldReduceMotion = useReducedMotion();

  const syncNepalZoomFloor = useCallback(
    (mapInstance: maplibregl.Map, fit = false) => {
      const isCompact =
        mapContainer.current !== null && mapContainer.current.clientWidth < 520;
      const pad = isCompact
        ? { top: 56, bottom: 44, left: 24, right: 24 }
        : { top: 52, bottom: 56, left: 52, right: 52 };
      const camera = mapInstance.cameraForBounds(NEPAL_BOUNDS, { padding: pad });
      const floorZoom = camera?.zoom ? Math.max(4.0, camera.zoom - 0.5) : 4.8;
      mapInstance.setMinZoom(floorZoom);

      if (fit) {
        mapInstance.fitBounds(NEPAL_BOUNDS, {
          padding: pad,
          duration: 0,
        });
      }
    },
    []
  );

  const handleResetView = useCallback(() => {
    if (!map.current) return;
    const isCompact =
      mapContainer.current !== null && mapContainer.current.clientWidth < 520;
    const pad = isCompact
      ? { top: 56, bottom: 44, left: 24, right: 24 }
      : { top: 52, bottom: 56, left: 52, right: 52 };
    map.current.fitBounds(NEPAL_BOUNDS, {
      padding: pad,
      duration: prefersReducedMotion() ? 0 : 500,
    });
  }, []);

  // Sync overlay visibility toggles directly on MapLibre layers
  useEffect(() => {
    const m = map.current;
    if (!m || !isMapReady) return;

    const setVis = (id: string, visible: boolean) => {
      if (m.getLayer(id)) {
        m.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
      }
    };

    setVis("nepal-provinces-fill", overlays.provinces);
    setVis("nepal-provinces-line", overlays.provinces);
    setVis("nepal-province-labels-text", overlays.provinces);
    setVis("nepal-cities-circle", overlays.cities);
    setVis("nepal-cities-label", overlays.cities);
    setVis("nepal-faults-line", overlays.faults);
  }, [overlays, isMapReady]);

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
        inner.style.transform = "scale(0.65)";
        inner.style.transition =
          "opacity 200ms cubic-bezier(0.25, 1, 0.5, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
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
        const delay = Math.min(index * 18, 220);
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
      const initialPad = isCompact
        ? { top: 56, bottom: 44, left: 24, right: 24 }
        : { top: 52, bottom: 56, left: 52, right: 52 };
      mapInstance = new maplibregl.Map({
        container: mapContainer.current,
        style: initialStyle,
        bounds: NEPAL_BOUNDS,
        fitBoundsOptions: { padding: initialPad },
        maxBounds: NEPAL_MAX_BOUNDS,
        maxZoom: 13,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: {
          compact: true,
          customAttribution: "© USGS · Survey Dept. of Nepal",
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
      applyNepalOverlayLayers(mapInstance, overlaysRef.current);
      syncNepalZoomFloor(mapInstance, true);
      markReady();
    });

    mapInstance.on("load", markReady);

    // Interactive province hover highlight (desktop pointers)
    mapInstance.on("mousemove", "nepal-provinces-fill", (e) => {
      if (!e.features || e.features.length === 0) return;
      const feature = e.features[0];
      const nextId = feature.id ?? null;

      if (
        hoveredProvinceIdRef.current !== null &&
        hoveredProvinceIdRef.current !== nextId
      ) {
        mapInstance.setFeatureState(
          { source: "nepal-provinces", id: hoveredProvinceIdRef.current },
          { hover: false }
        );
      }

      if (nextId !== null) {
        hoveredProvinceIdRef.current = nextId;
        mapInstance.setFeatureState(
          { source: "nepal-provinces", id: nextId },
          { hover: true }
        );
      }

      const name = feature.properties?.name;
      if (typeof name === "string") {
        setHoveredProvince(name);
      }
    });

    mapInstance.on("mouseleave", "nepal-provinces-fill", () => {
      if (hoveredProvinceIdRef.current !== null) {
        mapInstance.setFeatureState(
          { source: "nepal-provinces", id: hoveredProvinceIdRef.current },
          { hover: false }
        );
        hoveredProvinceIdRef.current = null;
      }
      setHoveredProvince(null);
    });

    mapInstance.on("error", (e) => {
      if (!fallbackAppliedRef.current && apiKey && !isMapReadyRef.current) {
        fallbackAppliedRef.current = true;
        console.warn("MapTiler style failed, switching to fallback tiles:", e);
        mapInstance.setStyle(OSM_FALLBACK_STYLE);
      }
    });

    map.current = mapInstance;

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

  useEffect(() => {
    renderMarkers();
  }, [renderMarkers]);

  useEffect(() => {
    if (isVisible && map.current) {
      map.current.resize();
    }
  }, [isVisible]);

  useEffect(() => {
    if (!selectedEarthquake || !map.current) return;
    const [lng, lat] = selectedEarthquake.coordinates;
    if (typeof lng !== "number" || typeof lat !== "number") return;

    map.current.flyTo({
      center: [lng, lat],
      zoom: Math.max(map.current.getZoom(), 8),
      duration: prefersReducedMotion() ? 0 : 550,
      essential: true,
    });
  }, [selectedEarthquake]);

  const toggleOverlay = (key: keyof OverlayToggles) => {
    setOverlays((prev) => {
      const next = !prev[key];
      trackEvent("map_overlay_toggle", { overlay: key, enabled: next });
      return { ...prev, [key]: next };
    });
  };

  return (
    <div className="relative w-full h-full bg-[#f4f4f5]">
      {/* MapLibre Canvas */}
      <div
        ref={mapContainer}
        className="w-full h-full"
        role="region"
        aria-label="Interactive seismic map of Nepal"
      />

      {/* Top-Left Floating Map Controls: Overlay Layers + Live Status / Province Indicator */}
      {isMapReady && !mapError && (
        <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setLayersOpen((v) => !v)}
              aria-expanded={layersOpen}
              aria-label="Toggle map overlays"
              className="apple-glass-pill inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-xs font-medium text-foreground cursor-pointer hover:bg-card transition-colors tactile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LayersAnimatedIcon className="size-3.5 text-primary" active={layersOpen} />
              <span>Overlays</span>
            </button>

            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset map view to Nepal"
              title="Fit Nepal"
              className="apple-glass-pill inline-flex items-center justify-center size-9 rounded-lg text-foreground cursor-pointer hover:bg-card transition-colors tactile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LocateAnimatedIcon className="size-3.5 text-primary" />
            </button>

            {isDataLoading && (
              <div className="apple-glass-pill inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-xs font-medium text-foreground">
                <Loader2 className="size-3.5 animate-spin text-primary shrink-0" />
                <span className="hidden sm:inline">Updating…</span>
              </div>
            )}

            {!isDataLoading && hoveredProvince && (
              <div className="apple-glass-pill hidden sm:inline-flex items-center px-2.5 min-h-[36px] rounded-lg text-xs font-medium text-foreground">
                {hoveredProvince} Province
              </div>
            )}
          </div>

          <AnimatePresence>
            {layersOpen && (
              <motion.div
                initial={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }
                }
                transition={{ duration: 0.16 }}
                className="apple-glass rounded-xl p-2 pointer-events-auto flex flex-col gap-1 min-w-[168px]"
              >
                {(
                  [
                    { key: "provinces", label: "7 Provinces", swatch: "#27272a" },
                    { key: "cities", label: "Major Cities", swatch: "#1d4ed8" },
                    { key: "faults", label: "Himalayan Faults", swatch: "#b91c1c" },
                  ] as const
                ).map(({ key, label, swatch }) => {
                  const active = overlays[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      role="switch"
                      aria-checked={active}
                      onClick={() => toggleOverlay(key)}
                      className="flex items-center justify-between gap-3 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: swatch,
                            opacity: active ? 1 : 0.3,
                          }}
                        />
                        <span className={active ? "text-foreground" : "text-muted-foreground"}>
                          {label}
                        </span>
                      </span>
                      <span
                        className={`w-7 h-4 rounded-full p-0.5 transition-colors ${
                          active ? "bg-primary" : "bg-border"
                        }`}
                      >
                        <span
                          className={`block size-3 rounded-full bg-white shadow-2xs transition-transform ${
                            active ? "translate-x-3" : "translate-x-0"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Bottom-Left Compact Magnitude Scale (hidden when details sheet is open on small phones) */}
      {isMapReady && !mapError && !selectedEarthquake && (
        <div className="hidden sm:flex absolute bottom-10 left-3 z-10 pointer-events-none">
          <div className="apple-glass-pill flex items-center gap-3 px-3 py-1.5 rounded-lg text-[11px] font-medium text-foreground">
            <span className="text-muted-foreground">Magnitude</span>
            {MAGNITUDE_THRESHOLDS.slice()
              .reverse()
              .map((level) => (
                <span
                  key={level.id}
                  className="inline-flex items-center gap-1.5 tabular-nums"
                >
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ background: level.markerBg }}
                  />
                  <span>{level.rangeLabel}</span>
                </span>
              ))}
          </div>
        </div>
      )}

      {/* WebGL / Map Engine Fallback State */}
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

      {/* Pre-initialization Map Skeleton Placeholder */}
      {!isMapReady && !mapError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-card">
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <div className="size-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <MapIcon className="size-5" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-foreground">
                Loading Nepal Seismic Map…
              </p>
              <Skeleton className="h-3 w-44 mx-auto" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
