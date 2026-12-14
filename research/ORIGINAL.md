# When a correct answer fails validation
**14 December 2026 IST · Exploratory local study · Benchmark 1.0.0**

## Question and hypotheses
Does retrieval plus a constrained response format improve answer accuracy, citation support and full validation pass rate on small local models? The working hypotheses were that structured grounding would help all three and add latency. This was an engineering experiment without preregistration.

## Design
Two local models ran on an Apple M5 with 16 GB unified memory using Ollama 0.40.22. Each received the same ordered [case list](../benchmarks/v1.0.0.json). Baseline ran first within each case, followed by grounded. Each had temperature 0, a 96-token generation limit, a 2,048-token context setting and a 30-second deadline. Model digests, UTC timestamps and exact inputs appear in the [Qwen export](79e33b4d662143e3ae4c99f1f6e759af.json) and [SmolLM2 export](e56d68e226fb46c4a3784426bdff6037.json).

Of 544 events, 16 deliberate timeout simulations were excluded. Each row below covers 132 model calls. See the [scoring protocol](../BENCHMARK_METHODOLOGY.md). Run `python research/summarize.py` to independently aggregate the exports. The regression test re-creates the prompts and regrades all 528 model responses.

| Model | Pipeline | Correct | Full passes | Failed | Supported / scorable claims | Mean ms |
|---|---|---:|---:|---:|---:|---:|
| Qwen2.5 0.5B | Baseline | 34 (25.8%) | 33 (25.0%) | 99 | 0/42 | 134.65 |
| Qwen2.5 0.5B | Grounded | 60 (45.5%) | 7 (5.3%) | 125 | 5/35 | 186.56 |
| SmolLM2 135M | Baseline | 0 | 0 | 132 | 0/48 | 107.77 |
| SmolLM2 135M | Grounded | 15 (11.4%) | 0 | 132 | 0/46 | 187.60 |

## Interpretation
Qwen answered 26 more trials correctly but passed 26 fewer full checks. It supplied invalid or inadequate citations on 53 correct grounded answers. On the first logic question it answered yes and quoted the question itself. The task had no supplied documents, so the quote failed validation. This is a response-contract failure. It is weak evidence about the truth of the answer. The [recorder screenshot](../portfolio/recorder.png) shows the distinction.

Qwen's supported share rose from zero to 14.3% among scorable claims. Its claim denominator fell from 42 to 35, so comparing just the percentages would hide coverage changes. Grounded mean latency increased by about 52 ms. SmolLM2's 15 correct grounded answers were all repeated comparison questions with invalid quotes. No full reliability gain appeared for either model. These observations do not justify recommending the grounded pipeline as a universal improvement.

## Threats and next experiment
Baseline can fail exact match with a correct explanation. The grounded schema invites quotes even in non-document cases. Retrieval, instruction changes and grammar constraints vary together. Fixed order, model warm-up, template reuse and repeated calls limit statistical inference. There is no human adjudication, calibration study or independent sample of real-world tasks. The CLI judge played no part in scoring.

Next, independently toggle retrieval and structured decoding, randomize pipeline order by item, report per-case macro averages and uncertainty clustered by template, and ask blinded reviewers to score paraphrases. Compare a schema without quote fields on non-document tasks. Publish changed scoring as a new version and preserve these original records.
