import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { getMagnitudeThreshold } from "../config/magnitude-thresholds.ts";
import {
  CACHE_TTL_MS,
  clearEarthquakeCache,
  getCachedEarthquakesForRange,
  isInsideNepal,
  resolveDefaultTimeRange,
} from "./earthquake-api.ts";

const originalFetch = globalThis.fetch;
const originalDateNow = Date.now;

function mockUsgsResponse(
  features: Array<{
    id: string;
    mag: number;
    place: string;
    time: number;
    coordinates: [number, number, number];
    url?: string;
  }>
) {
  globalThis.fetch = (async () =>
    ({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => ({
        type: "FeatureCollection",
        features: features.map((f) => ({
          id: f.id,
          properties: {
            mag: f.mag,
            place: f.place,
            time: f.time,
            url: f.url ?? "https://earthquake.usgs.gov/earthquakes/eventpage/" + f.id,
            felt: null,
            tsunami: 0,
          },
          geometry: {
            coordinates: f.coordinates,
          },
        })),
      }),
    }) as Response) as typeof fetch;
}

describe("getMagnitudeThreshold", () => {
  it("maps magnitudes to the expected severity levels", () => {
    assert.equal(getMagnitudeThreshold(6.5).id, "severe");
    assert.equal(getMagnitudeThreshold(6.0).id, "severe");
    assert.equal(getMagnitudeThreshold(5.9).id, "strong");
    assert.equal(getMagnitudeThreshold(5.0).id, "strong");
    assert.equal(getMagnitudeThreshold(4.9).id, "moderate");
    assert.equal(getMagnitudeThreshold(3.0).id, "moderate");
    assert.equal(getMagnitudeThreshold(2.9).id, "minor");
    assert.equal(getMagnitudeThreshold(0).id, "minor");
    assert.equal(getMagnitudeThreshold(-0.5).id, "minor");
  });
});

describe("isInsideNepal", () => {
  it("accepts Nepal coordinates and rejects neighboring border-box points", () => {
    // Kathmandu and Pokhara
    assert.equal(isInsideNepal(85.324, 27.7172), true);
    assert.equal(isInsideNepal(83.9856, 28.2096), true);

    // Mangan (Sikkim, India), Patna (Bihar, India), Shigatse (Tibet)
    assert.equal(isInsideNepal(88.52, 27.51), false);
    assert.equal(isInsideNepal(85.1376, 25.5941), false);
    assert.equal(isInsideNepal(85.0, 29.5), false);
  });
});

describe("resolveDefaultTimeRange & cache TTL", () => {
  beforeEach(() => {
    clearEarthquakeCache();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    Date.now = originalDateNow;
    clearEarthquakeCache();
  });

  it("falls back to the first non-empty time bucket and filters out non-Nepal events", async () => {
    const now = 1_750_000_000_000;
    Date.now = () => now;

    mockUsgsResponse([
      // Outside Nepal (Sikkim, India) within past day -> should be filtered out
      {
        id: "india-1",
        mag: 4.5,
        place: "67 km WNW of Mangan, India",
        time: now - 2 * 60 * 60 * 1000,
        coordinates: [88.52, 27.51, 10],
      },
      // Inside Nepal, 3 days ago -> should resolve default range to "week"
      {
        id: "nepal-1",
        mag: 4.2,
        place: "12 km N of Kathmandu, Nepal",
        time: now - 3 * 24 * 60 * 60 * 1000,
        coordinates: [85.324, 27.7172, 12],
      },
    ]);

    const result = await resolveDefaultTimeRange();
    assert.equal(result.resolvedFilter, "week");
    assert.equal(result.data.length, 1);
    assert.equal(result.data[0].id, "nepal-1");
  });

  it("expires cached range entries after CACHE_TTL_MS", async () => {
    let now = 1_750_000_000_000;
    Date.now = () => now;

    mockUsgsResponse([
      {
        id: "nepal-day",
        mag: 3.8,
        place: "Pokhara, Nepal",
        time: now - 60 * 60 * 1000,
        coordinates: [83.9856, 28.2096, 10],
      },
    ]);

    await resolveDefaultTimeRange();
    assert.equal(getCachedEarthquakesForRange("day")?.length, 1);

    // Still fresh just before TTL
    now += CACHE_TTL_MS - 1;
    assert.equal(getCachedEarthquakesForRange("day")?.length, 1);

    // Expired at TTL boundary
    now += 1;
    assert.equal(getCachedEarthquakesForRange("day"), null);
  });
});
