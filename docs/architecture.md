# Architecture

The Next.js App Router redirects `/` to `/app`. The editor page resolves access and loads data at request time. `GET` and `PUT /api/diagrams/[id]` resolve access again, then scope every query to the authenticated owner.

- `modules/auth/server` resolves request identity. A stable local identity is available only when both the environment is development and `AUTH_DISABLED` is exactly `true`. Future authentication can replace the resolver.
- `modules/diagram/domain` owns the Zod-validated JSON contract and typed edit commands. Commands preserve node and port references, including removing attached edges when a node is deleted.
- `modules/diagram/geometry` computes anchors, line segments, path lengths, and diagnostics from the domain model. It runs independently of the browser.
- `modules/diagram/editor` adapts the domain to React Flow, keeps interactivity in a per-editor Zustand store, and emits committed snapshots through a callback. Selection and drag previews stay in memory. `app/app/persisted-editor.tsx` owns the HTTP autosave queue.
- `modules/diagram/server` uses Mongoose and stores one canonical document per diagram in `diagrams`. A unique owner and initial-slot index makes initialization idempotent. Writes match the owner and expected revision atomically. `schemaVersion` describes the contract, while `revision` tracks saved edits.

## Geometry

Coordinates are in logical canvas units, equivalent to pixels at zoom 1. X grows right and Y grows down. Rectangles use their top-left position, positive explicit dimensions, and ports along their bounds. Port offsets run from 0 to 1, left to right on horizontal sides and top to bottom on vertical sides. Coordinates are bounded to ±1 billion and dimensions to 1 billion units.

Edges reference port IDs. Automatic routes are straight or orthogonal. Manual orthogonal routes store absolute waypoints. The resolver joins them to the current anchors with orthogonal terminal segments and simplifies duplicate points and redundant collinear segments. The SVG edge and geometry checks consume those same resolved segments. The viewport, selection, and visual styles have no effect on geometric analysis.

Segment intersections distinguish crossings, touches, and overlaps. Diagnostics use canvas distances and treat shared port contacts as permitted. The clearance check expands node bounds on each axis and allows a connection to leave or enter its own port without reporting that terminal contact. Crossing a node's interior still produces a diagnostic. Automatic routing does not avoid obstacles.
