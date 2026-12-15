# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The repo holds two unrelated projects that share nothing but the root folder:

1. **Notes agent** (`agent.py`, `test_agent.py`): a teaching example of a Claude tool-use loop.
2. **Blade Runner terminal** (`blade-runner-terminal.html` + `terminal/`): a Bloomberg-style portfolio dashboard published as a Claude artifact, refreshed by scheduled tasks.

## Commands

```bash
pip install -r requirements.txt          # only dependency is `anthropic`; the tests import it too
python -m pytest test_agent.py           # offline tests, no API key needed
python -m pytest test_agent.py -k test_loop   # single test
ANTHROPIC_API_KEY=... python agent.py    # interactive notes agent
python3 terminal/build.py                # refresh market data baked into the HTML (network)
python3 terminal/alerts.py [--prev state.json] [--today YYYY-MM-DD]   # run after build.py
```

There is no linter or build config.

## Notes agent

`agent.py` is meant to be read top to bottom, in three sections: tool functions, tool schemas (`TOOLS`), and the loop (`agent_turn`). Adding a tool means writing the function, adding a schema to `TOOLS`, and registering it in `TOOL_FUNCTIONS`. It calls `client.beta.messages.create` (with a server-side fallback beta), so `test_agent.py` fakes `client.beta.messages.create` with `SimpleNamespace` objects; keep that call path in sync with the tests. Notes are written to `./notes/` (gitignored), and `_note_path` strips everything but alphanumerics, `-`, `_` and spaces to block path traversal.

## Blade Runner terminal

- **One self-contained HTML file.** All CSS and JS are inline. The data lives in `<script id="tm-data" type="application/json">`, which is a single line of roughly 1.8 MB (around line 726). Never read the whole file or that line; grep or read line ranges around it. The page parses it into `D` and renders six hash-routed pages (`PAGES`: terminal, analysis, watchlist, news, schedule, sectors).
- **Data pipeline.** `terminal/build.py` (standard library only) reads `terminal/portfolio.json` (holdings, watchlist groups, markets, ETFs, spread pairs, news feeds) and `terminal/events.json` (earnings and macro dates), fetches Yahoo Finance chart and search endpoints plus Nasdaq fundamentals and analyst ratings, and rewrites the `tm-data` block via regex. A failed holding fetch aborts the build (no half-built page); watchlist, ETF, market and news failures are skipped.
- **Alerts.** `terminal/alerts.py` reads `tm-data`, compares against the `tm-state` block (line 2 of the HTML: alerts already sent and last-seen analyst ratings), prints alert lines or `No alerts.`, and writes the updated state back. `--prev` takes the state from the live published page so state carries between runs.
- **Adding things.** A stock goes into a `watchlist` group in `portfolio.json`; an ETF is a row in `etfs`. Holdings changes go in `holdings` (shares, average cost).
- **Browser-side state.** In-page holdings edits and UI preferences live in `localStorage` (`br-holdings`, `br-val`, `tmt-*`, `tms-filter`); they never touch the repo.
- **Scheduled refresh.** Scheduled tasks (outside this repo) run `build.py` then `alerts.py` on weekdays 9:35 AM–3:35 PM ET hourly plus 4:10 PM, push alerts to a phone, and republish the artifact. They do not commit, so the data baked into the committed HTML is whatever was last committed by hand.
- **Theme.** CSS variable names such as `--amber` are legacy and now hold neon colors; the charts depend on the names, so keep them.
- `terminal/preview.png` is the README screenshot.
