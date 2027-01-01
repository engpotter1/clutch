# Tooling: what JetBrains software actually did here

The category asks for at least one JetBrains tool. This is the exact, checkable account.

## Qodana (JetBrains' static analysis engine)

Qodana ran against this repository in native CLI mode, on the JavaScript linter (`qodana-js`), with the report published to Qodana Cloud.

**Run 1 - the code as first published.** Three findings, all in `game.js`:

| Rule | Line | Finding |
|---|---|---|
| `JSUnusedLocalSymbols` | 117 | Unused parameter `px` |
| `JSUnusedLocalSymbols` | 117 | Unused parameter `py` |
| `JSUnusedLocalSymbols` | 166 | Unused constant `sweet` |

Report: https://qodana.cloud/projects/v5WJn/reports/JblQvl

**The fix.** `hit()` took `px` and `py` for a particle origin it never used, so the parameters and both call sites lost them. The `sweet` constant in the frame loop was left behind when the timer arc moved next to the core; `draw()` computes its own. No behaviour changed: the same judgement windows, the same scoring.

**Run 2 - after the fix.** No new problems.

Report: https://qodana.cloud/projects/v5WJn/reports/9EB9LN

## What else was used, plainly

- A plain text editor and Node for the code, headless Chrome for the demo capture, ffmpeg for the video.
- JetBrains Air was set up on the same JetBrains account and pointed at this repository, but its cloud agents did not load without a licence ("No Available Licenses" on the account, "Failed to load agents" in Air), so Air produced nothing in this build. It is not claimed as a tool used.
- Qodana is the JetBrains tool that did work, and both reports above show the before and after.
