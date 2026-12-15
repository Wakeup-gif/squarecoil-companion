# SquareCoil Companion for the redesigned site

Companion runs a personal timer in Chrome. Open a project or design order, choose it in Companion, then use **Start local timer**. The popup and page panel share the same timer and history. Your SquareCoil sign-in continues to govern which pages you can see.

| Area | What the rebuild supports |
| --- | --- |
| Job detection and search | Reads visible job context and links. Search covers jobs on the current supported view and jobs saved in Companion history. |
| Timing and multiple tabs | Start, pause, resume, stop and switch locally. One timer runs across tabs. Optional tab following starts disabled. Closing a tab or reloading preserves the local timer. |
| History and totals | Completed sessions, current run elapsed time, daily and weekly totals, and a daily per-job warning threshold. |
| Settings and recovery | Settings persist locally. Version 1 JSON backups merge completed sessions, reject overlapping history, and preserve one timer. |
| Theme | Reads SquareCoil theme values. The Workspace Refresh and Color Editor drive presets, custom colors, outlines and the light or dark palette when present. Popup, timer panel, history and settings share the same styles. |
| Company clock | Read-only labels in supported views. The live My Time view showed **Switch job** and **Clock out**. The previous approved design-order inspection showed **Start timer**. These are separate site controls. Live pause, elapsed-time semantics, job switching and stop transitions remain unverified. |
| Retired features | Glass themes, Bing wallpaper, legacy selectors, native quick-clock controls, and the old dashboard styling. Legacy backup import, file-path helpers, CSV reports and bulk history deletion are outside this build. The legacy extension source stays available separately. |

## Load it for testing

Open `chrome://extensions`, turn on **Developer mode**, then choose **Load unpacked** and select the folder containing `manifest.json`. If using the ZIP, extract it first. Open or refresh a SquareCoil tab. The Color Editor and Workspace Refresh can be enabled separately in your browser. Back up the old extension before replacing it if you want to retain its history.

## Verification

- `node --test tests/ledger.test.js` covers the single local timer, opt-in tab following, backup overlap protection, and allowed job links.
- `tests/browser.mjs` loads the unpacked extension in Chrome with fictional SquareCoil pages and external network blocked. It exercises timing, cross-tab switching, recovery, settings, backups, theme changes and the site-control separation. The optional Workspace Refresh and Color Editor paths point to the owner's local copies. Example argument order is Playwright Core entry, Chrome executable, preview directory, Refresh script, Color Editor script, unpacked directory.
- Live discovery used the existing signed-in browser read-only. The extension's browser tests use a separate profile with synthetic pages. Installation in the user's signed-in profile and behavior during live company timer transitions still require acceptance testing.

## Source guide

`site.js` reads visible site context and theme. `ledger.js` implements local timing and backups. `worker.js` serializes writes to extension storage. `view.js` and `theme.css` render the page panel and popup. The shipped extension has one Chrome permission, `storage`, and injects its panel only on the SquareCoil app origin. It makes no SquareCoil API calls and does not invoke company clock controls.
