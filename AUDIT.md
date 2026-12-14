# Independent review of AEGIS 1.0
**14 December 2026 · conducted before the 2.0 runs**

## Chain of evidence
All 52 files in the prior distribution matched the working tree byte for byte. The original app's 20 Python tests, two Node tests and Chrome workflow passed before modification. The browser workflow covered page navigation, demo execution, replay, mode separation and JSON export. It did not exercise a paid external endpoint or a Docker deployment. Reviewing a test is weaker evidence than testing every combination of parameters.

SQLite reported integrity_check = ok. Two completed live records each held 272 events with 8 simulated deadlines. Both event arrays matched the archived JSON in order, leaving 528 scored responses. No fixture appeared in the live runs. The old exports remain unchanged in research/. A read-only check is available through `python research/v2/audit.py data/live.db` on the machine containing those runs. Omit the argument to check just the source archive. The historical paper is [preserved here](research/ORIGINAL.md).

| Model | Arm | Answer match /132 | Full pass /132 | Correct but failed without documents | Correct but failed with documents |
|---|---|---:|---:|---:|---:|
| Qwen2.5 0.5B | A |34|33|0|1|
| Qwen2.5 0.5B | B |60|7|29|24|
| SmolLM2 135M | A |0|0|0|0|
| SmolLM2 135M | B |15|0|15|0|

## Why reliability fell
The client correctly counted exact-answer matches and events without a failure. The problem lies in interpreting those numbers. A and B had different output contracts. B asked for a quote field even without evidence. Qwen's first logic answer was correct but the quote repeated the question. The validator treated any nonempty quote absent from the documents as invalid. Removing that one issue after the fact would change the scoring protocol, so the study retains all failures.

- **Retrieval.** Every annotated gold passage survived the two-passage cutoff. No missing gold explains the observed citation failures. A distractor or injection sentence can still influence a response. Retrieval used no answer keys.
- **Model and prompt.** Full-sentence copying and encoding a nested JSON object as text were difficult for these small models. The model can place apparent evidence where it has none. The data cannot isolate ability, prompt wording and constrained decoding.
- **Parser.** The grounded envelope failed to decode on two SmolLM2 responses and zero Qwen responses. Wrong nested count values were also classified as schema failures, even if syntactically valid. Exact matching penalizes extra prose. It may reward a guess.
- **Citation semantics.** An exact source match alone cannot establish entailment. The original validator relied on an annotated passage and answer but lacked passage identity. Strict and corrective now bind the quote to a case-local stable ID and report structural validity separately from offline support.
- **Abstention.** UNKNOWN can be correct for missing evidence. It is excluded from the claim denominator. A low unsupported fraction may reflect very few attempted claims. The new report includes both denominators and wrong abstentions.

## Dataset audit and leakage
The original 112 cases contain 100 distinct question strings and 112 distinct question/document combinations. Twelve clean prompts recur with adversarial records. Keep those pairs together. None of the original cases qualifies as unseen after the earlier experiments. The version 2 study uses 24 additional questions without question or passage overlap. Repeated template structure still limits generalization.

The audit script independently recomputes arithmetic, parses malformed inputs, checks ambiguous holders and absent fields, extracts named source values and checks explicit logic keys. All 136 expected values passed. Logic assumes the stated premises, normal English and mutually exclusive color descriptions. Weaknesses remain. The larger integer is always first in the old consistency set, every malformed example is invalid, the badge fact occupies a predictable position, and abstention instructions disclose the required response token. These are shortcuts. Synthetic prompts and labels are publicly inspectable, so the holdout is a procedural split rather than a secret test.

Fixtures intentionally read answer keys. Live prompts do not receive reference metadata. The optional judge reads a reference only after the run. Temperature zero did not ensure identical first generations.

## Engineering findings
V1 reloaded every historical event on each poll and did not expose validation stages. Version 2 adds cursor-based polling, compressed responses, an isolated in-flight endpoint and persisted stage durations. No historical traces were invented. The original database schema accepts the richer event payload without a destructive migration. One initial history load is still large. The process lock is local to one worker. The app still has no remote-user access control, production retention policy or distributed scheduler.
