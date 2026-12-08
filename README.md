# Nepal Seismic Monitor

Real-time earthquake tracker for Nepal using live USGS seismic telemetry, rendered on a Nepal-focused interactive map.

Live demo: https://recent-earthquake.swarupsapkota.com.np/

## Features

- Nepal-bounded interactive map with strict pan/zoom limits, outside-border mask, and 7-province region overlay
- Severity-scaled earthquake markers with hover popups (desktop) and swipe-to-dismiss details sheet (mobile)
- Time-range filtering (Past Day, This Week, This Month, This Year) with in-session caching
- Map and List view modes synced to the same selection
- Regional metrics: total events, strongest magnitude, latest activity, and average focal depth
- Automatic light/dark mode and reduced-motion support

## Tech Stack

- React 19, TypeScript, Vite
- MapLibre GL (MapTiler tiles with OpenStreetMap fallback)
- Tailwind CSS v4, Framer Motion, Lucide Icons
- USGS Earthquake Hazards Program API

## Setup

```bash
git clone https://github.com/EmpSwarup/recent-earthquake-nepal.git
cd recent-earthquake-nepal
npm install
```

Create a `.env` file in the project root (optional—falls back to OpenStreetMap raster tiles if omitted):

```env
VITE_MAPTILER_API_KEY=your_maptiler_api_key
```

Run locally:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

## Data Source

Earthquake events are fetched from the USGS FDSN Event Web Service bounded to Nepal (`26.3°N–30.5°N`, `80.0°E–88.3°E`):

```text
https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=<ISO_DATE>&minlatitude=26.3&maxlatitude=30.5&minlongitude=80.0&maxlongitude=88.3
```

Administrative boundaries are derived from geoBoundaries / Survey Department of Nepal.

## License

MIT
