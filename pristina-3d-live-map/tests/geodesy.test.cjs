const test = require("node:test");
const assert = require("node:assert/strict");
const geo = require("../src/geodesy.js");

test("project origin is the specified Pristina scene centre", () => {
  const project = geo.createProjector();
  const [x, y] = project([21.1655, 42.6629]);
  assert.ok(Math.abs(x) < 1e-6);
  assert.ok(Math.abs(y) < 1e-6);
});

test("UTM 34N preserves east/north directions and metre scale", () => {
  const project = geo.createProjector();
  const east = project([21.1665, 42.6629]);
  const north = project([21.1655, 42.6639]);
  assert.ok(east[0] > 70 && east[0] < 90);
  assert.ok(north[1] > 105 && north[1] < 115);
});

test("Phase 1 bounds have the expected approximate footprint", () => {
  const b = geo.projectPhase1Bounds();
  assert.ok(b.maxX - b.minX > 1400 && b.maxX - b.minX < 1600);
  assert.ok(b.maxY - b.minY > 1600 && b.maxY - b.minY < 1800);
});

test("line clipping retains only the Phase 1 rectangle", () => {
  const rect = { minX: 0, maxX: 10, minY: 0, maxY: 10 };
  const lines = geo.clipLineToBounds([[-5, 5], [5, 5], [15, 5]], rect);
  assert.equal(lines.length, 1);
  assert.deepEqual(lines[0][0], [0, 5]);
  assert.deepEqual(lines[0].at(-1), [10, 5]);
});

test("polygon clipping trims vertices to the Phase 1 rectangle", () => {
  const rect = { minX: 0, maxX: 10, minY: 0, maxY: 10 };
  const ring = geo.clipRingToBounds([[-5, -5], [15, -5], [15, 15], [-5, 15]], rect);
  assert.equal(ring.length, 4);
  for (const [x, y] of ring) {
    assert.ok(x >= 0 && x <= 10 && y >= 0 && y <= 10);
  }
});

test("Overpass ways and named nodes become GeoJSON features", () => {
  const result = geo.overpassToGeoJSON({ elements: [
    { type: "node", id: 1, lon: 21.16, lat: 42.66, tags: { name: "Test POI", historic: "memorial" } },
    { type: "way", id: 2, tags: { building: "yes" }, geometry: [
      { lon: 21.16, lat: 42.66 }, { lon: 21.161, lat: 42.66 },
      { lon: 21.161, lat: 42.661 }, { lon: 21.16, lat: 42.661 },
      { lon: 21.16, lat: 42.66 }
    ] },
    { type: "way", id: 3, tags: { highway: "residential" }, geometry: [
      { lon: 21.16, lat: 42.66 }, { lon: 21.161, lat: 42.66 }
    ] }
  ] });
  assert.equal(result.features.length, 3);
  assert.equal(result.features[0].geometry.type, "Point");
  assert.equal(result.features[1].geometry.type, "Polygon");
  assert.equal(result.features[2].geometry.type, "LineString");
});

test("OSM appearance seed is stable by OSM ID", () => {
  assert.equal(geo.stableIndex(123456, 5), geo.stableIndex(123456, 5));
});
