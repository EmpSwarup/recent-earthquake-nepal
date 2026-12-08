import { Earthquake } from "@/types/earthquake";
import { getMagnitudeThreshold } from "@/config/magnitude-thresholds";

/**
 * Returns a styled, accessible HTML element for the custom MapLibre earthquake marker.
 * Root container stays untouched by CSS transform/transition so MapLibre's per-frame
 * translate(x, y) positioning stays pixel-locked during pan and zoom.
 */
export function createEarthquakeMarkerElement(earthquake: Earthquake): HTMLElement {
  const threshold = getMagnitudeThreshold(earthquake.magnitude);

  const container = document.createElement("div");
  container.className = "custom-quake-marker-wrapper cursor-pointer";
  container.setAttribute("role", "button");
  container.setAttribute("tabindex", "0");
  container.setAttribute(
    "aria-label",
    `Magnitude ${earthquake.magnitude.toFixed(1)} earthquake, ${earthquake.place}`
  );
  container.setAttribute("data-id", earthquake.id);
  container.setAttribute("data-magnitude", earthquake.magnitude.toFixed(1));

  const visualSize = Math.max(
    28,
    Math.min(
      46,
      Math.round(threshold.baseSize + (earthquake.magnitude - threshold.min) * 2.2)
    )
  );
  const hitSize = Math.max(44, visualSize);

  container.style.width = `${hitSize}px`;
  container.style.height = `${hitSize}px`;
  container.style.display = "flex";
  container.style.alignItems = "center";
  container.style.justifyContent = "center";

  // Inner animated layer (safe for opacity/scale without fighting MapLibre translate)
  const inner = document.createElement("div");
  inner.className =
    "custom-quake-marker-inner relative flex items-center justify-center";
  inner.style.width = `${visualSize}px`;
  inner.style.height = `${visualSize}px`;

  if (threshold.pulse) {
    const pulseRing = document.createElement("div");
    pulseRing.className = "absolute inset-0 rounded-full animate-ping opacity-50";
    pulseRing.style.backgroundColor = threshold.glowColor;
    pulseRing.style.pointerEvents = "none";
    inner.appendChild(pulseRing);
  }

  const markerBody = document.createElement("div");
  markerBody.className =
    "custom-quake-marker-body relative rounded-full flex items-center justify-center";
  markerBody.style.width = "100%";
  markerBody.style.height = "100%";
  markerBody.style.background = threshold.markerBg;
  markerBody.style.border = `2px solid ${threshold.markerBorder}`;
  markerBody.style.boxShadow = `0 3px 10px ${threshold.glowColor}, 0 1px 3px rgba(24, 24, 27, 0.22)`;
  markerBody.style.color = "#ffffff";

  const label = document.createElement("span");
  label.className = "font-bold tracking-tight leading-none tabular-nums";
  label.style.fontSize = visualSize >= 36 ? "12px" : "11px";
  label.textContent = earthquake.magnitude.toFixed(1);

  markerBody.appendChild(label);
  inner.appendChild(markerBody);
  container.appendChild(inner);
  return container;
}
