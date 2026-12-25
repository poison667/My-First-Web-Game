/* Pristina 3D Live Map — WGS84 / UTM 34N geospatial helpers.
 * Kept dependency-free so the same functions run in the browser and Node tests.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PristinaGeo = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CONFIG = Object.freeze({
    crs: "EPSG:32634",
    zone: 34,
    center: Object.freeze({ lat: 42.6629, lon: 21.1655 }),
    phase1: Object.freeze({
      south: 42.654,
      north: 42.669,
      west: 21.154,
      east: 21.172
    })
  });

  const WGS84_A = 6378137.0;
  const WGS84_E2 = 0.0066943799901413165;
  const UTM_K0 = 0.9996;
  const DEG = Math.PI / 180;

  function assertLonLat(lon, lat) {
    if (!Number.isFinite(lon) || !Number.isFinite(lat) ||
        lon < -180 || lon > 180 || lat < -80 || lat > 84) {
      throw new RangeError("Expected WGS84 longitude/latitude coordinates.");
    }
  }

  function wgs84ToUtm34(lon, lat) {
    assertLonLat(lon, lat);
    const phi = lat * DEG;
    const lambda = lon * DEG;
    const lambda0 = 21 * DEG;
    const ePrime2 = WGS84_E2 / (1 - WGS84_E2);
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const tanPhi = Math.tan(phi);
    const n = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinPhi * sinPhi);
    const t = tanPhi * tanPhi;
    const c = ePrime2 * cosPhi * cosPhi;
    const a = cosPhi * (lambda - lambda0);
    const e4 = WGS84_E2 * WGS84_E2;
    const e6 = e4 * WGS84_E2;
    const m = WGS84_A * (
      (1 - WGS84_E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * phi
      - (3 * WGS84_E2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * Math.sin(2 * phi)
      + (15 * e4 / 256 + 45 * e6 / 1024) * Math.sin(4 * phi)
      - (35 * e6 / 3072) * Math.sin(6 * phi)
    );
    const east = 500000 + UTM_K0 * n * (
      a + (1 - t + c) * Math.pow(a, 3) / 6
      + (5 - 18 * t + t * t + 72 * c - 58 * ePrime2) * Math.pow(a, 5) / 120
    );
    let north = UTM_K0 * (
      m + n * tanPhi * (
        a * a / 2
        + (5 - t + 9 * c + 4 * c * c) * Math.pow(a, 4) / 24
        + (61 - 58 * t + t * t + 600 * c - 330 * ePrime2) * Math.pow(a, 6) / 720
      )
    );
    if (lat < 0) north += 10000000;
    return { east, north, zone: 34, hemisphere: lat >= 0 ? "N" : "S" };
  }

  function createProjector(center) {
    const originLL = center || CONFIG.center;
    const origin = wgs84ToUtm34(originLL.lon, originLL.lat);
    return function project(lonLat) {
      if (!Array.isArray(lonLat) || lonLat.length < 2) {
        throw new TypeError("A coordinate must be [longitude, latitude].");
      }
      const p = wgs84ToUtm34(Number(lonLat[0]), Number(lonLat[1]));
      return [p.east - origin.east, p.north - origin.north];
    };
  }

  function projectPhase1Bounds(project) {
    const p = project || createProjector();
    const corners = [
      p([CONFIG.phase1.west, CONFIG.phase1.south]),
      p([CONFIG.phase1.west, CONFIG.phase1.north]),
      p([CONFIG.phase1.east, CONFIG.phase1.south]),
      p([CONFIG.phase1.east, CONFIG.phase1.north])
    ];
    return {
      minX: Math.min(...corners.map(v => v[0])),
      maxX: Math.max(...corners.map(v => v[0])),
      minY: Math.min(...corners.map(v => v[1])),
      maxY: Math.max(...corners.map(v => v[1]))
    };
  }

  function inside(point, edge, rect) {
    if (edge === 0) return point[0] >= rect.minX;
    if (edge === 1) return point[0] <= rect.maxX;
    if (edge === 2) return point[1] >= rect.minY;
    return point[1] <= rect.maxY;
  }

  function edgeIntersection(a, b, edge, rect) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    if (edge === 0 || edge === 1) {
      const x = edge === 0 ? rect.minX : rect.maxX;
      const t = Math.abs(dx) < 1e-12 ? 0 : (x - a[0]) / dx;
      return [x, a[1] + t * dy];
    }
    const y = edge === 2 ? rect.minY : rect.maxY;
    const t = Math.abs(dy) < 1e-12 ? 0 : (y - a[1]) / dy;
    return [a[0] + t * dx, y];
  }

  function nearlySame(a, b) {
    return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  }

  function clipRingToBounds(points, rect) {
    let output = (points || []).map(p => [p[0], p[1]]);
    if (output.length > 1 && nearlySame(output[0], output[output.length - 1])) output.pop();
    for (let edge = 0; edge < 4; edge++) {
      const input = output;
      output = [];
      if (!input.length) break;
      let previous = input[input.length - 1];
      for (const current of input) {
        const prevIn = inside(previous, edge, rect);
        const currIn = inside(current, edge, rect);
        if (currIn) {
          if (!prevIn) output.push(edgeIntersection(previous, current, edge, rect));
          output.push(current);
        } else if (prevIn) output.push(edgeIntersection(previous, current, edge, rect));
        previous = current;
      }
    }
    return output.length >= 3 ? output : [];
  }

  function clipSegment(a, b, rect) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    let t0 = 0;
    let t1 = 1;
    const p = [-dx, dx, -dy, dy];
    const q = [a[0] - rect.minX, rect.maxX - a[0], a[1] - rect.minY, rect.maxY - a[1]];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-12) {
        if (q[i] < 0) return null;
      } else {
        const t = q[i] / p[i];
        if (p[i] < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
        if (t0 > t1) return null;
      }
    }
    return [
      [a[0] + t0 * dx, a[1] + t0 * dy],
      [a[0] + t1 * dx, a[1] + t1 * dy]
    ];
  }

  function clipLineToBounds(points, rect) {
    const segments = [];
    let current = [];
    for (let i = 1; i < (points || []).length; i++) {
      const clipped = clipSegment(points[i - 1], points[i], rect);
      if (!clipped) {
        if (current.length > 1) segments.push(current);
        current = [];
        continue;
      }
      const [start, end] = clipped;
      if (!current.length) current = [start, end];
      else if (nearlySame(current[current.length - 1], start)) current.push(end);
      else {
        if (current.length > 1) segments.push(current);
        current = [start, end];
      }
      if (!inside(points[i], 0, rect) || !inside(points[i], 1, rect) ||
          !inside(points[i], 2, rect) || !inside(points[i], 3, rect)) {
        if (current.length > 1) segments.push(current);
        current = [];
      }
    }
    if (current.length > 1) segments.push(current);
    return segments;
  }

  function stableIndex(value, count) {
    if (!Number.isInteger(count) || count < 1) throw new RangeError("count must be a positive integer.");
    const text = String(value);
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) % count;
  }

  function overpassToGeoJSON(osm) {
    if (!osm || !Array.isArray(osm.elements)) {
      throw new TypeError("Overpass response does not contain an elements array.");
    }
    const features = [];
    for (const element of osm.elements) {
      const properties = Object.assign({}, element.tags || {}, {
        osm_id: element.id,
        osm_type: element.type
      });
      if (element.type === "node" &&
          Number.isFinite(element.lon) && Number.isFinite(element.lat)) {
        features.push({
          type: "Feature",
          id: "node/" + element.id,
          properties,
          geometry: { type: "Point", coordinates: [element.lon, element.lat] }
        });
        continue;
      }
      if (element.type !== "way" || !Array.isArray(element.geometry) ||
          element.geometry.length < 2) continue;
      const coordinates = element.geometry
        .filter(p => Number.isFinite(p.lon) && Number.isFinite(p.lat))
        .map(p => [p.lon, p.lat]);
      if (coordinates.length < 2) continue;
      const first = coordinates[0];
      const last = coordinates[coordinates.length - 1];
      const closed = coordinates.length >= 4 &&
        Math.abs(first[0] - last[0]) < 1e-8 &&
        Math.abs(first[1] - last[1]) < 1e-8;
      const tags = element.tags || {};
      const areaLike = closed && (
        tags.building || tags.landuse || tags.leisure || tags.natural ||
        tags.amenity || tags.boundary
      );
      features.push({
        type: "Feature",
        id: "way/" + element.id,
        properties,
        geometry: areaLike
          ? { type: "Polygon", coordinates: [coordinates] }
          : { type: "LineString", coordinates }
      });
    }
    return { type: "FeatureCollection", features };
  }

  return Object.freeze({
    CONFIG, wgs84ToUtm34, createProjector, projectPhase1Bounds,
    clipRingToBounds, clipLineToBounds, stableIndex, overpassToGeoJSON
  });
});