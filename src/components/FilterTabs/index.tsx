import { Loader2, List, Map as MapIcon } from "lucide-react";
import { DATE_FILTERS } from "@/types/earthquake";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const MAGNITUDE_FILTERS = [
  { value: 0, label: "All M" },
  { value: 3, label: "3.0+" },
  { value: 4, label: "4.0+" },
  { value: 5, label: "5.0+" },
] as const;

interface FilterTabsProps {
  activeFilter: string;
  setActiveFilter: (filter: string) => void;
  minMagnitude: number;
  setMinMagnitude: (mag: number) => void;
  viewMode: "map" | "list";
  setViewMode: (mode: "map" | "list") => void;
  loading: boolean;
}

const SPRING_SEGMENT = {
  type: "spring" as const,
  bounce: 0,
  duration: 0.3,
};

export default function FilterTabs({
  activeFilter,
  setActiveFilter,
  minMagnitude,
  setMinMagnitude,
  viewMode,
  setViewMode,
  loading,
}: FilterTabsProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
      {/* Left: Time Range Segmented Control */}
      <LayoutGroup id="time-range-filter">
        <div
          role="tablist"
          aria-label="Time range filter"
          className="grid grid-cols-4 bg-muted p-1 rounded-xl border border-border/80 lg:w-auto"
        >
          {DATE_FILTERS.map((filter) => {
            const isActive = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(filter.id)}
                className={cn(
                  "relative inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[34px] px-2 sm:px-3.5 rounded-lg text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 tactile-press",
                  isActive
                    ? "text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeFilterPill"
                    layoutDependency={activeFilter}
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SEGMENT}
                    className="absolute inset-0 rounded-lg bg-card shadow-2xs border border-border/70"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {loading && isActive && (
                    <Loader2 className="size-3.5 animate-spin text-primary shrink-0" />
                  )}
                  <span className="sm:hidden">{filter.shortLabel}</span>
                  <span className="hidden sm:inline">{filter.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Right: Magnitude Filter + Map/List Switcher */}
      <div className="flex items-center justify-between sm:justify-end gap-2">
        <LayoutGroup id="magnitude-filter">
          <div
            role="group"
            aria-label="Minimum magnitude filter"
            className="grid grid-cols-4 bg-muted p-1 rounded-xl border border-border/80 flex-1 sm:flex-initial"
          >
            {MAGNITUDE_FILTERS.map((opt) => {
              const isActive = minMagnitude === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setMinMagnitude(opt.value)}
                  className={cn(
                    "relative inline-flex items-center justify-center min-h-[38px] sm:min-h-[34px] px-2 sm:px-2.5 rounded-lg text-xs font-medium whitespace-nowrap tabular-nums cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 tactile-press",
                    isActive
                      ? "text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeMagPill"
                      layoutDependency={minMagnitude}
                      transition={shouldReduceMotion ? { duration: 0 } : SPRING_SEGMENT}
                      className="absolute inset-0 rounded-lg bg-card shadow-2xs border border-border/70"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        <LayoutGroup id="view-mode-switch">
          <div
            role="group"
            aria-label="View mode"
            className="grid grid-cols-2 bg-muted p-1 rounded-xl border border-border/80 shrink-0"
          >
            {(
              [
                { id: "map", label: "Map", Icon: MapIcon },
                { id: "list", label: "List", Icon: List },
              ] as const
            ).map(({ id, label, Icon }) => {
              const isActive = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setViewMode(id)}
                  className={cn(
                    "relative inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[34px] px-3 rounded-lg text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 tactile-press",
                    isActive
                      ? "text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeViewPill"
                      layoutDependency={viewMode}
                      transition={shouldReduceMotion ? { duration: 0 } : SPRING_SEGMENT}
                      className="absolute inset-0 rounded-lg bg-card shadow-2xs border border-border/70"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon className="size-3.5 shrink-0" />
                    <span>{label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>
    </div>
  );
}
