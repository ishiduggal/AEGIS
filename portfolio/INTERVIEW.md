# Thirty interview questions and answers

## Opening demonstration

Open event 7 of the recorded 1.5B run. Explain why a technically correct UNKNOWN failed validation and why the system fallback passed. Then show the answer coverage table. Prepare to defend both the 25% always-abstain control and the difference between a matched answer and a fully supported one. Use the [ownership roadmap](../LEARNING_WEEK.md) to practice changing and testing a rule yourself.

## Research design

**1. What question does AEGIS answer?**  
Can a bounded repair policy produce more reliable responses at a cost worth paying? Separate the value of refusing an unanswerable question from the value of fixing an answer.

**2. Why did version 1 need an audit?**  
Qwen got 60 grounded answers right and passed seven full checks. The audit traced 29 citation failures on correct answers to prompts with no documents. Averages alone conceal this contract mismatch.

**3. How do you know the 528 responses existed?**  
The independent audit compared the two original SQLite event arrays and metadata with their raw exports. It excluded 16 simulated timeouts from 544 events. The regression test replays scoring on the remaining responses.

**4. Why keep the original benchmark?**  
It is useful for regressions and comparison with prior behavior. It has already influenced development. A new topic-based set provides a cleaner test of the frozen policy.

**5. Are there duplicate questions?**  
Twelve question texts intentionally appear with both clean and injected passages. The full question/document pairs differ. Splitting those pairs between development and evaluation would overstate independence.

**6. What leakage risks remain?**  
Names and facts differ across splits, but templates and answer conventions are similar. Models may exploit position, frequency or instructions. Public synthetic questions cannot establish broad generalization.

**7. Why choose C versus D as the primary comparison?**  
They use the same initial prompt, schema, context and sampling settings. D adds bounded repair and abstention. A and B change several other variables.

**8. Does D isolate the effect of regeneration?**  
No. It changes two things. A stronger design crosses retries on/off with forced fallback on/off. Attempt records let us describe which responses were accepted, without identifying a causal effect of each component.

**9. Why rotate pipeline order?**  
It distributes first-call position. It does not eliminate thermal, cache or category effects. The held-out block repeats the same four task types, so order remains associated with task type.

**10. What counts as an independent observation?**  
The reported unit is a trial. For uncertainty the topic is the resampling unit because cases share vocabulary. Several trials of the same question are correlated.

## Evidence and uncertainty

**11. What is a valid citation?**  
For strict responses the case-local ID must refer to a retrieved passage and the quote must match that passage after trimming. A and B only have a quote field or delimiter.

**12. Can a valid citation still be wrong?**  
Yes. A real sentence about a different badge holder can support a different answer. Offline grading also checks the requested answer and designated source.

**13. Why use stable IDs?**  
Ranking changes display order. Assigning P1 to the first retrieved result would make the ID unstable. AEGIS uses the original case position and stores the map.

**14. What does retrieval score?**  
It counts shared distinct lowercased word tokens. The top two passages survive, with original order breaking ties. Short lexical queries can miss paraphrases.

**15. How do you avoid giving the correct answer to D?**  
The verifier receives the raw response, pipeline name, retrieved strings and ID map. Only after generation ends does the scorer receive the answer key. A test uses an incorrect but plausible citation to confirm no oracle-driven retry.

**16. Why measure accuracy separately from reliability?**  
An answer can match the reference while violating its response format or evidence contract. The second measure rejects such cases. Neither guarantees real-world truth.

**17. How can claim risk be misleading?**  
One valid citation out of one remaining claim is fragile evidence. Always report the claim count, joint support, abstention behavior and coverage.

**18. What is selective accuracy?**  
It is the fraction of correct answers among trials retained by an observable acceptance policy. A policy can raise this number by declining harder tasks, so also report the fraction retained.

**19. Why omit calibration error?**  
The system has a binary selection heuristic and no validated forecast probabilities. To assess probability calibration, first collect independent labeled predictions and compare predicted and observed frequencies on a separate sample.

**20. What does a zero-width bootstrap interval mean here?**  
All six observed topic effects may be identical. Resampling them cannot produce a different mean. It tells us little about unseen topics or model families.

## Systems and delivery

**21. How is termination guaranteed?**  
D has at most two additional calls. Each has an asyncio deadline. A terminal provider error stops the loop. Exhausted document failures can become UNKNOWN. A timeout does not guarantee immediate remote cancellation.

**22. What makes Mission Control truthful?**  
The worker appends timestamped stages where code actually runs. The UI polls active state and then reads committed traces. Skipped steps and missing legacy traces are labeled.

**23. Why serialize models?**  
It limits overlapping inference and contention on shared memory. The study runner stops a model between runs for different models. The app's worker lock alone cannot force Ollama to unload cached weights.

**24. How does the system recover after interruption?**  
Each completed event is a separate transaction. Startup marks active runs interrupted. Replay creates a new experiment, preserving committed observations. In-flight calls may be lost.

**25. Why use an event cursor?**  
The browser initially needs history. Later it requests rows with a larger SQLite event ID, plus current run states. It avoids retransmitting accumulated raw traces during every poll.

**26. What is the security boundary?**  
A trusted workstation. The app uses host filtering, a browser write guard and explicit external configuration. It has no user authentication. Local files and exports are plaintext.

**27. How do you test failure behavior without a paid provider?**  
Use deterministic fixtures, synthetic timeouts and a mocked HTTP transport. Check real local generation separately. Keep all fixture data in its own database.

**28. What does token cost leave out?**  
It counts generated tokens across requests. It omits input tokenization, energy, memory bandwidth and any price. A longer correction prompt can add substantial work even for short output.

**29. How would you scale this beyond a laptop?**  
Introduce authenticated project boundaries, a durable job queue with leases, per-device admission control, paginated histories, encrypted storage and idempotent trial keys. Measure worker crashes and duplicate processing.

**30. What was AI-assisted?**  
Codex assisted with design, code, execution, testing and documentation. Explain the parts you personally reviewed and reproduce a failure live. Avoid claiming independent authorship or publishing a result you cannot trace.
