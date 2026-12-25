# Development roadmap

## M001 — geospatial foundation (this change)

- Fixed scene origin and UTM 34N conversion.
- Phase 1 boundary clipping.
- OSM Overpass fetch and GeoJSON import.
- Attribution and low-end defaults.
- OSM-derived stable facade variation and basic street cross-sections.

## M002 — terrain and street correctness

- Import Copernicus DEM GLO-30 or SRTM elevation data.
- Smooth road/terrain intersections; place sidewalks, kerbs and crossings at
  consistent heights.
- Verify Phase 1 street widths, surfaces, pedestrian zones and bus stops.

## M003 — architecture and landmarks

- Build reusable facade components for residential, civic, commercial,
  Ottoman-remnant and mixed-use typologies.
- Model NEWBORN, the National Library, Clock Tower, Kosovo Museum and Mother
  Teresa Cathedral against permitted visual references.
- Add bilingual business signage and street furniture.

## M004 — streaming and performance

- Partition the world into 250 × 250 m chunks.
- Add building LOD0/LOD1/LOD2, instanced props and bounded NPC/traffic counts.
- Profile a repeatable Phase 1 route at 1280 × 720 on the stated low-end target.

## M005 — walking, vehicles and day/night

- Ground-constrained walking and collision.
- Improve traffic lanes and vehicle presentation.
- Separate day/night lighting variants and precomputed lighting where supported.

## M006 — Unity 6.3 LTS / URP port

- Create the Unity project after the browser map's GIS data and visual standards
  are validated.
- Reuse the EPSG:32634 conversion, OSM feature model, bounds and asset rules.
