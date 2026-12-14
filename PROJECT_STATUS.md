> Historical 2.0 engineering audit. See [the release checklist](PUBLICATION.md) for the latest results and test counts.

# AEGIS 2.0 · final acceptance audit
**14 December 2026 · Apple M5 · 16 GB · local single-user research build**

## What was verified
- The [version 1 audit](AUDIT.md) matched both original exports against SQLite and rechecked 528 scored responses. The same database now contains 11 completed live experiments and 2,596 committed events including legacy and simulated records. Full metadata and event arrays for all 11 exports matched the live database. Original JSON files were left intact.
- The incremental update endpoint and application were served on 127.0.0.1:8765. Chrome loaded the live records. Three [2.0 screenshots](portfolio/README.md) show recorded experiments. Mission Control, Failure Intelligence, Evaluation Studio and Overview fit a 390-pixel viewport without horizontal page overflow.
- Each of three local Ollama models completed a representative pilot, full development run and held-out run sequentially. The [resource file](research/v2/results/resources.csv) recorded one or fewer loaded models per sample. Cloud tags for GLM, DeepSeek and Qwen were skipped. No benchmark documents went to a remote provider.
- Only Qwen2.5 1.5B was temporarily downloaded (986 MB). It was unloaded, removed with Ollama and confirmed absent from the final model list. The original Qwen2.5 0.5B, SmolLM2 135M and three cloud tags remain. Replaying a removed model requires selecting an available replacement or reinstalling matching weights.
- Qwen3.5 9B and GPT-OSS 20B were unavailable locally and were not downloaded. The 1.5B comparison controls for model family at modest resource cost. It cannot support a conclusion about larger models.
- The study executed 2,204 new local calls, yielding 2,004 scored trials including 132 pilot trials. Another 48 simulated timeouts were excluded. No retry policy met the cost criterion. See the [paper](RESEARCH_REPORT.md) and [full results](research/v2/RESULTS.md).

## Local test record
The clean source copy used the pinned Python environment and a fresh npm ci. TypeScript and Vite built successfully. Ruff passed. The SQL-independent audit and regenerated results table matched. Verification combined 37 passing Python tests, four passing Node analytics tests and two passing Chrome journeys.

| Area | Positive evidence | Remaining limitation |
|---|---|---|
| Architecture | Single worker, bounded generation, cancellation, per-event durability, cursor reads and gzip | In-process jobs and initial full history fetch limit scale. Run only one server worker. |
| Reliability | Retry ceilings, provider failures, timeout handling, restart recovery, mode isolation and export parity tested | A server interruption loses the active call. Ollama can retain cached models independently of the worker lock. |
| Evidence | Stable source positions, strict shape and quote matching, lexical checks and offline oracle verified | IDs are local to a case. No general entailment model. Valid quotes can still be irrelevant. |
| User interface | Ten reachable views, inspectable stage traces, filters, replay, separate held-out selection, reports | Fast events may pass between polls. Complete traces appear after commit. No formal accessibility or non-Chrome compatibility audit. |
| Data science | Explicit denominators, paired topic analysis, selective accuracy and fallback attribution | Six synthetic topic blocks, no probability calibration, no blinded human adjudication or real-world validation. |
| Engineering | Original exports regraded, new exports checked against code, stable snapshot, tests and workflow definitions | Large Workspace component, approximately 759 kB JS chunk, ignored library directives and a Starlette TestClient deprecation warning. |
| Security | Loopback launch, mode-specific databases, host and write header tests, mocked external transport | No authentication or encrypted store. External endpoint integration was not exercised against a real service. |
| Portfolio | Demonstrates contract design and measurement of the cost of failed repairs. Includes negative results and AI assistance disclosure. | The distinctive contribution is traceable evaluation, not a new foundation model or proof of production readiness. |

## Remaining checks
Docker was absent. Remote GitHub Actions did not run. The workflow includes a result reproducibility check, local evaluation tests and browser automation. No repository or social content was published. The launch materials are drafts.

For a next study, compare immediate fallback and repair as independently randomized arms, adopt a separately versioned semantic scoring policy and recruit independent raters before claiming better factual performance.
