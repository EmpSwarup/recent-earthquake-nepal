import type { FeatureCollection, LineString, Point } from "geojson";

/**
 * Major population centers across Nepal's 7 provinces for cartographic orientation.
 */
export const NEPAL_CITIES_GEOJSON: FeatureCollection<Point> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Kathmandu", capital: true },
      geometry: { type: "Point", coordinates: [85.324, 27.7172] },
    },
    {
      type: "Feature",
      properties: { name: "Pokhara", capital: false },
      geometry: { type: "Point", coordinates: [83.9856, 28.2096] },
    },
    {
      type: "Feature",
      properties: { name: "Biratnagar", capital: false },
      geometry: { type: "Point", coordinates: [87.2718, 26.4525] },
    },
    {
      type: "Feature",
      properties: { name: "Bharatpur", capital: false },
      geometry: { type: "Point", coordinates: [84.4297, 27.6833] },
    },
    {
      type: "Feature",
      properties: { name: "Birgunj", capital: false },
      geometry: { type: "Point", coordinates: [84.8777, 27.0104] },
    },
    {
      type: "Feature",
      properties: { name: "Janakpur", capital: false },
      geometry: { type: "Point", coordinates: [85.9244, 26.7288] },
    },
    {
      type: "Feature",
      properties: { name: "Butwal", capital: false },
      geometry: { type: "Point", coordinates: [83.4484, 27.7006] },
    },
    {
      type: "Feature",
      properties: { name: "Nepalgunj", capital: false },
      geometry: { type: "Point", coordinates: [81.6167, 28.05] },
    },
    {
      type: "Feature",
      properties: { name: "Dhangadhi", capital: false },
      geometry: { type: "Point", coordinates: [80.5898, 28.6852] },
    },
    {
      type: "Feature",
      properties: { name: "Birendranagar", capital: false },
      geometry: { type: "Point", coordinates: [81.6335, 28.5974] },
    },
    {
      type: "Feature",
      properties: { name: "Dharan", capital: false },
      geometry: { type: "Point", coordinates: [87.2846, 26.8065] },
    },
    {
      type: "Feature",
      properties: { name: "Hetauda", capital: false },
      geometry: { type: "Point", coordinates: [85.0322, 27.4284] },
    },
  ],
};

/**
 * Simplified Himalayan tectonic arcs across Nepal:
 * - Main Frontal Thrust (MFT) along the southern Siwalik / Terai foothills
 * - Main Central Thrust (MCT) along the High Himalayan seismic belt
 */
export const NEPAL_FAULTS_GEOJSON: FeatureCollection<LineString> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Main Central Thrust (MCT)" },
      geometry: {
        type: "LineString",
        coordinates: [
          [80.45, 29.85],
          [81.35, 29.45],
          [82.35, 29.05],
          [83.45, 28.62],
          [84.55, 28.28],
          [85.65, 27.95],
          [86.75, 27.68],
          [87.85, 27.45],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Main Frontal Thrust (MFT)" },
      geometry: {
        type: "LineString",
        coordinates: [
          [80.18, 28.95],
          [81.1, 28.55],
          [82.15, 28.08],
          [83.25, 27.72],
          [84.4, 27.42],
          [85.55, 27.12],
          [86.75, 26.85],
          [87.95, 26.68],
        ],
      },
    },
  ],
};
