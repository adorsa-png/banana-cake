# Disk Scheduling Simulator — System Design Plan

**Status:** Design only. No implementation yet.
**Stack:** JavaScript (Node.js), Express, React (Vite), SQLite + Prisma
**Architecture:** Modular monolith
**Layers per module:** `entity` → `repository` → `service` → `controller` → `route`

---

## 1. Problem Statement

The system simulates two disk-arm scheduling algorithms and shows the resulting head movement:

| Algorithm | Goal | Behaviour |
|---|---|---|
| **SSTF** — Shortest Seek Time First | Minimise seek per request | Always services the pending request closest to the current head. Direction-agnostic. |
| **C-SCAN** — Circular SCAN | Uniform wait time | Services requests in **one direction only**, then returns to the opposite end without servicing, and repeats. |

The user supplies the disk geometry, the starting head position, the request queue and the algorithm. The backend computes the seek sequence and metrics, persists the run, and the React client visualises the head path and compares both algorithms side by side.

**Non-goals:** talking to real disks or block devices, multi-user auth, real-time streaming, OS-level I/O scheduling.

---

## 2. Architecture Overview

```
┌──────────────────────────────┐        HTTP/JSON        ┌───────────────────────────────────────┐
│  apps/web  (Vite + React SPA)│ ──────────────────────► │  apps/api  (Express)                  │
│  - Simulation form           │ ◄────────────────────── │  routes → controller → service        │
│  - Seek path chart           │                         │            → repository → Prisma      │
│  - History list              │                         │            → algorithms (pure)        │
└──────────────────────────────┘                         └──────────────────┬────────────────────┘
                                                                             │
                                                                     ┌───────▼────────┐
                                                                     │ SQLite (dev.db)│
                                                                     └────────────────┘
```

**Why a modular monolith:** a single deployable Express process, but the domain code is split into self-contained modules. Each module owns its five layers and is wired through its own composition root, so any module can later be extracted into a service without rewriting its internals.

### Layering rules (enforced by review + lint)

1. Dependencies point **inward only**: `route → controller → service → repository`.
2. Only `route` / `controller` / middleware may import `express`. `service` must be transport-agnostic.
3. Only `repository` may import Prisma. Prisma row shapes never escape the repository — it maps rows to **entities**.
4. `entity` has zero imports from other layers; it holds the domain shape, invariants and validation schema.
5. A module never imports another module's `repository` or `controller`. Cross-module calls go through that module's `service`.
6. Pure algorithm functions take plain input and return plain output — no I/O, no DB, no Express.

---

## 3. File Structure

```
banana-cake/
├─ package.json                       # npm workspaces: apps/*
├─ docs/
│  └─ system-design.md                # this document
├─ apps/
│  ├─ api/
│  │  ├─ package.json
│  │  ├─ .env.example                 # PORT, DATABASE_URL, CORS_ORIGIN, SEEK_RATE_MS
│  │  ├─ prisma/
│  │  │  ├─ schema.prisma
│  │  │  └─ migrations/
│  │  └─ src/
│  │     ├─ server.js                 # binds port, graceful shutdown
│  │     ├─ app.js                    # express app: json, cors, logger, routes, error handlers
│  │     ├─ config/
│  │     │  └─ index.js               # reads + validates env once
│  │     ├─ db/
│  │     │  └─ prisma.js              # single PrismaClient instance
│  │     ├─ middlewares/
│  │     │  ├─ validate.js            # Zod schema → req.validated
│  │     │  ├─ async-handler.js       # wraps async controllers
│  │     │  ├─ error-handler.js       # AppError/Zod/Prisma → JSON envelope
│  │     │  ├─ not-found.js
│  │     │  └─ request-logger.js
│  │     ├─ routes/
│  │     │  └─ index.js               # mounts /api/v1/... module routers
│  │     ├─ shared/
│  │     │  ├─ errors/app-error.js    # AppError(statusCode, code, message)
│  │     │  ├─ http/response.js       # ok(), created(), noContent()
│  │     │  └─ utils/id.js            # crypto.randomUUID wrapper
│  │     └─ modules/
│  │        └─ simulation/
│  │           ├─ simulation.entity.js       # LAYER 1 — domain model + invariants + Zod schema
│  │           ├─ simulation.repository.js   # LAYER 2 — Prisma access, row ⇄ entity mapping
│  │           ├─ simulation.service.js      # LAYER 3 — use cases, calls algorithms
│  │           ├─ simulation.controller.js   # LAYER 4 — HTTP in/out only
│  │           ├─ simulation.route.js        # LAYER 5 — Express router + middleware
│  │           ├─ simulation.module.js       # composition root: repo → service → controller → router
│  │           └─ algorithms/
│  │              ├─ sstf.js
│  │              ├─ cscan.js
│  │              ├─ metrics.js              # shared metric derivation from a step list
│  │              └─ index.js                # runAlgorithm(algorithm, input) dispatch
│  └─ web/
│     ├─ package.json
│     ├─ vite.config.js               # server.proxy '/api' → http://localhost:3000
│     ├─ index.html
│     └─ src/
│        ├─ main.jsx
│        ├─ App.jsx                   # layout + router
│        ├─ api/
│        │  ├─ client.js              # fetch wrapper, unwraps { data } / { error }
│        │  └─ simulation.api.js      # create/list/get/remove/compare
│        ├─ features/
│        │  └─ simulation/
│        │     ├─ pages/
│        │     │  ├─ SimulationPage.jsx
│        │     │  └─ HistoryPage.jsx
│        │     ├─ components/
│        │     │  ├─ DiskConfigForm.jsx      # diskSize, initialHead, direction
│        │     │  ├─ RequestQueueInput.jsx   # add/remove/clear cylinder chips
│        │     │  ├─ AlgorithmToggle.jsx
│        │     │  ├─ ResultMetrics.jsx       # totals, averages, comparison delta
│        │     │  ├─ SeekSequenceTable.jsx   # order, from, to, distance, cumulative
│        │     │  └─ HeadMovementChart.jsx   # SVG polyline: cylinder vs step
│        │     ├─ hooks/
│        │     │  └─ useSimulations.js       # TanStack Query wrappers
│        │     └─ lib/format.js
│        └─ styles/
└─ tests/  (or co-located *.test.js per layer)
```

**Adding a second module** (e.g. `preset` or `auth`) means creating a sibling folder with the same five files plus a `*.module.js`, then mounting its router in `routes/index.js`. Nothing else changes.

---

## 4. Entity Layer

`simulation.entity.js` is the single source of truth for the domain shape and its rules.

```js
export const ALGORITHM = Object.freeze({ SSTF: 'SSTF', CSCAN: 'CSCAN' });
export const DIRECTION = Object.freeze({ UP: 'UP', DOWN: 'DOWN' }); // UP = toward higher cylinders

// Domain object returned upward through every layer
createSimulation({ id, label, algorithm, diskSize, initialHead, direction, requests, result, createdAt })
```

### Invariants

| Rule | Enforcement |
|---|---|
| `diskSize` integer, `2 ≤ diskSize ≤ 10_000` | Zod |
| `0 ≤ initialHead ≤ diskSize - 1` | Zod `superRefine` |
| `1 ≤ requests.length ≤ 1_000` | Zod |
| every `request` is an integer in `[0, diskSize - 1]` | Zod `superRefine` |
| `algorithm ∈ {SSTF, CSCAN}` | Zod enum |
| `direction` **required** when `algorithm = CSCAN` | Zod `superRefine` |
| `direction` **must be absent/null** when `algorithm = SSTF` | Zod `superRefine` (strict contract, avoids silently ignored input) |
| duplicate requests are allowed (each is a separate request) | documented, not rejected |
| a request equal to `initialHead` is valid (distance 0) | documented |
| `label` optional, ≤ 80 chars, trimmed | Zod |

The schema is exported from the entity file because it encodes the same invariants the entity enforces; the `validate` middleware only wires it into the request pipeline. Entities are frozen plain objects, so no layer can mutate state after creation.

---

## 5. Repository Layer

Interface (all methods return entities, never Prisma rows):

```js
create(entity)                 // → entity
findById(id)                   // → entity | null
findMany({ algorithm, limit, offset })  // → { items: entity[], total: number }
deleteById(id)                 // → boolean
```

Implementation notes:
- Only file importing `@prisma/client`.
- `mapRow(row)` / `mapEntity(entity)` centralise JSON serialisation.
- `requests` and `result` are stored as **TEXT containing JSON** (`JSON.stringify` on write, `JSON.parse` on read). Chosen deliberately: SQLite JSON support in Prisma is version-sensitive, and the columns are opaque payloads that are never queried by field.
- No HTTP errors thrown here. `findById` returning `null` is not an error — the service decides.

---

## 6. Service Layer

```js
runAndSave(input)            // compute → persist → return entity
getById(id)                  // throws AppError(404) when absent
list({ algorithm, limit, offset })
remove(id)                   // throws AppError(404) when absent
compare(input)               // compute both algorithms, persist nothing
```

`runAndSave` flow:
1. Call `runAlgorithm(input)` (pure).
2. Build the entity with the computed result snapshot.
3. Persist via repository.
4. Return the entity.

**Result snapshots are stored, not recomputed on read.** A saved run is an immutable record of what the algorithm produced at that time; if the algorithm is later fixed or tuned, history must not silently change. Inputs are still stored separately so any run can be re-run and diffed.

`compare` is stateless: it exists so the UI can show SSTF vs C-SCAN on identical input without polluting history.

---

## 7. Controller & Route Layers

**Controller** — HTTP only: read `req.validated`, call service, choose status code, shape the envelope. No business rules.

**Route** — `express.Router()`, attaches `validate(schema, 'body'|'query'|'params')` and `asyncHandler`, delegates to controller. The module exports the router; `routes/index.js` mounts it.

### REST API — `/api/v1`

| Method | Path | Body / Query | Success | Notes |
|---|---|---|---|---|
| `GET` | `/health` | — | `200 {status:'ok'}` | liveness |
| `POST` | `/simulations` | `{label?, diskSize, initialHead, direction?, requests[], algorithm}` | `201` | computes + saves |
| `GET` | `/simulations` | `?algorithm=&limit=20&offset=0` | `200` | summaries, newest first |
| `GET` | `/simulations/:id` | — | `200` / `404` | full detail incl. result |
| `DELETE` | `/simulations/:id` | — | `204` / `404` | |
| `POST` | `/simulations/compare` | same body **minus** `algorithm`/`direction` | `200` | returns both results, saves nothing |

**Success envelope**
```json
{ "data": { ... } }
```
List responses: `{ "data": [...], "meta": { "total": 12, "limit": 20, "offset": 0 } }`

**Error envelope**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid simulation input",
    "details": [{ "path": "requests[3]", "message": "Must be < diskSize" }]
  }
}
```

| Code | Status | Source |
|---|---|---|
| `VALIDATION_ERROR` | 422 | Zod |
| `NOT_FOUND` | 404 | service `AppError` |
| `BAD_REQUEST` | 400 | malformed JSON |
| `INTERNAL_ERROR` | 500 | anything unmapped (logged, never leaked) |

**Example — create (SSTF)**

```json
{
  "label": "Lecture example",
  "diskSize": 200,
  "initialHead": 53,
  "requests": [98, 183, 37, 122, 14, 124, 65, 67],
  "algorithm": "SSTF"
}
```

```json
{
  "data": {
    "id": "3f2a…",
    "label": "Lecture example",
    "algorithm": "SSTF",
    "diskSize": 200,
    "initialHead": 53,
    "direction": null,
    "requests": [98, 183, 37, 122, 14, 124, 65, 67],
    "result": {
      "serviceOrder": [65, 67, 37, 14, 98, 122, 124, 183],
      "steps": [
        { "order": 1, "from": 53, "to": 65, "distance": 12, "cumulative": 12, "type": "service" }
      ],
      "metrics": {
        "totalMovement": 236,
        "serviceMovement": 236,
        "returnMovement": 0,
        "averageSeek": 29.5,
        "estimatedSeekTimeMs": 236
      }
    },
    "createdAt": "2026-12-16T10:00:00.000Z"
  }
}
```

`type` is `"service"` for a normal move and `"return"` for the C-SCAN wrap (which has no serviced request).

---

## 8. Algorithms (pure functions)

Both take `{ diskSize, initialHead, requests, direction? }` and return `{ steps, serviceOrder, metrics }`.

### 8.1 SSTF

```
head ← initialHead; pending ← requests (multiset); steps ← []
while pending not empty:
    pick r ∈ pending minimising |head − r|
        tie-break: smaller cylinder first (deterministic, documented)
    steps.push({from: head, to: r, distance: |head − r|, type: 'service'})
    remove one occurrence of r from pending; head ← r
metrics ← derive(steps)
```

Tie-breaking matters for reproducibility: two requests equidistant from the head must always resolve the same way, otherwise saved results and tests are unstable.

### 8.2 C-SCAN

```
head ← initialHead
sorted ← requests sorted ascending
if direction = UP:
    service sorted where r ≥ head  (ascending)
    if unserviced remain:
        move to diskSize − 1          (type: 'service', distance counted)
        jump to 0                     (type: 'return',  distance counted)
        service remaining ascending
else (DOWN): mirror image — service r ≤ head descending, move to 0, jump to diskSize − 1, continue descending
metrics ← derive(steps)
```

Decisions that must be explicit (they change the numbers):
- The **return jump is counted** in `totalMovement` (textbook C-SCAN), and reported separately as `returnMovement` so the UI can show both figures.
- The head travels to the **end of the disk** before jumping, not directly from the last request.
- **No wrap occurs when no requests remain** in the current sweep — `returnMovement` is then `0`. (Deliberate deviation from a literal "always wrap" reading; prevents pointless travel on the last pass.)

### 8.3 Metrics (`metrics.js`)

| Metric | Definition |
|---|---|
| `totalMovement` | Σ `distance` over all steps, including returns |
| `serviceMovement` | Σ `distance` where `type = 'service'` |
| `returnMovement` | Σ `distance` where `type = 'return'` |
| `averageSeek` | `totalMovement / requests.length` |
| `estimatedSeekTimeMs` | `totalMovement × config.seekRateMsPerCylinder` (default `1`) |

---

## 9. Data Model (SQLite + Prisma)

```prisma
model Simulation {
  id             String   @id            // uuid v4
  label          String?
  algorithm      String                  // 'SSTF' | 'CSCAN'
  diskSize       Int
  initialHead    Int
  direction      String?                 // 'UP' | 'DOWN' | null
  requests       String                  // JSON array of ints
  requestCount   Int
  totalMovement  Int
  averageSeek    Float
  result         String                  // JSON: { serviceOrder, steps, metrics }
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@index([createdAt])
  @@index([algorithm, createdAt])
}
```

**ERD:** single entity, no relations. `requestCount`, `totalMovement` and `averageSeek` are duplicated out of the JSON `result` on purpose: they make the history list queryable and sortable without parsing every row.

---

## 10. Frontend Design

**Pages**
- `SimulationPage` — configuration form → submit → metrics, sequence table, head-movement chart. A "Compare both" action calls `/simulations/compare` and renders both result cards side by side with a delta summary (total movement, average seek).
- `HistoryPage` — saved runs (label, algorithm, request count, total movement, date), open → detail view, delete.

**State:** TanStack Query for server state (`simulations`, `simulation(id)` keys, invalidation on create/delete); local `useState`/`useReducer` for the form. Form validation mirrors the entity rules client-side for instant feedback, but the server remains authoritative.

**Chart:** `HeadMovementChart` is a small SVG polyline — x = step order, y = cylinder (inverted axis), with return jumps drawn dashed. No charting dependency required; Recharts is acceptable if preferred.

**Config:** `vite.config.js` proxies `/api` to `http://localhost:3000` so the SPA needs no CORS in development; production build is served as static files or behind a reverse proxy.

---

## 11. Cross-Cutting Concerns

| Concern | Approach |
|---|---|
| Config | `config/index.js` reads env once, validates with Zod, exports a frozen object; fail fast at boot |
| Validation | One Zod schema per module, applied by `validate` middleware before the controller |
| Errors | `AppError` for expected failures; single `error-handler` maps everything to the envelope; stack traces logged, never returned |
| Logging | Minimal request logger (method, path, status, ms); structured logging can replace it later |
| CORS | `CORS_ORIGIN` from env, default `http://localhost:5173` |
| IDs | `crypto.randomUUID()` |
| Shutdown | `SIGINT`/`SIGTERM` → close HTTP server → `prisma.$disconnect()` |
| Type safety in JS | JSDoc typedefs on entities + Zod at the boundary (no TypeScript, per stack choice) |

---

## 12. Test Plan

**Unit — algorithms (highest value, no I/O)**
- SSTF golden vector: `diskSize 200, head 53, [98,183,37,122,14,124,65,67]` → order `[65,67,37,14,98,122,124,183]`, `totalMovement = 236`, `averageSeek = 29.5`.
- C-SCAN golden vector, same input, `direction UP` → order `[65,67,98,122,124,183,14,37]`, `serviceMovement = 183`, `returnMovement = 199`, `totalMovement = 382` (the 183→199 travel to the disk end counts as service; only the 199→0 jump is a return).
- Tie-break: `head 50, requests [40,60]` → `40` chosen first.
- Duplicates: `head 10, requests [10,10,20]` → two zero-distance steps.
- Single request; request set entirely on one side (no wrap → `returnMovement = 0`); `direction DOWN` mirror case; head at `0` and at `diskSize - 1`.

**Integration — service + repository** (temp SQLite file or in-memory): create → read back → delete; JSON round-trip of `requests`/`result`; not-found paths.

**API — supertest:** 201 shape, 422 per invariant (bad range, missing direction for C-SCAN, direction present for SSTF, empty queue), 404, 204, list pagination/filtering.

**Frontend:** component tests for the queue input and metrics card; one end-to-end happy path with mocked API.

---

## 13. Build Order (when implementation starts)

1. Workspace scaffolding, `config`, `prisma` schema + migration, `app.js`/`server.js`, health route.
2. `algorithms/` + unit tests — get the math provably correct before any HTTP exists.
3. Entity + schema, repository, service, controller, route, module wiring; API tests.
4. Vite app, API client, form + results, chart.
5. History page, compare view, polish and empty/error states.

---

## 14. Open Questions / Future Work

- Should saved runs be re-runnable after an algorithm change, with a "diff vs. current implementation" badge?
- Presets module (classic textbook problem sets) — would be a second module using the same five-layer shape.
- Sharing a run via read-only public link (needs a `slug` column and a `visibility` flag).
