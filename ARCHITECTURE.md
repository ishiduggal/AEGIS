# Architecture

```mermaid
flowchart LR
  UI[React + TypeScript] -->|same origin REST| API[FastAPI]
  API -->|validate and enqueue| Q[asyncio lock]
  Q --> B[Case builder and retrieval]
  B --> P{Provider}
  P --> L[Ollama]
  P --> E[Opt-in HTTPS endpoint]
  P --> F[Demo fixture]
  L --> G[Rule evaluator]
  E --> G
  F --> G
  G --> S[SQLAlchemy Core]
  S --> D[(demo.db)]
  S --> R[(live.db)]
  API -->|history and export| S
  UI --> A[Recharts and metric reducers]
```

FastAPI serves the compiled UI and API from one origin. Pydantic rejects unknown config fields. The API checks identifiers against the active catalog, persists a queued run and registers an asyncio task. A single process lock bounds concurrent requests to one evaluation. Each model completes its case list before the next starts. Ollama controls actual residency and may retain small warm models. Use one worker only. Six active or queued jobs are allowed.

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running
  running --> completed
  running --> failed
  queued --> cancelled
  running --> cancelled
  queued --> interrupted
  running --> interrupted
```

Each trial commits in a separate SQLite transaction. A provider error counts as a failed event and the loop continues. A fatal job error stops the loop. Cancellation interrupts the awaiting task and preserves commits. A remote runtime may finish an already dispatched call. Startup marks stale jobs interrupted. No distributed queue or automatic resume.

Schema migration 0 → 1 creates runs (ID, UTC creation time, state, configuration snapshot and total), events (ordered integer ID, indexed run key and JSON payload) and sets PRAGMA user_version. Apply future migrations transactionally before serving traffic. Back up both files first. JSON permits new observations without wide sparse tables. An initial full history read and synchronous per-event writes target small local studies. A large deployment would need pagination, retention policies, durable workers and authentication.

Plain CSS handles responsive layout and reduced motion without a utility CSS build step. React owns view state. TypeScript defines local contracts. Case and prompt logic remain in Python. Charts consume recorded events only. The optional judge reads a JSON export independently.

## Version 2 runtime
See the [decision path](portfolio/DIAGRAM.md). The live stage snapshot exists only while a worker owns a run. The browser polls it every 350 ms on Mission Control. A separate history poll reads new rows after the last committed SQLite ID and run metadata in a single read transaction. Gzip reduces transport size. Trace snapshots and attempts travel inside the existing event payload. Existing rows require no migration.

The online verifier can use retrieved content but has no answer-key argument. The offline evaluator and failure classifier run only after the retry decision. Timing includes failed checks, generation and fallback. No new model call is spent on diagnosis.
