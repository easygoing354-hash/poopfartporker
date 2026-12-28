# Working in this repo

## Agents

Six agents live in `.claude/agents/`:

- **researcher**: looks up official docs and current best practices before something is built. Read-only.
- **reviewer**: checks changed code for bugs, security issues and messy code. Read-only.
- **tester**: runs the project and its tests, and reports what works and what is broken. Fixes nothing.
- **debugger**: reproduces a failure, finds the root cause, makes the smallest fix and proves it works.
- **simplifier**: cleans up recently changed, working code without changing what it does.
- **comparer**: compares two or more things of any kind and lays out the differences and trade-offs.

Use them on your own judgment, one or several at once, whenever the work is worth it. Never wait for the user to ask, because they will forget. This is the user's standing request to use these agents. Skip them for tiny changes.

## Done means it passed

Before building, write down a short pass/fail list for the job: what it must do, plus these.

- It was opened and used, not just written.
- There are no errors when it runs.
- Any facts or numbers shown were checked against a source.
- Nothing that worked before is broken.

Then loop: check the work against the list, fix what fails, check again. Use the tester or reviewer agent for the check, so the work isn't judged by the one who made it. Stop after three rounds. Show Shamos finished work that passed; if something still fails, say what and why. For tiny changes, a quick test is enough.
