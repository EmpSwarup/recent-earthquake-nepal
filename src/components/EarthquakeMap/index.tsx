import { useEffect, useState, useCallback } from "react";
import { AlertCircle, Calendar, RefreshCw } from "lucide-react";
import MapComponent from "../MapComponent";
import FilterTabs from "../FilterTabs";
import StatisticsCards from "../StatisticsCards";
import EarthquakeList from "../EarthquakeList";
import MagnitudeLegend from "../MagnitudeLegend";
import Footer from "../Footer";
import Navbar from "../Navbar";
import EarthquakeDetails from "../EarthquakeDetails";
import { Button } from "@/components/ui/button";
import { Earthquake, DATE_FILTERS } from "@/types/earthquake";
import {
  fetchEarthquakesForRange,
  getCachedEarthquakesForRange,
  resolveDefaultTimeRange,
  clearEarthquakeCache,
} from "@/services/earthquake-api";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

export default function EarthquakeMap() {
  const [earthquakes, setEarthquakes] = useState<Earthquake[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("day");
  const [selectedEarthquake, setSelectedEarthquake] =
    useState<Earthquake | null>(null);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");

  const shouldReduceMotion = useReducedMotion();

  // 1. Initial Smart Resolution on Mount
  useEffect(() => {
    let isCancelled = false;

    async function initialize() {
      setLoading(true);
      setError(null);

      try {
        const { resolvedFilter, data } = await resolveDefaultTimeRange();

        if (!isCancelled) {
          setActiveFilter(resolvedFilter);
          setEarthquakes(data);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          console.error("Initial range resolution failed:", err);
          setError(
            "Unable to connect to USGS telemetry feed. Please verify your connection."
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      isCancelled = true;
    };
  }, []);

  // 2. Direct manual tab filter selection
  const handleFilterSelect = useCallback(
    async (newFilterId: string, bypassCache = false) => {
      setActiveFilter(newFilterId);
      setError(null);

      // Fast synchronous path if already in session cache
      const cached = getCachedEarthquakesForRange(newFilterId);
      if (cached && !bypassCache) {
        setEarthquakes(cached);
        setLoading(false);
        setSelectedEarthquake((prev) =>
          prev && cached.some((eq) => eq.id === prev.id) ? prev : null
        );
        return;
      }

      setLoading(true);
      try {
        const data = await fetchEarthquakesForRange(newFilterId, {
          bypassCache,
        });
        setEarthquakes(data);

        setSelectedEarthquake((prev) =>
          prev && data.some((eq) => eq.id === prev.id) ? prev : null
        );
      } catch (err: unknown) {
        console.error(`Failed to fetch earthquakes for ${newFilterId}:`, err);
        setError(
          "Failed to retrieve data for the selected period. Please try again."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleMarkerClick = useCallback((earthquake: Earthquake) => {
    setSelectedEarthquake(earthquake);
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
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col min-h-[100dvh]">
      {/* 1. Header / Navbar */}
      <Navbar
        totalCount={earthquakes.length}
        loading={loading}
        onRefresh={handleRetry}
      />

      <main className="flex flex-col gap-4 flex-1">
        {/* 2. Unified Controls: Time Range + View Switcher */}
        <div className="space-y-2">
          <FilterTabs
            activeFilter={activeFilter}
            setActiveFilter={handleFilterSelect}
            viewMode={viewMode}
            setViewMode={setViewMode}
            loading={loading}
          />

          <div
            className="flex items-center justify-between px-1 text-xs text-muted-foreground font-medium"
            aria-live="polite"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Calendar className="size-3.5 text-primary shrink-0" />
              <span className="truncate">
                Showing{" "}
                <strong className="text-foreground font-semibold">
                  {activeFilterLabel}
                </strong>
                {!loading && !error && (
                  <span className="tabular-nums">
                    {" "}
                    · {earthquakes.length}{" "}
                    {earthquakes.length === 1 ? "earthquake" : "earthquakes"}
                  </span>
                )}
              </span>
            </div>
            {loading && (
              <span className="text-xs text-muted-foreground shrink-0">
                Updating…
              </span>
            )}
          </div>
        </div>

        {/* 3. Main Content: Map stays mounted underneath to avoid WebGL context churn */}
        <div className="h-[clamp(360px,56dvh,600px)] relative w-full rounded-2xl overflow-hidden border border-border shadow-xs bg-card">
          {/* Persistent Map Layer */}
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              viewMode === "map"
                ? "opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
            aria-hidden={viewMode !== "map"}
          >
            <MapComponent
              earthquakes={earthquakes}
              selectedEarthquake={selectedEarthquake}
              onMarkerClick={handleMarkerClick}
              isDataLoading={loading}
              isVisible={viewMode === "map"}
            />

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
                  <div className="apple-glass p-5 rounded-2xl max-w-md text-center pointer-events-auto space-y-3">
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
              {!error && !loading && earthquakes.length === 0 && viewMode === "map" && (
                <motion.div
                  initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="absolute inset-4 z-20 flex items-center justify-center pointer-events-none"
                >
                  <div className="apple-glass p-5 rounded-2xl max-w-sm text-center pointer-events-auto space-y-3">
                    <div className="size-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                      <Calendar className="size-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        No Earthquakes Recorded
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        No seismic activity was detected in the Nepal region for{" "}
                        {activeFilterLabel.toLowerCase()}.
                      </p>
                    </div>
                    <div className="flex justify-center gap-2 pt-1">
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
                <div className="mb-3 shrink-0">
                  <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
                    Recorded Earthquakes
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Select any event to focus and inspect it on the map
                  </p>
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
                    earthquakes={earthquakes}
                    loading={loading}
                    selectedEarthquakeId={selectedEarthquake?.id}
                    onSelectEarthquake={(eq) => {
                      setSelectedEarthquake(eq);
                      setViewMode("map");
                    }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 4. Magnitude Scale Legend */}
        <MagnitudeLegend />

        {/* 5. Statistics & Telemetry Cards */}
        <section aria-labelledby="metrics-heading" className="mt-1">
          <div className="mb-2.5 flex items-center justify-between px-0.5">
            <h2
              id="metrics-heading"
              className="text-sm font-semibold tracking-[-0.015em] text-foreground"
            >
              Regional Seismic Metrics
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {loading
                ? "Calculating…"
                : `${earthquakes.length} ${
                    earthquakes.length === 1 ? "event" : "events"
                  } analyzed`}
            </span>
          </div>
          <StatisticsCards earthquakes={earthquakes} loading={loading} />
        </section>
      </main>

      {/* 6. Footer */}
      <Footer />
    </div>
  );
}
