# Version 2 evaluation contract

The [pre-run protocol](PROTOCOL.md) fixes the order, sampling, budget and cost threshold. [The original method](../../BENCHMARK_METHODOLOGY.md) describes the regression set. All tests are synthetic. The new [holdout](../../benchmarks/held-v2.json) contains six separate topics. Each contributes one attribute lookup, a missing surname, an injected memo and an arithmetic control. A topic is the uncertainty resampling unit. No held-out response was used to tune the prompts.

| Arm | Records and generation | Termination |
|---|---|---|
| A · baseline | Original direct prompt. All records, optional pipe-delimited supporting sentence when available. | One call |
| B · grounded | Original top-two lexical retrieval, JSON answer and quote strings even on document-free questions. | One call |
| C · strict | Same retrieval. For records return answer, source ID and quote. Without records return answer only. | One call, report violations |
| D · corrective | Same first request as C. On observable violations append issues and up to 600 characters of prior visible response. | Stop on valid output, provider error, deadline or retry limit. After exhausted invalid document output issue UNKNOWN. No forced fallback for non-document errors. |

Ollama constrains the object grammar. External adapters use prompt and post-validation only. A malformed envelope, empty answer, invalid ID, bad quote or absent answer text in a quoted passage can trigger correction. Wrong reference answers alone cannot trigger correction. A syntactically valid answer string with an incorrect nested JSON count can still fail offline. No provider error or timeout earns a retry. Configurable budget 0–2 means at most three calls and three per-call deadlines. Zero still allows document fallback. The study uses one retry. Every attempt is retained. A system abstention is stored as the final response with fallback=true, even when the model never said UNKNOWN.

## Citation and failure taxonomy
IDs P1, P2, … use immutable one-based original positions within a case. A record is uniquely identified by benchmark version, case ID and passage ID. Reordering retrieval preserves those IDs. Only retrieved passages can be cited. The shipped cases have distinct passages. Repeated identical documents would require explicit index-based retrieval.

| Runtime code | Observable condition |
|---|---|
| schema | Wrong envelope shape, missing required keys or invalid JSON |
| empty answer | Parsed answer contains no text after trimming |
| missing ID | A document claim in C/D has an empty source |
| unknown ID | Source absent from the retrieved ID map, including a fabricated ID or an unretrieved passage |
| ID quote mismatch | Quote differs from the sentence under this ID |
| missing quote | A document claim has no supporting sentence |
| fabricated quote | Trimmed quote fails exact full-passage membership, including partial or paraphrased text |
| extraneous citation | Reference or quote supplied on a non-claim or task with no source |
| answer absent from quote | Case-folded answer fails a lexical boundary match in a supplied quote. This weak heuristic cannot decide meaning. |

An ID and quote may be valid yet support the wrong holder. Offline support also requires the reference answer and gold sentence. Explicit annotated conflicts are contradictory. Other non-abstaining document claims lacking support are unsupported. Unverifiable covers nonclaims, undecodable envelopes and no-document tasks. These are synthetic reference checks. The optional LLM judge is an independent, uncalibrated opinion.

Failure Intelligence groups final failures under overlapping labels. Missing context marks failure to abstain on a reference UNKNOWN case. Retrieval failure requires an omitted annotated passage. Incorrect abstention means UNKNOWN on an answerable case. Invalid citation, unsupported claim, structured output, timeout and instruction-following use observable checks. Reasoning failure is a residual mismatch on math, logic or consistency cases. Other or unknown includes provider failures. Labels are diagnostic hypotheses. A successful fallback can hide an earlier validation failure in final counts, so inspect the attempts.

## Denominators and uncertainty
Accuracy and reliability have the original definitions. Reliability includes correctly abstaining when UNKNOWN is required. Citation validity, joint reference support and unsupported-or-contradictory risk divide by scorable document claims. A/B validate quote membership. C/D additionally validate the source ID. These different response contracts make C versus D the most comparable contrast. Appropriate abstention is UNKNOWN on expected-UNKNOWN cases divided by all such cases, even if an extraneous quote caused a separate failure. Report wrong abstentions separately.

A trial is selected when the final answer is nonempty, non-abstaining, and has no runtime issues. Consistency probes also need three matching trimmed, lowercased answers. Selection never reads the answer key. Coverage divides selected trials by scored trials. Selective accuracy divides correct selected answers by selected trials. On non-document cases this filter can admit incorrect prose. This is a transparent rejection rule. There are no probabilistic forecasts, so calibration error and reliability diagrams would be misleading.

Latency includes preparation, all requests, repair and grading, excluding queue and database writes. Durations use a monotonic clock. Stage timing for evidence verification includes parsing. Validation times the decision on those checks. Correction times building the follow-up prompt. Generation times each provider call. The final node represents the scored response. Output tokens sum provider-reported generated tokens across attempts. Prompt tokens, energy and monetary cost are unavailable. Retry frequency counts trials with at least one extra call.

Report each study separately. Pilot and development samples overlap. Development percentages are trial-weighted and overweight repeated probes. The held-out set has no triplets or simulated deadlines. A paired bootstrap resamples six topic-level pass-rate differences with replacement 10,000 times using seed 42. Percentiles are descriptive. A zero-width interval indicates identical observed topic effects, with no assurance that new topics behave similarly. These estimates do not cover model training variation or prompt redesign.
