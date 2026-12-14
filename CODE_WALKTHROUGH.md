# Code walkthrough
Read in this order with a local Demo experiment open. Follow one injected question from the browser to the export.

| File | What to inspect | Question to answer before moving on |
|---|---|---|
| start.sh | Creates .venv, installs pinned dependencies, builds the browser assets and starts one worker | Why does a changed TypeScript file require a rebuild? |
| src/main.tsx | App, Workspace, refresh, submit, replay | How do a route and mode change reset the correct state? |
| src/metrics.ts | Trial, Stage, fresh, real, stats, research, selective | Which observations disappear before plotting? |
| lab/api.py | catalog, start, stage, changes, history, cancel, export | What does the API reject before starting a job? |
| lab/engine.py | Config, execute, trial and the begin/end helpers | Which work happens inside the retry loop? |
| lab/benchmark.py | build, prepare, fixture, normalize and grade | Which parts preserve v1 semantics? |
| lab/evidence.py | holdout, passages, instruction, parse, verify, evaluate and classify | Where does the expected answer first affect the live decision? |
| lab/providers.py | discover and generate | How does an Ollama schema differ from an external request? |
| lab/store.py | initialize, write, read and updates | Which state is durable and which is lost on a crash? |
| src/Mission.tsx | Mission, Trace, Compare, Failures and EvidenceTable | How are failed first attempts distinguished from final outcomes? |
| src/charts.tsx | Metrics, Charts, Board and Analysis | Why can a high consistency axis coexist with poor accuracy? |
| src/style.css | Sidebar, grids, breakpoints, keyboard focus and reduced motion | What happens at a 390-pixel viewport? |
| lab/judge.py | Separate one-event opinion tool | Why is its verdict excluded from score calculations? |
| research/v2/run.py | Local pilot, development and held-out sequence | Which settings are fixed and where are resources sampled? |
| research/v2/audit.py | Independent expected values and optional SQL comparison | Can the exported data be audited without a running model? |
| research/v2/analyze.py | Count-based metrics and paired bootstrap | What is the resampling unit? |
| research/v2/forensics.py | First-call equality and pass attribution | Did a repaired answer actually pass? |
| tests/test_lab.py | API validation, persistence, transport and replay | Does a demo identifier retrieve data from Live? |
| tests/test_v2.py | Citation boundary, terminal behavior and archive regrading | Can the correction loop use the answer key? |
| tests/metrics.test.mjs | Node checks of the browser reductions | Can a consistent wrong response still be selected? |
| tests/ui.spec.ts | Isolated Playwright user journeys | Can an operator inspect a specific correction and export it? |
| Dockerfile and .github/workflows/ci.yml | Build context and verification jobs | What still requires verification on another machine? |

## A worked trace
1. In Demo choose New experiment, all four pipelines, Held-out only, one repair. Run 96 trials. In Mission Control select event 10. It should be study-1-3 under corrective. Case index 2 rotates the order to C, D, A, B. Two earlier cases contribute eight events.
2. Open the first verification stage. The fixture uses a bogus ID deliberately. The actual quote may be present. The verifier rejects the ID independently. Look at the attempt's issues and follow the Correction stage to the second prompt.
3. Compare the next result with the first. The fixture intentionally repairs its ID. This exercises the workflow without predicting any model's ability. On a live trial, repair may succeed, fail or become a system abstention.
4. Export JSON. Locate events[9].attempts, trace, verification, response, fallback and failure. A blank failure string is a pass. A recorded failed intermediate check remains available after a successful final result.
5. In Python, load the file with json.load. Count events where simulated is false, then count those with no failure. Divide the latter by the former. Compare with the overview after selecting the same run. The report's per-arm denominators should be 24 each.

## Maintenance exercises
- Change a copied valid quote by one character and run the verifier test. Inspect the difference between a mismatch and a missing quote.
- Run the same demo case with zero repairs. Inspect whether the fallback policy changes a supported answer into an incorrect abstention.
- Add a new development-only case. Assign an immutable ID, a verifiable oracle and a counterexample. Version the snapshot. Keep old scoring and exports available before introducing new rules.
- Trace each data transfer before integrating an external provider. Start with a mock URL and a test-only transport. Exclude credentials and auxiliary reasoning fields from payload storage.
