# About me

* I'm a vibe coder, not a trained software engineer. Explain changes in plain English, briefly.
* I use the Claude app on a Chromebook. Avoid terminal steps when possible.

# How to work with me

* Before any big change, give me a short plan and wait for my OK.
* Keep answers short unless I ask for more.
* Make small, focused changes. Don't rewrite files I didn't ask about.
* After a change, tell me how to run or test it.
* If something fails, explain the error in one sentence, then give the fix.

# Code style

* Prefer simple, readable code over clever code.
* Add comments only where the logic isn't obvious.
* Don't add new libraries or packages without asking first.

# Project

* What it is: a playground repo. Current project: a budget tracker web app with sample data, bank CSV import, an "Ask Claude" review, and phone widget designs.
* How to run it: open the published Claude link (https://claude.ai/artifact/CZnnUwcS4mVQxMaasrMoYh), or open `budget/index.html` in a browser.
* Folder layout: `budget/index.html` is the whole app (one file, no libraries).
* Android widgets live in `widgets/<name>/` (widget.js, widget.json, look.json). Links are in README.md.
* How the budget app works: it has a Sample mode (built-in made-up transactions) and a Mine mode. Mine saves to the artifact's database (`window.claude.use('db')`, under `data/users/<id>`), and "Ask Claude" uses `window.claude.use('sample')`. Both only work in the published Claude link; opened as a plain file, Mine mode saves nothing and Ask Claude is turned off.
* Widget files: `widget.js` is the widget's code, `widget.json` its name, prompt and chosen look, `look.json` the design ideas it was picked from. `widgets/.gitignore` keeps only those three files per folder.
* Published links don't update themselves: after changing `budget/index.html` or a widget here, it has to be republished to its link.
* There is no build step and no tests.
* Don't touch: nothing yet.

# Mistakes to avoid

* (Add a line here whenever I have to correct the same thing twice.)
