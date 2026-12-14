# Three-minute technical explanation

**0:00–0:35 · Introduce the contradiction**

“AEGIS is an AI-assisted reliability engineering platform. In its first local study, a small Qwen model got 60 grounded answers right, but only seven passed validation. That seemed suspicious. An audit of the SQLite records found that 29 correct answers lost credit for bad citations on questions with no documents. The evaluation contract was shaping the result.”

**0:35–1:15 · Explain the experiment**

“The original records are preserved. Version 2 compares four pipelines. Direct generation sees all passages. The original grounded pipeline selects two and asks for JSON. Strict validation adds source IDs and removes the quote field on tasks without evidence. The corrective policy gets the same first request, then a single repair opportunity. If document validation still fails, the system abstains. The repair prompt can only use issues observable at runtime. The reference answer is reserved for offline scoring.”

**1:15–1:55 · Show Mission Control**

“Each stage in this view corresponds to an actual worker event. A stable passage ID lets us check that a quote came from the retrieved record even if ranking changed its position. But an exact quote can still describe the wrong person. The dashboard separates citation validity from support. The worker saves the attempt, error, generation time and output tokens so a successful final response cannot hide a failed first attempt.”

**1:55–2:35 · Show the comparison**

“The held-out set contains 24 synthetic questions for each of three local models. Strict validation passed three of 72 trials. The corrective policy passed 20. The apparent gain came entirely from appropriate system abstention. It also abstained incorrectly 31 times. Mean latency increased by at least 68 percent for every model. The larger Qwen did best on full passes with direct generation. Two rejected repairs contained the right fact in a full sentence. That’s a limitation of the rubric.”

**2:35–3:00 · Make a decision**

“I would test immediate fallback before paying for regeneration. A retrospective replay suggests one extra pass without those retries. A new randomized experiment should separate repair from abstention and include blinded paraphrase review. The part worth defending is the audit trail, which lets us challenge both the model and the evaluator.”
