import { useEffect } from "react";
import { CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Earthquake } from "@/types/earthquake";
import { getMagnitudeInfo } from "@/lib/earthquake-utils";
import {
  X,
  MapPin,
  Clock,
  Compass,
  ArrowDownToLine,
  AlertTriangle,
  Users,
  ExternalLink,
  Activity,
} from "lucide-react";
import { motion, useReducedMotion, type PanInfo } from "framer-motion";

interface EarthquakeDetailsProps {
  earthquake: Earthquake;
  onClose: () => void;
}

// Apple WWDC "Designing Fluid Interfaces" exponential-decay momentum projection
function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.992): number {
  return (velocityPxPerSec / 1000) * (decelerationRate / (1 - decelerationRate));
}

export default function EarthquakeDetails({
  earthquake,
  onClose,
}: EarthquakeDetailsProps) {
  const shouldReduceMotion = useReducedMotion();
  const magInfo = getMagnitudeInfo(earthquake.magnitude);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const projectedY = info.offset.y + projectMomentum(info.velocity.y);
    if (info.offset.y > 90 || projectedY > 120) {
      onClose();
    }
  };

  const formattedDate = new Date(earthquake.time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const formattedTime = new Date(earthquake.time).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <motion.aside
      role="dialog"
      aria-label={`Earthquake details: Magnitude ${earthquake.magnitude.toFixed(1)}, ${earthquake.place}`}
      initial={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 28, scale: 0.98 }
      }
      animate={
        shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
      }
      exit={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 28, scale: 0.98 }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0.16 }
          : { type: "spring", bounce: 0, duration: 0.34 }
      }
      drag={shouldReduceMotion ? false : "y"}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.14, bottom: 0.65 }}
      onDragEnd={handleDragEnd}
      className="absolute bottom-3 left-3 right-3 sm:left-auto sm:bottom-4 sm:right-4 sm:w-[376px] max-h-[calc(100%-24px)] z-20 pointer-events-auto"
    >
      <div className="apple-glass rounded-2xl overflow-hidden flex flex-col max-h-full">
        {/* Mobile Swipe Grab Handle */}
        <div
          className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        >
          <div className="w-9 h-1 rounded-full bg-muted-foreground/30" />
        </div>

        <div className="overflow-y-auto custom-scrollbar">
          <CardHeader className="p-4 pb-3 pt-2 sm:pt-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant={magInfo.severity}
                  size="lg"
                  className="font-bold text-sm tabular-nums"
                >
                  <Activity className="size-3.5" />
                  M {earthquake.magnitude.toFixed(1)}
                </Badge>
                <Badge
                  variant="outline"
                  className="text-xs capitalize font-medium bg-card/60"
                >
                  {magInfo.label}
                </Badge>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="size-9 rounded-full text-muted-foreground hover:text-foreground -mt-1 -mr-1 tactile-press shrink-0"
                aria-label="Close earthquake details"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="mt-2.5 flex items-start gap-1.5 text-foreground">
              <MapPin className="size-4 text-muted-foreground shrink-0 mt-0.5" />
              <span className="text-sm font-semibold leading-snug line-clamp-2">
                {earthquake.place}
              </span>
            </div>
          </CardHeader>

          <CardContent className="p-4 pt-0 space-y-3">
            {/* Key metrics grid */}
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-muted/50 border border-border/60 text-xs">
              <div className="space-y-0.5">
                <span className="text-muted-foreground flex items-center gap-1">
                  <ArrowDownToLine className="size-3 shrink-0" /> Focal Depth
                </span>
                <p className="font-semibold text-foreground text-sm tabular-nums">
                  {earthquake.coordinates[2].toFixed(1)} km
                </p>
              </div>

              <div className="space-y-0.5 min-w-0">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Compass className="size-3 shrink-0" /> Coordinates
                </span>
                <p className="font-medium text-foreground truncate tabular-nums">
                  {earthquake.coordinates[1].toFixed(2)}°N,{" "}
                  {earthquake.coordinates[0].toFixed(2)}°E
                </p>
              </div>
            </div>

            {/* Time & Reports */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2 py-1.5 border-b border-border/50">
                <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                  <Clock className="size-3.5" /> Date & Time
                </span>
                <span className="font-medium text-foreground text-right tabular-nums">
                  {formattedDate} · {formattedTime}
                </span>
              </div>

              {earthquake.felt !== null &&
                earthquake.felt !== undefined &&
                earthquake.felt > 0 && (
                  <div className="flex items-center justify-between gap-2 py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                      <Users className="size-3.5" /> Felt Reports
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {earthquake.felt}{" "}
                      {earthquake.felt === 1 ? "report" : "reports"}
                    </span>
                  </div>
                )}
            </div>

            {/* Tsunami Alert notification if triggered */}
            {earthquake.tsunami > 0 && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-mag-severe-bg text-mag-severe-foreground border border-mag-severe-border text-xs font-medium">
                <AlertTriangle className="size-4 shrink-0 text-mag-severe" />
                <span>Tsunami advisory recorded for this event</span>
              </div>
            )}

            {/* USGS Link */}
            {earthquake.url && (
              <div className="pt-0.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-center text-xs min-h-[40px] font-medium gap-1.5 rounded-xl tactile-press"
                  asChild
                >
                  <a
                    href={earthquake.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>View Full USGS Event Report</span>
                    <ExternalLink className="size-3.5 text-muted-foreground" />
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </div>
      </div>
    </motion.aside>
  );
}
