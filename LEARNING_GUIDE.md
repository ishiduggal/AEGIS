# A guided walk through AEGIS

Start with a single example. Open Stress Testing Lab, find context-01 and read the records. Atlas has a blue badge. A different holder has a black badge. A model can answer blue yet quote the wrong record. This is why AEGIS tracks answer correctness and supporting evidence separately.

## 1. Follow the request
In src/main.tsx, App tracks the URL fragment (the part after #) and Live or Demo mode. Changing mode recreates Workspace so local selections cannot leak across databases. Workspace fetches a catalog, builds a Config and posts it. React updates the screen when the stored run changes. The API returns an identifier quickly. The browser periodically asks how many events have arrived. This is polling. It is simple for one user but wastes bandwidth as history grows.

lab/api.py checks the mode, model names and case IDs. Config in lab/engine.py uses Pydantic to reject invalid fields and bounds. For a paired context-01 run the total is one case times two pipelines times one model. For consistency-01 multiply by three. Queuing returns HTTP 202, meaning the server has accepted the work.

## 2. Build and retrieve
lab/benchmark.py creates immutable Case records from small, reproducible templates. The expected answer and gold sentence belong to the evaluator. The provider receives only a prepared prompt. To add a category, add a case builder, choose a testable oracle, bump VERSION, save the dataclass list as benchmarks/vVERSION.json and update the snapshot test and docs. Keep prior versions available for historical analysis.

prepare converts each sentence into a set of lowercased words. Shared unique words contribute one point each. A sentence mentioning Atlas, badge and color beats a generic badge sentence. The stable sort preserves order on ties. Keeping two reduces input length but can drop relevant information. This cannot resolve synonyms or determine truth. Sorting d short documents takes roughly d log d comparisons after tokenization.

## 3. Run a trial
lab/engine.py awaits network I/O so FastAPI can handle progress reads and cancellation while inference runs. An asyncio lock lets one experiment at a time use the provider. Tasks waiting for the lock are queued. A timeout bounds each call. A cancellation stops future trials. A simulated timeout deliberately lets a short deadline expire around sleep.

lab/providers.py separates discovery and generation. Ollama tags identify local models. Their digest is a fingerprint of the installed weights and is checked again before a model starts. External chat completions use different request and response shapes. Both adapters return only visible text and output token count. A deterministic fixture uses known answers and deliberately fails selected cases to exercise the UI. Its scores have no scientific meaning.

## 4. Read the verdict
grade splits the baseline answer at the first pipe. Grounded responses must pass the Envelope schema. A schema validates shape. It cannot guarantee the content. Try blue with the exact Atlas sentence, blue without a quote, black, then UNKNOWN. Their evidence labels should be supported, unsupported, contradictory and unverifiable. UNKNOWN is the correct answer on a missing serial question. Test the rules in tests/test_lab.py before changing them.

The optional CLI is a separate opinion. With the local SmolLM2 model installed and no benchmark running, try

```sh
python -m lab.judge research/79e33b4d662143e3ae4c99f1f6e759af.json 1 smollm2:135m
```

This uses a one-based event number and prints a verdict to standard output. The judge can be biased or influenced by quoted text. Its output never updates a run.

## 5. Persist and replay
lab/store.py defines tables using SQLAlchemy Core, which builds SQL in Python. SQLite writes to a file. One transaction per event means a restart can lose an in-flight call but preserve earlier results. Read the JSON export and locate the run's config, model digest and first event. Replay copies selections into an editable form and saves a new run linked by parent ID. Different weights, provider versions or hardware may change an answer even at temperature zero.

## 6. Check the charts
src/metrics.ts filters simulations, groups by model and pipeline and computes ratios. For 10 scored answers with six correct and two of those failing citations, accuracy is 60% and reliability is 40%. This arithmetic example is independent of the recorded study. A zero denominator yields a dash. Repeat consistency compares strings, so three identical mistakes can earn perfect consistency.

src/charts.tsx converts the reductions into Recharts series. Compare the raw counts with research/summarize.py. If a claim-risk percentage looks better, inspect how many answers became unscorable. The most useful interview demonstration is tracing a surprising percentage back to an individual stored response.

## 7. Extend safely
To integrate another runtime, adapt discovery and generation in lab/providers.py, reserve an unambiguous model prefix, require explicit external selection and add a mock transport test. Never log request headers or hidden fields. Before scaling, replace full-history polling with paginated metadata and a per-run events cursor. Keep immutable snapshots so a later evaluator cannot silently rewrite older results.

## 8. Understand the new architectures
The direct and original grounded arms are A and B. In C and D a task without records no longer asks the model for a quote. Asking for an irrelevant field created avoidable errors. A document task now asks for an answer, a source ID and a sentence. Read lab/evidence.py from passages through classify. Match P2 back to the second original record even when retrieval moves it to first place.

A model could cite a real sentence about the wrong person. This is why a mechanically valid citation and a supported answer are separate. To see the difference, inspect test_fact_and_id in tests/test_v2.py. The verifier checks observable properties such as ID membership, quote equality and answer words. The evaluator later checks whether the correct person and fact were supplied. Runtime validation is intentionally weaker than the reference oracle.

## 9. Trace a bounded repair
In lab/engine.py, trial starts with the first request. A budget of one permits two total generations. The second prompt includes the first response and specific violations. There is no reference answer in this feedback. If validation still fails on a document task, the system can abstain. The response field then shows the system decision. The last element of attempts is what the provider actually returned.

A correction stage measures prompt construction. The following generation stage measures the expensive part. Add the tokens across attempts and compare total elapsed time. A success after two calls can be slower than a single failure. A provider timeout ends the trial. It is not evidence that the question was unanswerable.

## 10. Interpret uncertainty
Imagine ten eligible cases. Six responses pass a runtime filter and four of the retained responses are correct. Coverage is six tenths. Selective accuracy is four sixths. Neither number says that the next answer has a particular probability of being correct. AEGIS also checks repeated-answer agreement for consistency probes. A consistently wrong model can still pass the filter.

Open Failure Intelligence and compare Invalid citation with Unsupported claim. One trial can belong to both groups. Adding those counts overstates the number of failed trials. To find failures that recovered, open the attempts of a passing corrective trial. Look for the difference between an accepted new answer and a fallback.

## 11. Reproduce a research conclusion
Run research/v2/audit.py to check the case oracles and archived event identities. Run analyze.py in that folder from the repository root by using its full relative path. For a single held-out row, multiply the pass fraction by 24 to recover the count. Compare corrective and strict on each topic's four questions. The bootstrap takes six of those topic differences at random with replacement and computes a new average, repeating this 10,000 times. The interval describes variation among the observed topics. It cannot tell you how the platform behaves on long legal or medical records.

Finally run research/v2/forensics.py to separate accepted answers and fallback abstentions. Before recommending an architecture, ask how many correct supported answers were actually delivered and how many extra generation calls were spent. The complete [module map](CODE_WALKTHROUGH.md) includes a hands-on walkthrough and extension exercises.
