A reliability score went from 3 passes to 20. The number of substantive answers that passed stayed at three.

That’s the result I’d lead with from AEGIS, an AI-assisted, local-first evaluation project.

Three local models faced the same 24 synthetic questions. A strict pipeline checked the answer, passage ID and quote. A corrective pipeline could try once more and then abstain if evidence checks still failed.

Across 72 corrective trials, all 17 extra passes came from appropriate abstention. The system also declined 31 questions it should have answered. Always saying UNKNOWN would have scored 18 passes.

That last comparison matters. The benchmark gives credit for knowing when to stop. It takes a separate coverage measure to see how often the system was useful.

The release package includes the recorded attempts, a browser walkthrough, a five-page technical report and scripts to reproduce the numbers. The next experiment should compare immediate abstention and regeneration independently.

#LLMEvaluation #AIEngineering #OpenSource
