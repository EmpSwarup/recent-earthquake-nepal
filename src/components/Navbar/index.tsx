import {
  LiveRadarIcon,
  RefreshAnimatedIcon,
  SeismicWaveIcon,
} from "@/components/icons/AnimatedIcons";
import { Button } from "@/components/ui/button";

interface NavbarProps {
  totalCount?: number;
  loading?: boolean;
  onRefresh?: () => void;
}

export default function Navbar({ totalCount, loading, onRefresh }: NavbarProps) {
  return (
    <header className="w-full pb-4 pt-1 border-b border-border mb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <SeismicWaveIcon className="size-6 text-primary shrink-0" />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-[22px] font-semibold tracking-[-0.025em] leading-tight text-foreground">
              Nepal Seismic Monitor
            </h1>
            <p className="text-xs sm:text-[13px] text-muted-foreground leading-snug">
              Live USGS earthquake map for Nepal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
          >
            <LiveRadarIcon className="size-4 text-emerald-600 shrink-0" />
            <span>USGS Live</span>
            {typeof totalCount === "number" && !loading && (
              <>
                <span className="text-border" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-foreground tabular-nums">
                  {totalCount} {totalCount === 1 ? "event" : "events"}
                </span>
              </>
            )}
          </div>

          {onRefresh && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh seismic telemetry"
              className="h-9 px-3 rounded-lg text-xs font-medium gap-1.5 tactile-press shrink-0"
            >
              <RefreshAnimatedIcon className="size-3.5 text-primary" active={loading} />
              <span>Refresh</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
