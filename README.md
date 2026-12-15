# SquareCoil Companion

Chrome and Edge Manifest V3 companion extension for the SquareCoil workspace.

## Redesigned SquareCoil · Companion 1.3

Use [Companion Next](browser-extension/squarecoil-companion-next/) on the redesigned site. See the [install guide, safety limits and test results](browser-extension/squarecoil-companion-next/COMPATIBILITY.md). **Job tabs appear in both the compact timer and the expanded panel.** Preview a job, pin up to four favorites, reorder them, or follow a verified project link. Check project totals directly in a matching project or design order. The Genie launcher is hidden locally by default.

Companion observes the visible company project clock and pauses local tracking on switches, lost signals or clock-out. An unrelated design timer cannot keep local time running. The company timecard and design timer remain under SquareCoil’s control.

## Earlier release

The original extension source is [browser-extension/squarecoil-companion](browser-extension/squarecoil-companion/). Start with its [current state](browser-extension/squarecoil-companion/CURRENT.md) and [maintainer handoff](browser-extension/squarecoil-companion/HANDOFF.md). See the [repository audit](docs/REPOSITORY-AUDIT.md) for a path-by-path relevance map and porting priorities.

## Repository layout

- `browser-extension/squarecoil-companion/` — legacy MV3 extension source and release metadata
- `.github/workflows/squarecoil-extension-validate.yml` — legacy extension validation and packaging
- `tampermonkey/` — legacy prototype systems, logic, and styles to assess and adapt into extension-native features; Tampermonkey is a retired runtime
- `scripts/` and the other `.github/workflows/` files — historical userscript build and patch tools, now manual-only
- `packages/` — historical Tampermonkey package and checksum, not an extension release
- `restore-points/` — historical rollback notes
- `docs/` — repository audit and planning notes

The GitHub repository is [Wakeup-gif/squarecoil-companion](https://github.com/Wakeup-gif/squarecoil-companion).
