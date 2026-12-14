![AEGIS — AI Reliability and Intelligence Lab](portfolio/hero.png)

# AEGIS — AI Reliability & Intelligence Lab

**Don't just build AI. Prove that it works.**

[![Verification workflow](https://github.com/ishiduggal/AEGIS/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ishiduggal/AEGIS/actions/workflows/ci.yml)
[![MIT licensed](https://img.shields.io/badge/license-MIT-2eb892)](LICENSE)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-4789cf)](requirements.txt)
[![Node 24](https://img.shields.io/badge/Node-24-42586a)](package.json)

**[Explore the interactive lab](https://ishiduggal.github.io/AEGIS/) · [Read the five-page report](research/AEGIS-report.pdf) · [Inspect the raw runs](research/v2/results/) · [Get the release](https://github.com/ishiduggal/AEGIS/releases/tag/v2.0.0)**

AEGIS is a local-first workbench for evaluating small language models. Follow a citation from a source passage to a repair attempt and see exactly when the system chose to abstain. The browser demo runs without a model or an API key.

[Scoring definitions](research/v2/METHOD.md) · [Reconstructed outcomes](research/v2/OUTCOMES.md) · [Architecture](ARCHITECTURE.md) · [Engineering audit](PUBLICATION.md)

![Recorded AEGIS dashboard showing the four Qwen2.5 1.5B policies](portfolio/dashboard.png)

## What changed when the model got another try?

The corrective pipeline passed **20 of 72** held-out trials. Strict validation alone passed three. All 17 additional passes came from fallback abstention on questions with missing evidence. Neither policy delivered more than three substantive passes. Always returning UNKNOWN would have passed 18 trials.

| Policy | Full passes | Answer coverage | Correct among answers | Right / wrong abstentions | Mean time |
|---|---:|---:|---:|---:|---:|
| Direct |16/72|65/72|11/65|6 / 0|146 ms|
| Original grounded |10/72|68/72|19/68|2 / 0|282 ms|
| Strict |3/72|62/72|8/62|6 / 0|426 ms|
| Corrective |20/72|24/72|3/24|17 / 31|746 ms|

Each row covers 24 synthetic questions on each of three local models. Empty or undecodable outputs count as failures and fall outside both answer and abstention counts. Overall accuracy includes correct abstentions. Full passes also require compliant format and evidence. Raw coverage differs from the narrower validation-based selection metric.

The corrective policy exceeded the study’s 50% cost limit on every model. Some rejected responses included a correct fact in a longer sentence. [Read the trade-offs](RESEARCH_REPORT.md) before interpreting a score as a capability measure.

## Explore without a model

The static showcase includes three authentic held-out runs and a separate fixture playback. It uses the same React components as the local app. No backend, credentials or model service is needed to view a built copy.

1. Extract the separate showcase ZIP into an empty directory. From **that directory only**, run `python3 -m http.server 8780 --bind 127.0.0.1`. Open [the preview](http://127.0.0.1:8780/).
2. Under **Recorded**, select Qwen2.5 1.5B → AI Mission Control → event 7. Open the red verification node. Compare the model’s original output with the final system abstention.
3. Under **Fixtures**, open event 10. The intentional citation error and repair test the interface. They do not measure model quality.
4. Filter by policy in Failure Intelligence. Open Research Reports for denominators, latency and downloads.

To build the showcase from source, complete manual setup below and run `npm run showcase` with the Python environment active. Serve only the generated `showcase/` directory. [Static distribution notes](release/SHOWCASE.md)

![Browser walkthrough of the recorded study and fixture playback](portfolio/tour.gif)

## System architecture

```mermaid
flowchart LR
  UI[React and TypeScript] --> API[FastAPI]
  API --> W[Serial evaluation worker]
  W --> L[Local Ollama]
  W --> F[Fixture adapter]
  W --> DB[(Separate SQLite stores)]
  DB --> API
  W --> T[Stage snapshots]
  T --> UI
  E[Reviewed JSON exports] --> S[Static showcase]
  P[Precomputed fixtures] --> S
```

The static site contains only the compiled client, sanitized snapshots and report. The local evaluation service stays on loopback.

## AI execution pipeline

```mermaid
flowchart LR
  A[Evaluation Studio] --> B[FastAPI serial worker]
  B --> C[Select passages]
  C --> D[Generate]
  D --> E[Validate response]
  E -->|Budget permits| F[Build repair request]
  F --> D
  E -->|Final decision| G[Answer or abstain]
  G --> H[Offline reference scoring]
  H --> I[(SQLite)]
  I --> J[Mission Control and reports]
```

**Stack** · Python 3.12, FastAPI, Pydantic, HTTPX, SQLAlchemy, SQLite, Ollama, React, TypeScript, Vite, Recharts, Lucide, pytest and Playwright.

The original 112 cases are a development set. The held-out study used six new four-question topic blocks. It rotated policy order, bounded context and generation length, and measured per-attempt output tokens and elapsed time. The [frozen protocol](research/v2/PROTOCOL.md) and [methodology](research/v2/METHOD.md) explain the paired bootstrap and scoring rules.

![Mission Control showing actual attempts and the final fallback](portfolio/mission.png)

![Strict validation failures in the recorded study](portfolio/patterns.png)

## Verification

**47 tests passed locally** across 38 Python tests, six Node analytics checks and three Chrome journeys. The workflow badge above reports the actual GitHub Actions state. The local suite checks the citation oracle, bounded retries, abstention control, archive parity, mode isolation and static demo. [Test setup](#manual-setup-and-verification)

## Limits and participation

This single-user tool assumes a trusted workstation. Keep the API on loopback. Records contain plaintext prompts and responses. The study is small, synthetic and unreviewed. Exact matching penalizes paraphrases. Lexical checks cannot establish entailment. No confidence probabilities are claimed. Check the workflow badge for hosted CI. Docker has not been tested locally.

AI assistance was used for code, experiments, review and writing. Local observations and repeatable tests support the claims. Contributors should follow [CONTRIBUTING.md](CONTRIBUTING.md), include a regression test and preserve historical records. Read the [seven-day roadmap](LEARNING_WEEK.md) to get started. [MIT license](LICENSE)


## First launch
Use Python 3.12, Node 24 with npm, and a POSIX shell. From this directory run

```sh
./start.sh
```

Open [localhost on port 8765](http://127.0.0.1:8765). The launcher creates a virtual environment, installs locked dependencies on first use, builds the React client and starts one Uvicorn worker. Initial installation needs internet. Use `PORT=8800 ./start.sh` for a busy port. Stop with Ctrl+C.

* **Without a model** select Demo → New experiment → Run experiment. This runs deterministic fixtures including intentional errors in an isolated database. Timings measure local fixture execution.
* **With Ollama** launch the desktop app or run `ollama serve` once. In a separate shell run `ollama pull qwen2.5:0.5b`. Switch to Live, open Evaluation Studio and click Discover. Select one model, all four pipelines and Development only. Use Held-out only for a separate run. Another small model is `smollm2:135m`. Downloads consume disk space. Cloud-backed entries are excluded.
* **Inspect** a run in Model Arena. In AI Flight Recorder choose Failures, search by case and replay with a different temperature. Replaying a consistency case runs the complete triplet. Export from Research Reports. Fresh clones start empty. The archived exports are never seeded as local trials.

## Reproduce the analysis
From the project root use Python 3.12. No model or credentials are needed to inspect the archived results.

    python3 research/v2/audit.py
    python3 research/v2/outcomes.py
    python3 research/v2/analyze.py
    python3 research/v2/forensics.py

With the server running, the virtual environment active and a local Ollama model installed on macOS, replicate the [protocol](research/v2/PROTOCOL.md) into a new directory. This executes hundreds of local requests and stops the named model after the held-out set. It never downloads weights.

    python research/v2/run.py data/replication qwen2.5:0.5b

Separate local studies used smollm2:135m, qwen2.5:0.5b and qwen2.5:1.5b. Match the digests in each export before attempting replication. The machine log is [resources.csv](research/v2/results/resources.csv). Columns are run ID, Unix seconds, committed events, macOS memory_pressure free percentage, sum of Ollama loaded sizes in bytes and number of loaded models. The measurements are sampled every few seconds. They are not peak RAM measurements.

## Manual setup and verification
```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run build
python -m pytest -q
ruff check lab tests research release
npm test
python -m uvicorn lab.api:app --port 8765 --no-access-log
```

The browser suite uses installed Google Chrome locally, a separate server on 8791 and .testdata/. With no Chrome use `npx playwright install chromium` then `CI=1 npm test`. Rebuild after editing the UI. Run from the repository root. No paid API is required.

## Configuration
Environment variables are read at server start. To use a trusted local file, copy .env.example to .env, edit it, then run `set -a; . ./.env; set +a` before launch. Only source files you control. The keys remain server-side. External evaluation requires an HTTPS chat-completions URL, model ID and explicit model selection. Provide EXTERNAL_KEY for authenticated endpoints. An external service will receive synthetic prompts and evidence. Do not prefix secrets with VITE_. Keep OLLAMA_URL on loopback for local use.

Docker Desktop alternative, untested here

```sh
docker build -t aegis .
docker run --rm -p 127.0.0.1:8765:8765 -v aegis-data:/app/data aegis
```

The container uses host.docker.internal for Ollama. If host Ollama is inaccessible use the native launcher or demo mode. Keep the service private.

## Troubleshooting
* No models — check `ollama list` and `curl http://127.0.0.1:11434/api/tags`. Check OLLAMA_URL, download a local model and rediscover. Missing tags and an unreachable server both yield an empty list.
* Provider failures — try one short case with a longer timeout. Use a model supporting structured JSON and disabled thinking. Check the provider independently. Errors deliberately omit response bodies.
* Missing UI — build before starting the server. Refresh after restarting. If caches are stale reinstall with `npm ci`.
* Interrupted jobs — completed events survive. Replay from History. Back up the data directory with the service stopped before upgrading. A newer SQLite user_version is rejected.

[Architecture](ARCHITECTURE.md) · [API](API.md) · [Method](BENCHMARK_METHODOLOGY.md) · [Learning guide](LEARNING_GUIDE.md) · [Audit](PROJECT_STATUS.md) · [Portfolio](portfolio/README.md) · [Contribute](CONTRIBUTING.md) · [Security](SECURITY.md)
