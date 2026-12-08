import { Earthquake } from "@/types/earthquake";
import { getMagnitudeInfo } from "@/lib/earthquake-utils";

export function createPopupContent(
  earthquake: Earthquake,
  onViewDetails: () => void
): HTMLElement {
  const popupContent = document.createElement("div");
  popupContent.className =
    "earthquake-popup p-3.5 space-y-2 text-foreground min-w-[220px]";

  const magInfo = getMagnitudeInfo(earthquake.magnitude);
  const formattedDate = new Date(earthquake.time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Header row
  const header = document.createElement("div");
  header.className =
    "flex items-center justify-between gap-2 border-b border-border/60 pb-2";

  const badge = document.createElement("span");
  badge.className = `inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${magInfo.badgeClass}`;
  badge.textContent = `M ${earthquake.magnitude.toFixed(1)} · ${magInfo.label}`;

  const dateEl = document.createElement("span");
  dateEl.className = "text-[11px] text-muted-foreground tabular-nums";
  dateEl.textContent = formattedDate;

  header.append(badge, dateEl);

  // Location & depth
  const body = document.createElement("div");
  body.className = "space-y-1";

  const placeEl = document.createElement("div");
  placeEl.className =
    "text-xs font-semibold text-foreground leading-snug line-clamp-2";
  placeEl.textContent = earthquake.place;

  const depthRow = document.createElement("div");
  depthRow.className =
    "text-[11px] text-muted-foreground flex justify-between gap-2";

  const depthLabel = document.createElement("span");
  depthLabel.textContent = "Focal Depth";

  const depthVal = document.createElement("span");
  depthVal.className = "font-medium text-foreground tabular-nums";
  depthVal.textContent = `${earthquake.coordinates[2].toFixed(1)} km`;

  depthRow.append(depthLabel, depthVal);
  body.append(placeEl, depthRow);

  popupContent.append(header, body);

  if (earthquake.tsunami > 0) {
    const alertEl = document.createElement("div");
    alertEl.className =
      "text-[11px] px-2 py-1 bg-mag-severe-bg text-mag-severe-foreground rounded-md border border-mag-severe-border font-medium";
    alertEl.textContent = "Tsunami advisory issued";
    popupContent.appendChild(alertEl);
  }

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className =
    "w-full mt-1.5 py-1.5 px-2.5 bg-primary text-primary-foreground text-xs font-medium rounded-lg hover:bg-primary/90 transition-colors text-center cursor-pointer shadow-2xs tactile-press";
  btn.textContent = "Inspect Details";
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    onViewDetails();
  });

  popupContent.appendChild(btn);
  return popupContent;
}
