# AEGIS · What a pass rate can hide

**Question**  
Can one corrective generation improve local language model reliability at a reasonable cost?

**Problem**  
In an initial Qwen experiment, 60 answers matched the reference but only seven passed every validation check. Twenty-nine correct responses failed citation checks on tasks without source material. A dashboard showing a single outcome could not explain the difference.

**Engineering intervention**  
AEGIS preserves the original records and adds task-specific schemas, stable source IDs, bounded correction and explicit system abstention. Mission Control shows real stage timings and attempts. An offline grader sees the answer key only after the policy finishes. A separate read-only browser build lets reviewers inspect the same records without model access.

**Evidence**  
Three small local models faced 24 held-out synthetic questions under four policies. Strict validation passed 3/72 trials. Correction passed 20/72. All 17 additional passes were appropriate abstentions. Answer coverage dropped from 62/72 to 24/72. Corrective answers matched the reference in 3/24 answered cases. Mean latency increased by 68–98% depending on the model.

**Decision**  
Keep the correction policy experimental. An always-abstain control would have passed 18/72. An offline replay of immediate fallback would have passed 21/72. Those controls justify a prospective study comparing refusal and regeneration independently.

**What remains uncertain**  
Exact-match scoring rejected two longer answers that stated the correct fact. Six synthetic topics do not establish real-world quality. Future work should use blinded semantic review and explicit costs for wrong answers and unnecessary refusals.

[Technical report](../research/AEGIS-report.pdf) · [Reconstructed outcomes](../research/v2/OUTCOMES.md) · AI-assisted development
