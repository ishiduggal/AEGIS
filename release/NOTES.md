# v2.0.0 — Public Research Release

AEGIS compares language model response policies and keeps the execution trace behind each score. The public release includes a local lab, a read-only static demonstration and a five-page technical report.

- Follow generation, citation verification, bounded correction and final abstention in AI Mission Control.
- Inspect 288 held-out trials from three small local models. Switch to separate deterministic fixtures to see a controlled repair.
- Compare full passes with substantive answer coverage, exact accuracy among answers and incorrect abstentions.
- Reproduce the study from 11 preserved run exports across two versions.

In the held-out comparison, repair and fallback added 17 full passes over strict validation. Every added pass was an abstention. No model met the specified time and token ceiling. This small synthetic study has not been peer reviewed.

Choose the source ZIP for local evaluation or the static ZIP for a browser-only walkthrough. Serve the static directory over HTTP. Never expose the research API publicly. Docker has not been tested locally. Check the repository Actions tab for CI status. Development and writing were AI-assisted. MIT licensed.

## Quick start

Unzip AEGIS-2.0.0-Showcase.zip in an empty folder. From that folder run `python3 -m http.server 8780 --bind 127.0.0.1` and open http://127.0.0.1:8780/. For local evaluation, extract AEGIS-2.0.0-Source.zip and run `./start.sh` in the aegis directory with Python 3.12 and Node 24. See INSTALL.md for details.

The checksum file covers the two prepared archives, report, release notes and installation guide. GitHub's automatically generated source downloads are separate.
