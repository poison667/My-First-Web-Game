# Pristina 3D Live Map

A lightweight Three.js viewer for an explorable map of central Pristina. This
folder is a standalone subproject and does not alter the parent Brackenridge
browser game.

## Start

Run `python3 -m http.server 8080` from this folder, then open
`http://localhost:8080`. Three.js is loaded from a CDN, so the browser needs an
internet connection for the renderer library.

Use **Fetch Phase 1 OSM** to request a current OpenStreetMap snapshot, or
**Import GeoJSON** to load a WGS84 GeoJSON FeatureCollection exported for the
same area. The OSM request is user-initiated; the viewer does not continuously
track live traffic or any live real-world feed. Public Overpass endpoints are
shared community services intended for occasional queries, not continuous
polling or bulk production workloads.

## Phase 1 reference frame

- CRS: WGS84 / UTM zone 34N (`EPSG:32634`).
- Local origin: `42.6629° N, 21.1655° E`.
- Working bounds: south `42.654`, north `42.669`, west `21.154`, east
  `21.172`.
- Geometry is projected into metres relative to the fixed scene origin and
  clipped at the Phase 1 rectangle. It is not centred on an arbitrary import
  bounding box.
- In the current Three.js scene, north is rendered toward negative Z to preserve
  the supplied camera orientation.

## First upgrade included

- WGS84 to UTM 34N conversion and fixed local origin.
- Phase 1 clipping for imported buildings, parks and roads.
- Direct Overpass API fetch and GeoJSON import.
- Visible OpenStreetMap attribution and source-specific licence reminder.
- Building fallback heights and stable OSM-ID facade variation.
- Basic building typologies, house roof treatment and road cross-sections.
- Low-end rendering defaults and a higher-detail toggle.
- Automated geodesy and geometry tests (`npm test`).

## Licensing

OpenStreetMap data is © OpenStreetMap contributors and is available under the
Open Database License (ODbL). Retain attribution when distributing OSM-derived
data. Imported GeoJSON may have a different licence; preserve its required
credits. Google imagery is not used as a texture source.

## Scope and honest limitations

The supplied source is a single-page Three.js viewer, not a Unity project. This
change keeps the browser map runnable while repairing its geospatial
foundation. It does not yet implement the Unity 6.3 LTS / URP port, terrain
elevation, baked lightmaps, 250 m streamed chunks, full facade/interior kits, or
a measured 720p / 30 FPS target build on a 4 GB PC. Those remain upcoming work.
See `docs/ROADMAP.md`.
