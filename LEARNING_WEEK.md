# Seven days to own the code

Work in a disposable copy or branch. Give yourself 45–75 minutes per day. Spend the first 30 minutes reading and coding without generated answers. Predict one result before every run. Keep a review log with your prediction, observation, patch, test and remaining uncertainty.

## Day 1 · Follow one request
Read start.sh, src/main.tsx and lab/api.py. Run the local app in Demo. Select one case in Stress Testing Lab. Follow it from the browser request to the database. Draw the boundaries from memory.

- **Exercise** Write a Python client that lists case IDs from /api/demo/catalog and counts them by category.
- **Debug** Send an invalid case ID with X-Aegis set, then remove the header. Explain 422 versus 403.
- **Build** Print the expected event total including repeat counts before submitting.
- **Defend** Why does a successful POST return 202? Show that it does not guarantee a passing response.

## Day 2 · Check an answer key
Read lab/benchmark.py, lab/evidence.py and research/v2/audit.py. Choose a math probe and recompute it manually.

- **Exercise** Find the 12 repeated question texts. Compare their documents.
- **Debug** Discover why choosing the first number can pass the consistency family.
- **Build** Write two private practice cases with opposite operand order and test them in a separate test file. Leave the frozen snapshots untouched.
- **Defend** Why should related questions stay in the same split?

## Day 3 · Separate a citation from support
Read parse, passages, verify and evaluate in lab/evidence.py. Draw a truth table for a real ID, an exact quote and a correct answer.

- **Exercise** Change one character in the quote of context-01 and inspect every issue.
- **Debug** Construct a structurally valid answer that quotes the wrong badge holder.
- **Build** Add a parameterized test for an existing but unretrieved source. Verify it cannot pass.
- **Defend** Why is the offline answer key withheld from repair?

## Day 4 · Own the retry loop
Trace trial in lab/engine.py and generate in lab/providers.py. Use pytest’s monkeypatch to supply returns without a paid service.

- **Exercise** Predict calls and maximum elapsed deadlines for budgets 0, 1 and 2.
- **Debug** Force an invalid first response and a transport timeout on the second. Inspect what survives.
- **Build** Test that the first attempt remains available and no third call occurs.
- **Defend** Which outcomes did the system produce itself? How do you distinguish them from model text?

## Day 5 · Inspect persistence
Read lab/store.py and connect to a temporary test database. Work with copies only.

- **Exercise** Query ordered event IDs for a single run. Reconstruct progress from committed rows.
- **Debug** Pass an old cursor twice and observe how a careless client could double-count results.
- **Build** Implement a read-only report of interrupted jobs and their completion fractions. Test an empty run.
- **Defend** What breaks if two independent workers share the same database?

## Day 6 · Challenge the dashboard
Read src/metrics.ts, src/Outcomes.tsx and src/Mission.tsx. Hand-score three answers, two abstentions and one empty output.

- **Exercise** Calculate overall accuracy, answer coverage and answered-only accuracy before running the reducers.
- **Debug** Verify that all-UNKNOWN gives zero coverage and undefined answered-only accuracy.
- **Build** Write a Node test that distinguishes a correct answer with a bad citation from a full pass. Add a tooltip or accessible explanation in your branch.
- **Defend** Why can conditional accuracy improve as coverage collapses?

## Day 7 · Reproduce, then disagree
Read research/v2/outcomes.py, analyze.py and forensics.py. Run them against the archives.

- **Exercise** Explain 20 passes, three substantive passes and 17 correct abstentions without notes.
- **Debug** Find the two rejected complete sentences on Qwen 1.5B. Explain exactly which rule failed.
- **Build** Write an exploratory, separately labeled scorer accepting a full matching gold sentence. Report which rows change without editing any archive or primary table.
- **Defend** Design a randomized experiment separating the effect of regeneration from fallback. Give a three-minute walkthrough and identify one remaining flaw.

Finish by running the test suite, recording your own changes and reviewing the diff. Mark which code you wrote unaided and which parts you still need to explain.
