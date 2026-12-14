# Publication checklist · AEGIS 2.0.0

**Verdict — READY WITH DOCUMENTED LIMITATIONS**

Reviewed on 14 December 2026. Scope covers the open-source repository, downloadable study material and read-only showcase. The private local evaluation server should stay on loopback.

## Verified locally

- [x] All 11 original and new exports matched SQLite metadata and ordered event payloads in the project database. The original 528 scored responses are preserved.
- [x] Reconstructed all 288 held-out outcomes independently from visible responses, verified database/archive agreement and regenerated both result tables. Counts by phase are documented in the [paper](research/AEGIS-report.pdf).
- [x] Tested an always-abstain control under all four response contracts. It passes six of 24 questions per model. All wrong abstentions fail. Answer coverage, conditional accuracy, invalid responses and substantive passes are reported independently.
- [x] Fresh source copy, new Python environment, pinned installation, pip check, npm ci, TypeScript, Vite local and showcase builds, Ruff, 38 pytest tests, six Node metric tests and three Chrome journeys passed.
- [x] Verified static navigation and fixture isolation under a URL prefix. Browser smoke checks detected no backend or external requests. The four core preview pages fit a 390-pixel viewport. No full assistive-technology audit was performed.
- [x] Dependency advisories checked using npm audit and pip-audit on the pinned Python requirements. No known vulnerabilities were reported at scan time. Bandit flagged a disabled HTTP client timeout despite an enclosing asyncio deadline. Set the client timeout explicitly and reran Bandit on lab/ and release/ with no findings.
- [x] Reviewed detect-secrets entropy candidates. All were run identifiers, local model digests or a bundled character alphabet. Pattern searches found no private machine paths, owner identifier, email addresses or obvious credentials. No live databases, credential files, installed packages, caches, or model weights belong in either release archive.
- [x] Five-page report rendered and inspected. Browser screenshots, walkthrough GIF, LinkedIn banner, release copy and learning exercises are included. AI assistance is disclosed.

## Known limitations

The study uses English templates and six correlated topic blocks. An all-refusal strategy earns 25% under the frozen scoring system. Longer correct sentences can fail exact matching. No human adjudication or probability calibration was conducted. All cost estimates refer to the tested local machine and output tokens.

The local lab is single-worker and unauthenticated. It retains plaintext study records. The external provider was tested with mock transport only. No Docker executable was available. GitHub Actions and deployment infrastructure have not been exercised. The browser suite used Chrome on macOS. Builds emit a large bundle warning and ignored library directive notices. The Python test client reports an HTTPX deprecation warning. Security scans cannot prove absence of all defects.

## Before authorizing publication

- [ ] Confirm contributor attribution, license and intended account or repository ownership.
- [ ] Review the archived synthetic model outputs and portfolio wording. Preserve the evidence files and release checksums.
- [ ] After authorization, run hosted CI and verify Docker separately if advertising the container path. Review dependency advisories again immediately before release.
- [ ] Publish only the static showcase assets to a web host if authorized. Check TLS, headers, asset MIME types and subdirectory navigation there. Keep the model API, SQLite and environment files private.
- [ ] Choose whether to post the LinkedIn draft after checking personal attribution.

No repository, website, release, or social post was published during preparation.
