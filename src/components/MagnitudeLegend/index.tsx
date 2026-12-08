import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MAGNITUDE_THRESHOLDS } from "@/config/magnitude-thresholds";
import { Info } from "lucide-react";
import { IoWarning } from "react-icons/io5";
import { RiPulseFill } from "react-icons/ri";
import { MdSensors } from "react-icons/md";
import { FaWaveSquare } from "react-icons/fa6";

export default function MagnitudeLegend() {
  const getIcon = (id: string) => {
    switch (id) {
      case "severe":
        return <IoWarning className="size-3.5" />;
      case "strong":
        return <RiPulseFill className="size-3.5" />;
      case "moderate":
        return <MdSensors className="size-3.5" />;
      default:
        return <FaWaveSquare className="size-3" />;
    }
  };

  return (
    <Card className="bg-card border border-border shadow-2xs rounded-2xl overflow-hidden">
      <CardHeader className="p-3.5 pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-xs font-semibold tracking-[-0.01em] text-foreground flex items-center gap-1.5">
          <Info className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>Magnitude Scale</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3.5 pt-0">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MAGNITUDE_THRESHOLDS.map((level) => (
            <div
              key={level.id}
              className="flex items-center gap-2.5 p-2 rounded-xl border border-border/60 bg-muted/30"
            >
              <div
                className="size-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-2xs"
                style={{ background: level.markerBg }}
                aria-hidden="true"
              >
                {getIcon(level.id)}
              </div>
              <div className="min-w-0">
                <Badge
                  variant={level.badgeVariant}
                  size="sm"
                  className="px-1.5 py-0 text-[10px] font-bold tabular-nums"
                >
                  {level.rangeLabel}
                </Badge>
                <p className="text-[11px] text-muted-foreground font-medium truncate mt-0.5">
                  {level.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
