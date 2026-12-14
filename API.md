# REST API
Open [Swagger UI](http://127.0.0.1:8765/docs) or [OpenAPI JSON](http://127.0.0.1:8765/openapi.json) after launch. The interactive docs may need network assets. Use the command below for writes, which require the custom X-Aegis header.

All paths start with `/api/{mode}`. Mode is live or demo.

| Method | Path | Result |
|---|---|---|
| GET | /catalog | Version, held-out IDs, model digests, cases and reference answers |
| POST | /runs | 202 and new id |
| GET | /runs | Latest first, including config, total, status and ordered events |
| POST | /runs/{id}/cancel | Cancellation request for a running or queued job |
| GET | /runs/{id}/json | One complete run including prompts |
| GET | /runs/{id}/csv | One row per event with configuration, arrays and objects encoded as JSON |

```sh
curl -X POST http://127.0.0.1:8765/api/demo/runs \
 -H 'Content-Type: application/json' -H 'X-Aegis: 1' \
 -d '{"models":["Fixture v1"],"cases":["context-01","injection-01"],"pipelines":["baseline","grounded"],"temperature":0,"timeout":30,"limit":96}'
curl http://127.0.0.1:8765/api/demo/runs
```

Pass 1–4 discovered models, a nonempty unique list of case IDs and one to four unique pipelines (baseline, grounded, strict, corrective). Temperature ranges from 0 to 2, timeout from 1 to 180 seconds and generation limit from 8 to 512 tokens. Replay submits a fresh config with optional parent ID as provenance. Parent is a client annotation. It does not restore historical weights.

Poll status and events.length / total. Each event contains a timestamp, case, category, repeat, model, pipeline, prompt, docs, expected answer, response, parsed answer, correct flag, evidence label, failure string (empty on pass), errors, ms, optional tokens and simulated flag. CSV guards formula-like strings with an apostrophe. Prefer JSON for exact text.

403 indicates missing write header, 404 unknown export, 409 inactive cancellation, 422 invalid config and 429 full queue. The custom header is a browser request guard, not authentication.

## 2.0 extensions
GET /api/{mode}/updates?after=0 returns {runs, cursor}. Supply the previous cursor on the next poll. Append each run's returned events in order and replace its status. Cursors are scoped to one database. Reload on database replacement. GET /api/{mode}/stage/{key} returns an in-flight trial snapshot for that workspace or an empty object. Fast stages may finish between polls. The complete trace is stored at commit.

POST /runs accepts retries from 0 through 2, default 1. Only corrective can regenerate. Case order determines the cyclic pipeline start. The context setting of 2048 applies to local Ollama. For example, send the following with the same X-Aegis header as above.

    {"models":["Fixture v1"],"cases":["study-1-3"],"pipelines":["strict","corrective"],"retries":1}

Version 2 event additions include split, passages, trace, attempts, retries, verification, labels and fallback. Response may contain final system abstention. The attempts array preserves provider-visible answers. Legacy runs lack these fields. Replaying a legacy run uses the current evaluator. The source record is unchanged.
