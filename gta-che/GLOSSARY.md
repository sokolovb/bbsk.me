# Glossary — «Горячий прокат: Череповец»

Domain terms for the game and the deep modules introduced by the architecture program. Architectural vocabulary (module, interface, implementation, depth, seam, adapter, leverage, locality) follows `/codebase-design`.

- **MapModel**: the immutable, once-decoded model of the city dataset — buildings, roads, arches, tracks, POIs, relief — with shared facade-style constants. Owns coordinate/scale decoding; callers never read half-decorated raw JSON records.
- **Spatial**: the deep module behind the spatial-query seam. Its interface returns ground samples as one value (height plus deck/ice flags) and answers occupancy, movement/collision, ray, and free-spot queries. `CitySpatial` is the production adapter over MapModel; `FixtureSpatial` is the small fixture adapter for edge-case tests.
- **Landmark catalog (Catalog)**: the deep module owning named city landmarks and replacement building policies (such as cottages). Each entry owns its source IDs, heights, discovery metadata, geometry, colliders, tree/placement exclusions, and behaviors; one pipeline applies replacement, collision, and discovery.
- **Track**: the deep module owning rail/tram path geometry: arc-length position, vehicle pose along a consist length, closest-point lookup, and junction/switch stepping. Shared by player trams, NPC trams, and static trains.
- **Population**: the narrow seam through which AI and game rules spawn and advance vehicles, pedestrians, skaters, and trams. Consumes a narrow world/context interface instead of the whole `Game` state bag.
- **Entity state**: plain serializable data for a vehicle or pedestrian (position, heading, velocity, role, route, health), separated from **entity view**.
- **Entity view (adapter)**: the presentation adapter for entity state. `BrowserEntityView` renders Three.js meshes, LOD, and lights; `HeadlessEntityView` records transitions for tests without DOM or WebGL.
- **Progress**: the deep module owning the serializable player/world progression snapshot (`capture`, `restore`, `reset`) and versioned save migrations, independent of storage and vehicle-exit presentation.
- **SaveStore (adapter)**: storage seam for Progress snapshots: `LocalSaveStore` (browser `localStorage`) and `MemorySaveStore` (tests).
- **Radio**: the in-car real-stream radio module. Replaces synthesized stations and DJ speech synthesis. Cycles `OFF → Радио Трансмит → Дорожное радио → Русское Радио → DFM → Радио Шансон` on `R` (reload on foot unchanged). Uses an audio element adapter behind the Audio facade, pauses off-car/pause/mute, and falls back to `OFF` with a HUD toast on stream error/timeout.
