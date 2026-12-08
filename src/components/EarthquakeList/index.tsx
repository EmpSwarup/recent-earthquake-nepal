import { Earthquake } from "@/types/earthquake";
import { getMagnitudeInfo } from "@/lib/earthquake-utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, ArrowDownToLine, MapPin, Radio, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

interface EarthquakeListProps {
  earthquakes: Earthquake[];
  loading: boolean;
  selectedEarthquakeId?: string | null;
  onSelectEarthquake: (earthquake: Earthquake) => void;
}

export default function EarthquakeList({
  earthquakes,
  loading,
  selectedEarthquakeId,
  onSelectEarthquake,
}: EarthquakeListProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading-skeletons"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="space-y-2 overflow-y-auto custom-scrollbar pr-1"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="p-3 rounded-xl border border-border bg-card shadow-2xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Skeleton className="size-11 rounded-xl shrink-0" />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
                <Skeleton className="h-5 w-14 rounded-full shrink-0" />
              </div>
            ))}
          </motion.div>
        ) : earthquakes.length === 0 ? (
          <motion.div
            key="empty-state"
            initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.98 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col items-center justify-center p-6 rounded-xl border border-dashed border-border bg-muted/20 text-center space-y-2"
          >
            <div className="size-11 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <Radio className="size-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              No seismic events recorded
            </p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
              No earthquakes were detected in Nepal and surrounding regions for
              this time range.
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="earthquake-items"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="space-y-2 flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1"
          >
            {earthquakes.map((eq, index) => {
              const magInfo = getMagnitudeInfo(eq.magnitude);
              const isSelected = selectedEarthquakeId === eq.id;

              return (
                <motion.button
                  key={eq.id}
                  type="button"
                  onClick={() => onSelectEarthquake(eq)}
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, y: 6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.2,
                    delay: shouldReduceMotion
                      ? 0
                      : Math.min(index * 0.025, 0.2),
                    ease: [0.25, 1, 0.5, 1],
                  }}
                  className={cn(
                    "w-full text-left p-3 min-h-[60px] rounded-xl border transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer tactile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                    isSelected
                      ? "border-primary bg-primary/5 shadow-2xs ring-1 ring-primary"
                      : "border-border bg-card hover:bg-accent/50"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={cn(
                        "size-11 rounded-xl flex flex-col items-center justify-center font-bold shrink-0 border tabular-nums",
                        magInfo.bgClass,
                        magInfo.borderClass,
                        magInfo.textClass
                      )}
                    >
                      <span className="text-[10px] uppercase font-medium tracking-tight opacity-85">
                        Mag
                      </span>
                      <span className="text-xs leading-none">
                        {eq.magnitude.toFixed(1)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-foreground">
                        <MapPin className="size-3 text-muted-foreground shrink-0" />
                        <span className="truncate">{eq.place}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1 tabular-nums">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3 shrink-0" />
                          {new Date(eq.time).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <ArrowDownToLine className="size-3 shrink-0" />
                          {eq.coordinates[2].toFixed(1)} km
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge
                      variant={magInfo.severity}
                      size="sm"
                      className="hidden min-[380px]:inline-flex font-medium"
                    >
                      {magInfo.label}
                    </Badge>
                    <ChevronRight
                      className="size-4 text-muted-foreground/70 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
