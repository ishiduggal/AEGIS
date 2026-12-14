# AEGIS 2.0 execution path
```mermaid
flowchart TD
  UI[Evaluation Studio] --> API[FastAPI catalog and queue]
  API --> W[Single serial worker]
  W --> I[Input and immutable source positions]
  I --> R{Architecture}
  R -->|A| A[All passages]
  R -->|B| B[Top two and legacy envelope]
  R -->|C or D| C[Top two and task-specific schema]
  A --> G[Generate visible answer]
  B --> G
  C --> G
  G --> V[Parse and check evidence]
  V --> D{Invalid D output?}
  D -->|Remaining budget| P[Build targeted repair prompt]
  P --> G
  D -->|Exhausted with documents| U[System abstention]
  D -->|Otherwise| S[Offline reference checks]
  U --> S
  S --> DB[(SQLite trial and attempts)]
  W -->|In-flight stages| M[AI Mission Control]
  DB --> M
  DB --> F[Failure Intelligence and exports]
  DB --> X[Independent study analysis]
```
No offline answer key is available to the correction decision. Transport errors terminate a trial before further generation. Demo uses a separate database and an explicit oracle-based fixture provider.
