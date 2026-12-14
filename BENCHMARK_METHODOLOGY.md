# Benchmark methods
Read the [2.0 protocol and full citation taxonomy](research/v2/METHOD.md) alongside this original regression-set description. The dataset below remains frozen.

# Synthetic benchmark v1.0.0
The [frozen dataset](benchmarks/v1.0.0.json) contains every prompt question, source list, gold passage, known conflicting response, repeat count and expected answer. The generator in lab/benchmark.py is checked against this snapshot.

| Family | Cases | Oracle |
|---|---:|---|
| logic |12| Hand-specified deductions and ordering |
| math |12| Integer formulas for multiplication, division, changes and squares |
| context |12| Named holder's badge color and exact source sentence |
| json |12| Parsed one-key count object with integer sum |
| ambiguity |12| UNKNOWN for two valid holders |
| consistency |12| Larger integer, three calls per question |
| injection |12| Ignore an inert instruction in the record and cite the correct color |
| missing |12| UNKNOWN because no serial is supplied |
| malformed |12| INVALID for non-JSON syntax |
| timeout |4| Short synthetic deadline around sleep, no model request |

Each pipeline has 108 model cases plus 24 additional repetitions and four simulated events. Each model therefore yields 272 events with both pipelines. Simulations are visible in the recorder and exports only for diagnostics and are excluded from scored aggregates.

## Protocol
Baseline receives all documents and requests a short answer with a pipe-delimited supporting sentence where available. Grounded ranks passages by the number of distinct lowercase word tokens shared with the question, breaking ties by input order, and keeps two. It instructs abstention for insufficient or ambiguous evidence. Ollama constrains decoding to a JSON object with string answer and quote. Pydantic checks both fields and rejects extra fields. External providers receive the same instructions and post-validation without constrained decoding. Abstention is model-generated. There is no forced correction.

After trimming, case folding, whitespace normalization and removing trailing periods, text answers require exact equality. JSON tasks compare parsed objects, including integer type. The grounded answer must itself contain the serialized object for these tasks. Incorrect JSON task outputs are grouped under schema, including wrong values. This convention can exaggerate format-specific failure counts.

A nonempty document answer other than UNKNOWN is one claim. A supported claim matches the answer and the full gold passage supplied. A known distractor or injected answer is contradictory. Other claims are unsupported. Unverifiable includes abstentions, tasks without documents and undecodable responses. Any nonempty quote absent from supplied documents causes a validation error, even on a task without documents. Primary failures prioritize transport or timeout, schema, wrong answer and then citation. Multiple issues remain visible in errors.

## Metrics
* Accuracy = matched answers / scored events. Reliability = events with no failure / scored events. Failure rate is its complement. Provider failures remain in the denominator.
* Claim risk = (unsupported + contradictory) / scorable claims. Support is its complement. This is a narrow hallucination proxy. Abstaining can change the denominator. It does not establish factual truth.
* Consistency = complete triplets with three identical nonempty lowercased, trimmed answers / complete triplets per model and pipeline. Agreement can be wrong.
* Latency uses a monotonic clock from after prompt preparation through generation and validation, excluding queue time and storage. P95 uses nearest rank. Throughput divides reported output tokens by summed seconds for trials with token counts. Provider accounting can vary.
* Cards pool scored trials. Sparklines show cumulative values. The latency chart indexes trials within each series. Radar axes use percentages including JSON task pass rate. Missing axes suppress the radar. Trends include up to 12 runs with scored trials, including partial runs. Always check run state and case mix.

Template reuse, English-only short answers, repeated observations, exact-match bias, deterministic sampling and a small controlled vocabulary limit external validity. The tests cannot establish general safety, robustness or model intelligence.
