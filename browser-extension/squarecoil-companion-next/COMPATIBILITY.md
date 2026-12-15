# SquareCoil Companion 1.1

Companion tracks personal time in Chrome. **Start, Switch, Pause, Resume and Stop affect only Companion.** SquareCoil still controls payroll, company clock-ins and design-order time. Local totals can differ from the site.

## Install and try it

1. Back up the previous Companion. Disable other Companion versions so two extensions cannot time the same work. Keep Workspace Refresh and Theme Menu enabled if you use them.
2. Extract the ZIP or use the unpacked folder. In Chrome, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. Reload existing SquareCoil tabs.
3. Open a project or a single design order. Confirm its number in Companion, then use **Start local timer**. The arrow opens or focuses a project. **Track** or **Switch** selects it for local timing.
4. **Follow job tabs** starts off. When enabled, a recognized active tab or a change between identified jobs can switch a running local timer. Ambiguous views, unknown pages and paused timers do not start tracking. Opening another page does not clock you into a job.
5. Minimize the panel with the minus sign. To use just the toolbar popup, turn off **Show timer on SquareCoil**. Re-enable it from the Chrome popup.

## Compatibility

| Feature | Result and limits |
| --- | --- |
| Current job | Detects a visible project heading, scoped design order or explicit work order on a supported project page. A project is never turned into a guessed order. Multiple conflicting order headings are treated as ambiguous. Work-order matching needs live confirmation. |
| Search and switch | Open job tabs first, then supported links from the current page and saved jobs. Search by number or name. Same-window navigation prefers an open tab. Stored links may reopen the project without restoring the exact expanded pane. No company-wide search. |
| Timers | A single local writer serializes actions, checks revisions and keeps intervals separate. Reselecting the running job is harmless. Paused gaps are excluded. Closing a tab does not stop a local timer. |
| History | Session time, per-job and combined totals, Monday through Sunday in the computer’s local time, with a daily per-job threshold. Zero disables the warning. The duration bar is based on job time today. |
| Recovery | Reload keeps the timer. A fresh Chrome session pauses at the last saved check. Open site tabs request a check about every 30 seconds. Suspended or closed tabs can leave a longer gap. Check before resuming. |
| Backups | JSON includes timed intervals up to export, job labels, project links and settings. Keep backups private. Restore from the popup with local timing stopped. Duplicates count once. Conflicting overlaps are rejected. Archiving clears completed intervals only after checking a matching JSON backup and confirming. Save before the 10,000-interval limit. |
| CSV | Export ID, UTC start and end, and seconds. Import this format or the original Companion v1 CSV in the popup. Only dated, consistent sessions with exact known job IDs qualify. Open the matching project first. An order ID cannot substitute for a project ID. Review skipped counts before merging. Old aggregate totals, general time and unmatched rows are excluded. Keep the original export. |
| Appearance | The panel and popup share the same Timer, History and Settings views. Site tokens, system colors, Workspace Refresh and Theme Menu control the palette and outlines. A disconnected popup can fall back to system colors. |
| Retired or replaced | No Glass or Bing options, native quick clock, automatic payroll synchronization, department automation, file-path shortcuts, individual history deletion or independent dashboard theme. Chrome tabs replace the old manual tab order. Old and new storage are separate. |

## Evidence and limits

On December 15, 2026 a read-only Chrome DevTools MCP check confirmed the project title structure, matching order heading, Hours label, visible Pause control and a Stop timer button displaying a duration. The site header also showed a job number and duration. Earlier handoff evidence includes **Switch job** and **Clock out** on My Time and **Start timer** on a design order. Labels and times are shown separately. No timer button was used. What Hours represents, active employee attribution, the rules for switching, stopping or pausing on the server, and any supported timer API remain unverified.

The extension reads rendered labels and colors. It requests only Chrome storage and runs on the app origin. It makes no direct site API calls, replays no private requests and sends no form or clock commands. Opening a project uses ordinary Chrome navigation. The extension adds a local display to the browser. It was tested in an isolated Chrome profile with fictional pages. It has not been installed or exercised in the signed-in profile.

## Reproduce the checks

Run `node --test tests/ledger.test.js` from this directory. The 11 checks cover duplicates, switches, pause gaps, recovery, weekly boundaries, backup merging, CSV, links and clock changes.

Run `node tests/browser.mjs <playwright-core-index.mjs> <chrome-executable> <preview-folder> <refresh.user.js> <theme-menu.user.js> <unpacked-folder>` with quoted local paths. The test loads the actual unpacked extension into an isolated Chrome profile. Synthetic routes are fulfilled locally, external requests blocked and company controls instrumented. It exercises two distinct tabs, current-job detection, search, navigation, follow on and off, theme changes, an ambiguous order, loading, disconnected use, warning, settings, JSON and CSV review, archive, reload and browser restart. Popup tests open the real popup page as an extension tab. The toolbar bubble and the production site still need user-profile acceptance.

## Source guide

- `site.js` reads visible project, timer and theme details. `content.js` attaches the panel.
- `worker.js` coordinates tabs, local storage and restart handling. `ledger.js` validates timing and imports.
- `view.js` and `theme.css` are shared by the panel and popup. The four toolbar icons come from the original Companion.
- The synthetic test fixtures contain no customer data. Do not commit personal backups, live screenshots or real job links.
