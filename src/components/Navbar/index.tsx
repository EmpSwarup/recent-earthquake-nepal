import { Activity, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface NavbarProps {
  totalCount?: number;
  loading?: boolean;
  onRefresh?: () => void;
}

export default function Navbar({ totalCount, loading, onRefresh }: NavbarProps) {
  return (
    <header className="w-full pb-4 pt-1 border-b border-border/60 mb-4 sm:mb-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="size-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-sm shrink-0"
            aria-hidden="true"
          >
            <Activity className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-bold tracking-[-0.025em] leading-tight text-foreground">
                Nepal Seismic Monitor
              </h1>
              <Badge
                variant="outline"
                className="text-[11px] font-medium border-primary/20 bg-primary/5 text-primary"
              >
                Himalayan Belt
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 leading-snug">
              Real-time USGS earthquake telemetry across Nepal and surrounding regions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 px-3 min-h-[36px] rounded-full bg-card border border-border text-xs font-medium text-muted-foreground shadow-2xs"
          >
            <span className="relative flex size-2 shrink-0" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
            </span>
            <span>Live Feed</span>
            {typeof totalCount === "number" && !loading && (
              <>
                <span className="text-border" aria-hidden="true">
                  •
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
              size="icon"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh seismic telemetry"
              title="Refresh seismic telemetry"
              className="size-9 rounded-full tactile-press shrink-0"
            >
              <RefreshCw
                className={`size-3.5 ${loading ? "animate-spin text-primary" : ""}`}
              />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
