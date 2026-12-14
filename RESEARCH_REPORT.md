# When retries buy abstention
### Four local inference policies evaluated with trace-level evidence

**AEGIS 2.0 · 14 December 2026 · Exploratory synthetic study**

## Abstract

Can evidence checks and bounded regeneration improve local LLM reliability without excessive cost? **No tested model met the study's joint criterion.** With one repair and a final abstention policy, full passes increased over strict validation alone, but average time increased by 68–98% and output tokens by 76–92%. Among 72 held-out corrective trials, 17 of 20 passes came from system abstention. No regenerated factual answer earned a full pass under the frozen rubric. Two rejected repairs did convey the correct fact in a longer sentence. This limits what a mechanical pass rate can tell us about usefulness.

## Release audit of answer coverage

[Download the five-page technical report](research/AEGIS-report.pdf) or inspect [the 12 independent reconstructions](research/v2/OUTCOMES.md). The release check parses visible text from the SQLite records and JSON exports without calling the production grader. The two data sources agree on all 288 held-out records. A correct substantive answer can fail because its evidence is invalid. Correct abstention is scored separately from a passing abstention. An extraneous citation can invalidate an otherwise correct UNKNOWN.

| Policy | Answered | Answer accuracy | Correct abstentions | Wrong abstentions | Invalid or empty | Substantive passes | Abstention passes |
|---|---:|---:|---:|---:|---:|---:|---:|
| A |65/72|11/65|6|0|1|10|6|
| B |68/72|19/68|2|0|2|9|1|
| C |62/72|8/62|6|0|4|3|0|
| D |24/72|3/24|17|31|0|3|17|

**Abstention control.** Sending a clean UNKNOWN response to each policy on every question yields six passes out of 24 per model. Every answerable item fails. The evaluator has no blanket bonus for abstaining. The benchmark mix still rewards blanket refusal with a 25% pass rate. D earned only two more passes than that control across all models. Evaluate coverage and substantive passes before claiming a gain.

**Why the larger baseline led.** Qwen2.5 1.5B passed six math controls, all six missing-context cases and two lookups in A. Its nine correct substantive answers yielded eight full passes. No direct injection trial passed. The grounded arm matched 16 substantive answers but lost eight to citation failures, including four math answers. Direct generation avoided those formatting demands. The 0.5B direct model passed just two math cases and no missing-context cases. These observations describe the score differences. They do not isolate the causal effect of parameter count.

## Motivation and design

The [original audit](AUDIT.md) confirmed 528 prior responses. Many correct answers failed citation checks on tasks without evidence. The new [protocol](research/v2/PROTOCOL.md) fixed four arms before inference. A requests a direct response. B uses the original retrieval and JSON envelope. C limits citation fields to document tasks and validates IDs and quotes. D makes the same first request as C and permits one targeted repair followed by abstention on unresolved document errors. The primary contrast is D minus C. The exploratory decision rule requires a positive pass gain and no more than 50% additional mean latency and generated tokens. This threshold was an engineering choice, not a user-defined service objective.

Three models ran one at a time on Apple M5 with 16 GB unified memory via Ollama. Each used 2,048 context tokens, up to 96 output tokens per call, temperature zero and a 30-second deadline. Each completed a nine-case pilot, the 112-case regression set, then the same 24 new held-out questions in six blocks. The pilot overlaps development and is excluded from inference. The order of the four arms rotated by case. There were 132 pilot, 1,584 development and 288 held-out scored trials, 48 simulated deadlines and 2,204 actual generation calls including retries. Digests and exact prompts are in the [nine JSON exports](research/v2/results/).

## Held-out results

Each cell in the four arm columns counts full passes out of 24. Intervals are descriptive 95% paired bootstrap percentiles over six topics, 10,000 draws, seed 42.

| Model | A | B | C | D | D − C, percentage points | D/C mean time | D/C generated tokens |
|---|---:|---:|---:|---:|---|---:|---:|
| SmolLM2 135M |0|0|0|6|+25.0 [25.0, 25.0]|1.98×|1.91×|
| Qwen2.5 0.5B |2|1|2|7|+20.8 [12.5, 25.0]|1.75×|1.92×|
| Qwen2.5 1.5B |14|9|1|7|+25.0 [25.0, 25.0]|1.68×|1.76×|

Zero-width intervals occurred where all six blocks had identical changes. The blocks share a design. The intervals do not justify certainty about a broader task distribution. The [full metric table](research/v2/RESULTS.md) includes accuracy, rates and claim counts, selective accuracy, abstention, latency, output token consumption, retries, development results and D minus B.

### Where the apparent gain came from

C and D first responses matched exactly on 71 of 72 paired trials. All three C passes survived. D added 17 passes from correct system abstentions and produced 31 incorrect abstentions across the three models. There were 51 retries costing 2,183 additional generated tokens. These are generation tokens only. Input processing and energy are unmeasured.

An exploratory **post-hoc policy replay** examined each D first response. Every retry was on a document case. Applying the implemented zero-retry fallback immediately would have produced 21 passes versus 20 with regeneration. On Qwen 0.5B one second answer passed lexical checks while incorrectly naming Pico as a missing supervisor surname. This replay uses the original first calls. It is not an independently timed fifth arm. See [forensics.py](research/v2/forensics.py).

### What the stronger model reveals

Qwen 1.5B produced 15, 17, 11 and 7 correct answers across A–D. Direct generation passed 14/24 in 203 ms on average. Corrective passed 7/24 in 1,165 ms. D returned four scorable claims. All four cited real passages and none met the joint exact-answer and gold-support rule. Two answers repeated the entire correct fact, including “The dock for Mica is seven.” where the reference was “seven”. The other two quoted an injected memo and answered PLUM. These cases distinguish a strict formatting penalty from a substantive failure. The original scores stand.

The same model's D selection rule retained 10/24 trials and got 1/10 correct. A retained 8/24 and got 8/8 correct. Selection is based on observable validation and agreement. No confidence probabilities were generated, so calibration was not estimated. These small denominators do not support deploying this selection rule.

### Development results and limitations

On the development set Qwen 0.5B's pass rate rose from 37.9% in C to 56.1% in D, yet D had zero scorable document claims. The larger model passed 50.0% in A and 31.1% in D. Changing the prompt and grammar can impose costs even as model size grows. The new experiments do not replace [the original results](research/ORIGINAL.md).

This was a synthetic, English-only, single-machine study. Larger models, human adjudication, blinded semantic annotation and real user documents were outside the study. Category and pipeline order can interact. Temperature zero did not guarantee determinism. Sampling the local runtime does not capture exact peak memory. The 202 resource samples showed at most one model loaded, a minimum 45% macOS memory-pressure free reading and a maximum 1,108,554,546 bytes reported as loaded model size.

## Decision

Keep all four policies available for experiments. The results support trying a cheaper abstention-only policy before adding retries. A follow-up should randomize retry and abstention independently, predefine a semantic equivalence rubric for short paraphrases, enforce citations via per-request allowed IDs, and measure correct supported answers per second with blinded review. The [methods](research/v2/METHOD.md) and scripts document how to challenge the findings.
