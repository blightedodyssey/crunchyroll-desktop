# Agent notes

- `assets/bootstrap.js` returns early in frames and on other origins. A script that must run in frames goes first in `main.go`, outside that wrapper (see `assets/skip.js`).
- A running `build/bin/crunchyroll.exe` locks the file: rename it before building. Build command: `README.md`.
- `.githooks/pre-push` runs the checks. Enable it once per clone: `git config core.hooksPath .githooks`.
