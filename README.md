# SquareCoil Companion

Chrome and Edge Manifest V3 companion extension for the SquareCoil workspace.

## Redesigned SquareCoil · Companion 1.7

Use [Companion Next](browser-extension/squarecoil-companion-next/) on the redesigned site. See the [install guide, safety limits and test results](browser-extension/squarecoil-companion-next/COMPATIBILITY.md). **Minimized Chrome** can now catch up local time after the same project clock confirms the gap. Leave the signed-in tab open. A stopped, inconsistent or unconfirmed reading cannot fill in missing history. Manual mode continues from its own start time.

**Folder tabs** sit above the card. The selected tab meets the panel and the running job keeps its dot. **Open Job** sits beside the timer controls. The ↗ shortcut on a job tab works directly. Click a tab to preview, double-click to expand, and choose **View current** to return. **Jobs** searches known jobs. A clock without a confirmed destination shows **No link** until Companion sees the matching project. Keep backups with project links private.

**Select a job tab and click the timer** to adjust, pause, resume or restart its local stopwatch. The dock stays fixed while scrolling. The minus button folds it down to the clock. Pin up to four jobs and open known project links. The Genie launcher is hidden locally by default.

**Drag tabs** to reorder. Click × or drag away to close. Use **Undo** to restore it in place or **+** to find previously closed jobs. The separate × beside the timer controls hides the entire floating panel. Choose **Show timer** in the extension popup to bring it back.

**Click the palette beside +** or open **Settings → Website appearance**. Workspace Refresh and Custom colors are separate, optional switches. Four presets, editable colors, outlines and smooth transitions are built in. Disable the matching Tampermonkey scripts and refresh before switching over. Your old color values are not imported automatically.

A stopwatch adjustment preserves measured sessions. Manual mode runs independently until you pause, stop or choose Follow. The floating timer, popup and job details share local state.

In Follow mode, Companion observes the visible company project clock and pauses local tracking on switches, lost signals or clock-out. An unrelated design timer cannot keep local time running. The company timecard and design timer remain under SquareCoil’s control.

## Earlier release

The original extension source is [browser-extension/squarecoil-companion](browser-extension/squarecoil-companion/). Start with its [current state](browser-extension/squarecoil-companion/CURRENT.md) and [maintainer handoff](browser-extension/squarecoil-companion/HANDOFF.md). See the [repository audit](docs/REPOSITORY-AUDIT.md) for a path-by-path relevance map and porting priorities.

## Repository layout

- `browser-extension/squarecoil-companion-next/` — redesigned Companion, current tests and compatibility guide
- `browser-extension/squarecoil-companion/` — legacy MV3 extension source and release metadata
- `.github/workflows/squarecoil-extension-validate.yml` — legacy extension validation and packaging
- `tampermonkey/` — legacy prototype systems, logic, and styles for reference
- `scripts/` and the other `.github/workflows/` files — historical userscript build and patch tools, now manual-only
- `packages/` — historical Tampermonkey package and checksum, not an extension release
- `restore-points/` — historical rollback notes
- `docs/` — repository audit and planning notes

The GitHub repository is [Wakeup-gif/squarecoil-companion](https://github.com/Wakeup-gif/squarecoil-companion).
