import { useEffect, useState, useCallback, useMemo, useRef, lazy, Suspense } from "react";
import { AlertCircle, Calendar, RefreshCw } from "lucide-react";
import FilterTabs from "../FilterTabs";
import StatisticsCards from "../StatisticsCards";
import EarthquakeList from "../EarthquakeList";
import Footer from "../Footer";
import Navbar from "../Navbar";
import EarthquakeDetails from "../EarthquakeDetails";
import { Button } from "@/components/ui/button";
import { Earthquake, DATE_FILTERS } from "@/types/earthquake";
import { MAGNITUDE_THRESHOLDS } from "@/config/magnitude-thresholds";
import { trackEvent } from "@/lib/analytics";
import {
  fetchEarthquakesForRange,
  getCachedEarthquakesForRange,
  resolveDefaultTimeRange,
  clearEarthquakeCache,
} from "@/services/earthquake-api";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

const MapComponent = lazy(() => import("../MapComponent"));

export default function EarthquakeMap() {
  const [earthquakes, setEarthquakes] = useState<Earthquake[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("day");
  const [minMagnitude, setMinMagnitude] = useState<number>(0);
  const [selectedEarthquake, setSelectedEarthquake] =
    useState<Earthquake | null>(null);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const requestIdRef = useRef(0);

  const shouldReduceMotion = useReducedMotion();

  const filteredEarthquakes = useMemo(
    () => earthquakes.filter((eq) => eq.magnitude >= minMagnitude),
    [earthquakes, minMagnitude]
  );

  // Clear selection if filtered out by minimum magnitude
  useEffect(() => {
    setSelectedEarthquake((prev) =>
      prev && filteredEarthquakes.some((eq) => eq.id === prev.id) ? prev : null
    );
  }, [filteredEarthquakes]);

  // Initial Smart Resolution on Mount
  useEffect(() => {
    let isCancelled = false;
    const requestId = ++requestIdRef.current;

    async function initialize() {
      setLoading(true);
      setError(null);

      try {
        const { resolvedFilter, data } = await resolveDefaultTimeRange();

        if (!isCancelled && requestId === requestIdRef.current) {
          setActiveFilter(resolvedFilter);
          setEarthquakes(data);
        }
      } catch (err: unknown) {
        if (!isCancelled && requestId === requestIdRef.current) {
          console.error("Initial range resolution failed:", err);
          setError(
            "Unable to connect to USGS telemetry feed. Please verify your connection."
          );
        }
      } finally {
        if (!isCancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleFilterSelect = useCallback(
    async (newFilterId: string, bypassCache = false) => {
      const requestId = ++requestIdRef.current;
      setActiveFilter(newFilterId);
      setError(null);
      if (!bypassCache) {
        trackEvent("time_filter_change", { range: newFilterId });
      }

      const cached = getCachedEarthquakesForRange(newFilterId);
      if (cached && !bypassCache) {
        setEarthquakes(cached);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const data = await fetchEarthquakesForRange(newFilterId, {
          bypassCache,
        });
        if (requestId === requestIdRef.current) {
          setEarthquakes(data);
        }
      } catch (err: unknown) {
        if (requestId === requestIdRef.current) {
          console.error(`Failed to fetch earthquakes for ${newFilterId}:`, err);
          setError(
            "Failed to retrieve data for the selected period. Please try again."
          );
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  const handleMagnitudeChange = useCallback((mag: number) => {
    setMinMagnitude(mag);
    trackEvent("magnitude_filter_change", { min_magnitude: mag });
  }, []);

  const handleViewModeChange = useCallback((mode: "map" | "list") => {
    setViewMode(mode);
    trackEvent("view_mode_change", { view_mode: mode });
  }, []);

  const handleMarkerClick = useCallback((earthquake: Earthquake) => {
    setSelectedEarthquake(earthquake);
    trackEvent("earthquake_select", {
      earthquake_id: earthquake.id,
      magnitude: earthquake.magnitude,
    });
  }, []);

  const handleSelectAndFocus = useCallback((earthquake: Earthquake) => {
    setSelectedEarthquake(earthquake);
    setViewMode("map");
    trackEvent("earthquake_select", {
      earthquake_id: earthquake.id,
      magnitude: earthquake.magnitude,
    });
  }, []);

  const closeDetails = useCallback(() => {
    setSelectedEarthquake(null);
  }, []);

  const handleRetry = useCallback(() => {
    clearEarthquakeCache();
    handleFilterSelect(activeFilter, true);
  }, [activeFilter, handleFilterSelect]);

  const activeFilterLabel =
    DATE_FILTERS.find((f) => f.id === activeFilter)?.label ?? "";

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-3 sm:py-5 flex flex-col min-h-[100dvh]">
      {/* 1. Clean Header */}
      <Navbar
        totalCount={filteredEarthquakes.length}
        loading={loading}
        onRefresh={handleRetry}
      />

      <main className="flex flex-col gap-3.5 flex-1">
        {/* 2. Flat Controls: Time Range + Min Magnitude + Map/List */}
        <FilterTabs
          activeFilter={activeFilter}
          setActiveFilter={handleFilterSelect}
          minMagnitude={minMagnitude}
          setMinMagnitude={handleMagnitudeChange}
          viewMode={viewMode}
          setViewMode={handleViewModeChange}
          loading={loading}
        />

        {/* 3. Main Map / List Workspace (Map stays mounted) */}
        <div className="h-[clamp(400px,62dvh,640px)] relative w-full rounded-xl overflow-hidden border border-border bg-card">
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              viewMode === "map"
                ? "opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
            aria-hidden={viewMode !== "map"}
          >
            <Suspense
              fallback={
                <div
                  className="h-full w-full bg-muted/40 animate-pulse"
                  aria-busy="true"
                />
              }
            >
              <MapComponent
                earthquakes={filteredEarthquakes}
                selectedEarthquake={selectedEarthquake}
                onMarkerClick={handleMarkerClick}
                isDataLoading={loading}
                isVisible={viewMode === "map"}
              />
            </Suspense>

            {/* In-Map Error State Overlay */}
            <AnimatePresence>
              {error && !loading && viewMode === "map" && (
                <motion.div
                  initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="absolute inset-4 z-20 flex items-center justify-center pointer-events-none"
                >
                  <div className="apple-glass p-5 rounded-xl max-w-md text-center pointer-events-auto space-y-3">
                    <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
                      <AlertCircle className="size-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Unable to Load Seismic Data
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {error}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRetry}
                      className="text-xs gap-1.5 min-h-[38px] px-4 tactile-press"
                    >
                      <RefreshCw className="size-3.5" />
                      <span>Try Again</span>
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* In-Map Empty State Overlay */}
            <AnimatePresence>
              {!error &&
                !loading &&
                filteredEarthquakes.length === 0 &&
                viewMode === "map" && (
                  <motion.div
                    initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.96 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-4 z-20 flex items-center justify-center pointer-events-none"
                  >
                    <div className="apple-glass p-5 rounded-xl max-w-sm text-center pointer-events-auto space-y-3">
                      <div className="size-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                        <Calendar className="size-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          No Matching Earthquakes
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          No earthquakes{" "}
                          {minMagnitude > 0 ? `of M ${minMagnitude.toFixed(1)}+ ` : ""}
                          recorded in Nepal for {activeFilterLabel.toLowerCase()}.
                        </p>
                      </div>
                      <div className="flex justify-center flex-wrap gap-2 pt-1">
                        {minMagnitude > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setMinMagnitude(0)}
                            className="text-xs min-h-[38px] px-3.5 tactile-press"
                          >
                            Reset Magnitude
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleFilterSelect("month")}
                          className="text-xs min-h-[38px] px-3.5 tactile-press"
                        >
                          This Month
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleFilterSelect("year")}
                          className="text-xs min-h-[38px] px-3.5 tactile-press"
                        >
                          This Year
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
            </AnimatePresence>

            {/* Floating / Draggable Earthquake Details Sheet */}
            <AnimatePresence>
              {selectedEarthquake && viewMode === "map" && (
                <EarthquakeDetails
                  key={selectedEarthquake.id}
                  earthquake={selectedEarthquake}
                  onClose={closeDetails}
                />
              )}
            </AnimatePresence>
          </div>

          {/* List View Overlay */}
          <AnimatePresence>
            {viewMode === "list" && (
              <motion.div
                key="view-list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: shouldReduceMotion ? 0.01 : 0.18 }}
                className="absolute inset-0 z-10 flex flex-col bg-card p-3 sm:p-4"
              >
                <div className="mb-3 shrink-0 flex items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
                      Recorded Earthquakes
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Select an event to inspect it on the Nepal map
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                    {activeFilterLabel}
                    {minMagnitude > 0 ? ` · M ${minMagnitude.toFixed(1)}+` : ""}
                  </span>
                </div>

                {error && !loading ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
                    <p className="text-sm text-destructive font-medium">{error}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRetry}
                      className="text-xs min-h-[40px] px-4 tactile-press"
                    >
                      <RefreshCw className="size-3.5 mr-1.5" /> Try Again
                    </Button>
                  </div>
                ) : (
                  <EarthquakeList
                    earthquakes={filteredEarthquakes}
                    loading={loading}
                    selectedEarthquakeId={selectedEarthquake?.id}
                    onSelectEarthquake={handleSelectAndFocus}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Compact Mobile Magnitude Legend Strip (desktop legend floats inside map) */}
        <div className="flex sm:hidden items-center justify-between gap-2 px-1 text-[11px] font-medium text-muted-foreground">
          {MAGNITUDE_THRESHOLDS.slice()
            .reverse()
            .map((level) => (
              <span
                key={level.id}
                className="inline-flex items-center gap-1.5 tabular-nums"
              >
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{ background: level.markerBg }}
                />
                <span>{level.rangeLabel}</span>
              </span>
            ))}
        </div>

        {/* 4. Unified Seismic Summary Strip */}
        <StatisticsCards
          earthquakes={filteredEarthquakes}
          loading={loading}
          onSelectEarthquake={handleSelectAndFocus}
        />
      </main>

      {/* 5. Minimal Footer */}
      <Footer />
    </div>
  );
}
