import { Skeleton } from "@/components/ui/skeleton";
import { Earthquake } from "@/types/earthquake";
import { getMagnitudeInfo } from "@/lib/earthquake-utils";
import { ArrowUpRight } from "lucide-react";

interface StatisticsCardsProps {
  earthquakes: Earthquake[];
  loading: boolean;
  onSelectEarthquake?: (earthquake: Earthquake) => void;
}

export default function StatisticsCards({
  earthquakes,
  loading,
  onSelectEarthquake,
}: StatisticsCardsProps) {
  const strongestEarthquake =
    earthquakes.length > 0
      ? earthquakes.reduce((best, current) =>
          current.magnitude > best.magnitude ? current : best
        )
      : null;

  const maxMagInfo = strongestEarthquake
    ? getMagnitudeInfo(strongestEarthquake.magnitude)
    : null;

  const latestEarthquake =
    earthquakes.length > 0
      ? earthquakes.reduce((latest, current) =>
          current.time > latest.time ? current : latest
        )
      : null;

  const avgDepth =
    earthquakes.length > 0
      ? (
          earthquakes.reduce((sum, eq) => sum + eq.coordinates[2], 0) /
          earthquakes.length
        ).toFixed(1)
      : null;

  return (
    <section
      aria-label="Seismic summary metrics"
      className="bg-card rounded-xl border border-border overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-border"
    >
      {/* 1. Recorded Events */}
      <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          Events Recorded
        </span>
        {loading ? (
          <div className="space-y-1.5">
            <Skeleton className="h-7 w-14" />
            <Skeleton className="h-3 w-24" />
          </div>
        ) : (
          <div>
            <div className="text-2xl font-semibold tracking-[-0.025em] text-foreground leading-none tabular-nums">
              {earthquakes.length}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Matching active filters
            </p>
          </div>
        )}
      </div>

      {/* 2. Strongest Event (clickable to focus on map) */}
      <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          Strongest Event
        </span>
        {loading ? (
          <div className="space-y-1.5">
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        ) : strongestEarthquake ? (
          <button
            type="button"
            onClick={() => onSelectEarthquake?.(strongestEarthquake)}
            className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md -m-1 p-1 transition-colors hover:bg-muted/50"
          >
            <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 leading-none">
              <span className="text-2xl font-semibold tracking-[-0.025em] text-foreground tabular-nums">
                M {strongestEarthquake.magnitude.toFixed(1)}
              </span>
              <span className={`text-[11px] font-semibold ${maxMagInfo?.textClass}`}>
                {maxMagInfo?.label}
              </span>
              <ArrowUpRight
                className="size-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity ml-auto shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="text-[11px] text-muted-foreground truncate mt-1">
              {strongestEarthquake.place}
            </p>
          </button>
        ) : (
          <div>
            <div className="text-2xl font-semibold text-muted-foreground leading-none">
              —
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              No events in window
            </p>
          </div>
        )}
      </div>

      {/* 3. Most Recent Event (clickable to focus on map) */}
      <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          Latest Activity
        </span>
        {loading ? (
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-3 w-32" />
          </div>
        ) : latestEarthquake ? (
          <button
            type="button"
            onClick={() => onSelectEarthquake?.(latestEarthquake)}
            className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md -m-1 p-1 transition-colors hover:bg-muted/50"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-sm sm:text-[15px] font-semibold text-foreground truncate leading-snug tabular-nums">
                {new Date(latestEarthquake.time).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}{" "}
                ·{" "}
                {new Date(latestEarthquake.time).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <ArrowUpRight
                className="size-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="text-[11px] text-muted-foreground truncate mt-1">
              {latestEarthquake.place}
            </p>
          </button>
        ) : (
          <div>
            <div className="text-2xl font-semibold text-muted-foreground leading-none">
              —
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              No recent activity
            </p>
          </div>
        )}
      </div>

      {/* 4. Average Focal Depth */}
      <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          Mean Focal Depth
        </span>
        {loading ? (
          <div className="space-y-1.5">
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-24" />
          </div>
        ) : avgDepth !== null ? (
          <div>
            <div className="text-2xl font-semibold tracking-[-0.025em] text-foreground leading-none tabular-nums">
              {avgDepth}{" "}
              <span className="text-xs font-normal text-muted-foreground">km</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Average hypocenter depth
            </p>
          </div>
        ) : (
          <div>
            <div className="text-2xl font-semibold text-muted-foreground leading-none">
              —
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              No depth data
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
