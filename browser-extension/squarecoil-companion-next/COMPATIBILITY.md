# SquareCoil Companion 1.7

**Companion follows the company project clock by default.** It observes the visible timer while SquareCoil is open. It controls a separate local history and has no clock-in, switch-job, pause, stop or timecard commands for the site.

## Minimized Chrome

Leave your SquareCoil tab open. Once **Following** is confirmed, you can minimize the window. The digits may freeze while hidden. When the page resumes, Companion checks the same project's elapsed clock and updates your local total if the increase agrees with the time away. It never sends a clock command. **Manual** keeps using your stopwatch's start time independently.

- Chrome can [slow hidden timers](https://developer.chrome.com/blog/timer-throttling-in-chrome-88/) or [freeze page tasks](https://developer.chrome.com/docs/web-platform/page-lifecycle-api). Version 1.6 dropped readings over nine seconds apart.
- A hidden interval needs the same tab and document, a previously advancing job and a new matching company reading. The site delta must agree with elapsed time within 1.15 seconds for display rounding. There is a 12-hour ceiling per gap. First readings, observed switches, explicit pauses, conflicts, clock-outs, missing clocks, restarts and discarded pages cannot authorize that catch-up.
- On a stale first frame, Companion waits up to four seconds of visible sampling for the site to repaint. An unresolved mismatch earns no time. A short notice on **Timer** flags an unconfirmed same-job gap. A prior confirmed tag continues across a verified gap. Another tab cannot contribute the same time twice.
- Companion cannot see activity that SquareCoil never displays. A stale page can still miss a change elsewhere. A restored local stopwatch value affects the display only. It cannot repair previously missed history or change a timecard.

## Open a job

- Choose **Open Job** on the timer, in the popup or on a preview. The ↗ on a tab goes straight to that job. A linked ID in **History** also works.
- Click the body of a tab to preview it. Double-click to expand. **Working now** shows the running job while you look at a different one. **View current** returns to its timer.
- **Jobs** searches open tabs and other known jobs by name or number. Select a name to view its timer or **Open** to go to SquareCoil. In manual mode, **Track** and **Switch** are separate local actions.
- The extension focuses a matching tab in this window or opens its known link. **Already on this job** confirms when you are there. If you enabled the optional manual setting to follow focused browser tabs, changing the focused tab can also change local tracking.
- **No link** means the extension lacks a reliable destination. Open the matching project in SquareCoil once while following that job. A visible project heading can supply the missing link for a confirmed active clock. Conflicting open project paths block the shortcut. A link can return to the project without restoring an expanded order. Project numbers and design-order numbers stay distinct.
- Project titles and links retained with local jobs can appear in your backup. Keep it private.

## What came back from the original Companion

I compared the [original workspace preview](../squarecoil-companion/store-assets/workspace-1280x800.png) and [workspace controls](../squarecoil-companion/src/ui/workspace-ui.js) with the 1.5 dock. The original kept the job jump beside the timer, distinguished a preview from live work and made a closed tab recoverable. Version 1.6 restored those interactions. In 1.7 the tabs sit above the card like file folders. The selected tab joins the panel. The close and open targets stay in place when the selection changes. It pairs today's stopwatch with **Job this week**, a measured weekly total. It uses the redesigned site's observed links and skips legacy URL construction.

## Website appearance

Click the **palette beside +** on the timer or open **Settings → Website appearance** in the extension popup. The switches here save automatically across your SquareCoil tabs. Ordinary tracking settings still use **Save settings**.

- **Workspace Refresh** uses the layout and spacing rules from your 2.2.0 script. It only changes presentation where the expected page structure is present.
- **Custom colors** is separate. Pick Slate, Pine, Iris or Paper, or set Page, Panels, Text and Accent with a color picker or six-digit hex value. The swatches are also shortcuts to turn on custom colors. Adjust **Outlines** while colors are on. **Use site colors** switches back while keeping your last choices.
- Both website changes start off. Companion inherits the existing site theme. If your original Tampermonkey scripts control the page, the matching switches are unavailable. To use the built-in versions, first note any custom colors you want to keep. Disable the corresponding scripts in Tampermonkey and refresh all SquareCoil tabs. The extension cannot import Tampermonkey’s saved settings. Reapply your colors in Companion.
- **Smooth transitions** starts on and respects your system's reduced motion setting. The timer expands from its anchored corner. The job strip, color drawer and page changes animate independently of the clock.
- These options live in your local Chrome extension profile. Site settings, company records, timecards and timers stay unchanged.

## Click a time to edit it

1. Choose a tab above the timer. The dot marks the active job. A selected tab can show a different job while the clock continues on the original one.
2. Click the Companion digits or pencil in the floating timer, the popup, or the job details card. The third value in the card is SquareCoil’s own clock and stays read-only.
3. Enter hours, minutes and seconds such as `01:25:00`, use the five-minute buttons or choose **Restart** to enter zero. The round arrow opens the same editor at zero. No change is made until you save. Escape or the close button cancels.
4. Use **Save paused**, then press play when ready. **Save & resume** keeps the link to a confirmed company project. Only verified ticks add time in that mode.
5. Choose **Manual** and **Run manually** for a separate local stopwatch. When no matching company signal is available, the editor explains that saving switches to manual mode. Manual tracking continues independently of a company clock-out. Use **Follow** in the full panel to end manual timing and wait for a fresh company clock. The compact clock icon does the same.

The stopwatch starts with today's tracked time. A saved adjustment survives reloads and midnight. Only subsequent measured time for that job is added. **Use today's tracked time** removes the adjustment. Restarting or setting the display leaves measured sessions, daily and weekly totals, warning thresholds, CSV and site timecards intact. JSON backups include the local stopwatch settings. When two views change the same timer, reopen the editor to review the newer time.

## Where the controls are

- **Job tabs** start with up to five jobs from the active clock, up to four pins, the current page, open projects and recent history. Click a tab to preview it. Click again to return. Use **Jobs** to find, pin or unpin known jobs. Narrow strips have next and previous arrows. A preview leaves the active clock alone.
- **Drag tabs** to rearrange them. Drag away from the row and release at the close prompt, or click ×. Escape cancels a drag. Closing unpins the tab and keeps timing and history intact, even on the active job. Choose **Undo** to restore the last tab in place and recover its pin if space allows. **+ → Recently closed** restores older tabs. The same picker can add other jobs. The tab row scrolls when needed, and your custom order and closed tabs survive refreshes.
- **Keyboard** — Arrow keys, Home and End move focus. Enter or Space selects the focused tab. Alt with Left or Right moves it. Delete closes it.
- **Hide the dock** with the × at the far right of the timer controls. Use **Show timer** in the Chrome extension popup to restore it. The minus button folds down to the clock instead.
- **Under Hours** on one matching design order, the Companion card separates today's project time, tagged order time and the visible site timer. The card on a recognized standalone project summary shows project time today and this week. Uncertain layouts skip the card. The floating panel still works.
- **Tag this order** starts assigning future local time to the displayed design. The company header identifies a project and does not prove the order. A tag needs a fresh matching company clock and one visible order. Tags count inside the project total once. Use Move tag here or End tag to change the attribution. A job change, lost signal or clock-out clears the tag. A local pause can retain it if the same site clock is still confirmed on resume.
- **My jobs** opens the full timer. Search, pause or resume locally, minimize and expand have dedicated icons. The compact panel stays fixed in the bottom right. If it covers a field, press the minus icon to fold it into a small clock and the window icon to show the tabs again. Turn off **Show time inside job details** to remove the inline card or **Show timer on SquareCoil** to hide the floating panel.
- **Hide Genie button** is enabled by default. This hides only the matched launcher in the browser. The site shortcut and drawer remain available. Turn the option off in Settings and save to show the launcher again.

## What happens during a shift

| In SquareCoil | In Companion |
| --- | --- |
| The same company job advances on successive readings | Counting starts at the first confirmed interval. The site timer shows SquareCoil’s elapsed time. Tracked today shows confirmed local time on that project. |
| The company job changes | The previous job stops accruing. A second advancing reading confirms the new one. Returning to a job adds to its earlier local total. |
| A design timer keeps running | Its duration never enters the company-based total. An open order showing a running timer on a different job is flagged. The website timer itself continues until someone operates SquareCoil. |
| The company time freezes or shows a pause | No time is added while the clock is stationary. A sustained freeze is shown as paused. |
| Clock-out, conflicting tabs or lost signal | No new intervals are credited. Explicit clock-out is labelled separately. A missing timer alone means waiting. |
| Pause locally | Companion holds the matching project. Resume locally requires fresh readings for that same job. Switching company jobs releases the hold for the incoming job. |
| My Time or Dashboard | Recognized Today and This Week values appear as SquareCoil totals on that page. Local totals stay separate. No previous timecard rows are imported. |

Keep a signed-in SquareCoil tab open. The extension cannot see a design timer on a closed page, independently verify payroll records or guarantee that the site has already refreshed. Treat Companion as a personal record.

## Install and try it

1. **Updating an unpacked 1.2, 1.3, 1.4, 1.5 or 1.6 copy** — Save a local JSON backup. Between jobs, copy the contents of the new unpacked folder over the contents of the same Companion directory Chrome already uses. Open `chrome://extensions` and click Reload on that Companion entry. Refresh open SquareCoil tabs. Do not load a second copy. A different folder can get separate Chrome storage.
2. **New installation only** — In `chrome://extensions`, turn on Developer mode and choose **Load unpacked**. Select the folder containing this version’s manifest.json. Reload the SquareCoil tab. The layout and color options work without Tampermonkey.
3. Look for **Following** on an active job. You can pause Companion locally without changing the company clock. There is no need to start a design timer.
4. In **Settings**, use **Follow SquareCoil clock** for automatic tracking. Turn it off for the manual stopwatch, backup restoration or archiving. Stop a manual timer before changing modes in Settings, or choose Follow on the Timer page to do both at once. An older installation with a current manual timer or tab following keeps manual mode.
5. **Open Job** opens or focuses an observed project link. Check **Jobs** for other projects. The down chevron minimizes the panel. For popup-only use, turn off both timer displays.

## Compatibility

| Feature | Result and limits |
| --- | --- |
| Current job | Detects a visible project heading, scoped design order or explicit work order on a supported project page. A project is never turned into a guessed order. Multiple conflicting order headings are treated as ambiguous. Work-order matching needs live confirmation. |
| Search and switch | Open job tabs first, then supported links from the current page and saved jobs. Search by number or name. Same-window navigation prefers an open tab. Stored links may reopen the project without restoring the exact expanded pane. No company-wide search. |
| Manual mode | A single local writer serializes actions, checks revisions and keeps intervals separate. Reselecting the running job is harmless. Paused gaps are excluded. Closing a tab does not stop a local timer. |
| History | Session time, per-job and combined totals, Monday through Sunday in the computer’s local time, with a daily per-job threshold. Zero disables the warning. The duration bar is based on job time today. |
| Manual recovery | Reload keeps the timer. A fresh Chrome session pauses at the last saved check. Open site tabs request a check about every 30 seconds. Suspended or closed tabs can leave a longer gap. Check before resuming. |
| Backups | JSON includes timed intervals up to export, job labels, project links, saved pins, tab order, closed tabs, appearance, stopwatch adjustments, order tags and settings. Keep backups private. Restore in manual mode from the popup with local timing stopped. Restoring a backup can restore automatic mode, which still needs new live samples. Duplicates count once. Conflicting overlaps are rejected. Archiving clears completed intervals only after checking a matching JSON backup and confirming. Save before the 10,000-interval limit. |
| CSV | Export ID, UTC start and end, seconds and an optional design-order column. Import this format or the original Companion v1 CSV in the popup. Only dated, consistent sessions with exact known job IDs qualify. Open the matching project first. An order ID cannot substitute for a project ID. Review skipped counts before merging. Old aggregate totals, general time and unmatched rows are excluded. Keep the original export. |
| Appearance | The panel and popup share Timer, Jobs, History and Settings. Site tokens, system colors, Workspace Refresh and Theme Menu control the palette and outlines. Layout and color changes are optional. A disconnected popup can fall back to system colors. |
| Retired or replaced | No Glass or Bing options, native quick clock, automatic payroll synchronization, department automation, file-path shortcuts, individual history deletion or independent dashboard theme. The legacy extension and Companion Next use separate storage. |

## Evidence and limits

An isolated Chrome window reported minimized, hidden, frozen, resumed and visible. The fictional site clock recomputed its duration from the start time after resume. Companion 1.6 credited one second of a 17-second trial. In 1.7 the longer 69-second trial, including 65 seconds frozen, credited 69 displayed seconds. On a second suspension with a stationary clock it added zero. These are individual runs with whole-second display rounding. The signed-in site may refresh its timer differently. An initial drag test timed out during parallel execution and passed when rerun independently.

The 1.7 workspace check used two fictional projects in a separate browser profile. It checked a current page, another open tab, a saved link after tab closure, a preview, History, Undo, popup navigation and narrow-screen paging. Chrome can begin opening a saved page before the offline responder attaches. In that case the test checks the exact attempted address in this isolated profile before reloading the fictional page. Live links, authorizations and redirects still need confirmation.

Version 1.7 was tested in isolated Chrome using fictional pages and the optional Workspace Refresh and Theme Menu scripts. The timer stayed anchored through upward and downward scrolling at 390 × 844, 1500 × 760, 2048 × 1180 and 2090 × 1267. The editor checks include invalid input, Escape, adding five minutes, saving paused, resuming, restarting, timing an order manually, returning to automatic following and rejecting a stale edit. No signed-in browser was used for 1.7.

In isolated Chrome, the expansion passed through multiple measured heights with zero drift at the bottom right in one run. The motion-off setting and reduced motion each disabled it. The tab checks covered reordering, drag cancellation, closing the active job, reopening from search, keyboard focus, persistence, hiding and restoring the panel. The appearance checks covered the palette shortcut, both original scripts present, both absent, layout removal, all four presets, custom hex, flat outlines, the color drawer, two-tab sync, refresh and restoring native colors. This verifies the controls on fictional pages. Performance on your computer, every live page layout and the full system color-picker dialog remain unverified. The evidence below about live layout and clock signals is from earlier versions.

The 1.3 read-only layout check found a matching project number, an expanded order, Hours and the native timer control. The visible header identified the project without an explicit order. The Genie launcher was a rounded button with an image and a Genie label. Its separate drawer has the same label and is excluded. The check did not install the new version, inject its interface into the signed-in site or operate any site controls.

A separate Chrome profile loaded the unpacked extension against fictional project and timecard pages with external requests blocked. The job details test covered tagging, local hold and resume, tab previews and order, search, settings, Genie visibility, page replacement, mismatched orders, collapsed orders, Overview, a narrow display, a short desktop window and a Theme Menu preset. The replica recorded no clicks on site controls and no company write requests. Live rendering and actual shift transitions still require confirmation during normal use.

The December 15, 2026 live check used Chrome DevTools MCP and ordinary visible navigation. On the project view and My Time the same passive reader as this extension saw a stable project and advancing time. The My Time running row agreed with the header within two seconds. The reader recognized Today and This Week. A read-only in-memory timing check confirmed a new interval and skipped the duration that predated observation. No production record or real ID is included here.

The browser test exercised local pause, a company switch with a stray running design timer, a stalled clock, clock-out, a mismatch between the timecard and header, and a restart. These transitions used fictional records. No real switch, pause or clock-out was triggered or verified live. The extension was not installed into the signed-in profile.

On December 15, 2026 a read-only Chrome DevTools MCP check confirmed the project title structure, matching order heading, Hours label, visible Pause control and a Stop timer button displaying a duration. The site header also showed a job number and duration. Earlier handoff evidence includes **Switch job** and **Clock out** on My Time and **Start timer** on a design order. Labels and times are shown separately. No timer button was used. What Hours represents, active employee attribution, the rules for switching, stopping or pausing on the server, and any supported timer API remain unverified.

The extension reads rendered labels and colors. It requests only Chrome storage and runs on the app origin. It makes no direct site API calls, replays no private requests and sends no form or clock commands. Opening a project uses ordinary Chrome navigation. The extension adds a local display to the browser. It was tested in an isolated Chrome profile with fictional pages. It has not been installed or exercised in the signed-in profile.

## Reproduce the checks

Run `node --test tests/ledger.test.js tests/company.test.js tests/details.test.js tests/stopwatch.test.js tests/routes.test.js` from this directory. The 49 checks cover tab dismissal, backup consistency, appearance validation, manual time adjustments, restart, time parsing, order attribution, pinned tabs, duplicates, switches, pause gaps, recovery, weekly boundaries, backup merging, CSV, links and clock changes. An eight-hour simulation at a 1.6-second sampling interval checks for rounding drift and session fragmentation.

Run `node tests/browser.mjs <playwright-core-index.mjs> <chrome-executable> <preview-folder> <refresh.user.js> <theme-menu.user.js> <unpacked-folder>` with quoted local paths. The test loads the actual unpacked extension into an isolated Chrome profile. Synthetic routes are fulfilled locally, external requests blocked and company controls instrumented. It exercises two distinct tabs, current-job detection, search, navigation, follow on and off, theme changes, an ambiguous order, loading, disconnected use, warning, settings, JSON and CSV review, archive, reload and browser restart. Popup tests open the real popup page as an extension tab. The toolbar bubble and the production site still need user-profile acceptance.

Run `node tests/background.mjs` with the same arguments for a minimized, frozen and restored window. This test starts a separate headless Chrome process with its own temporary profile and private pipe. It serves only a fictional local project, blocks external resolution and checks visibility, freeze and resume events. It waits for 65 seconds frozen, then repeats for 12 seconds with the fictional header held stationary. Allow about two minutes. It never attaches to an existing browser.

Run `node tests/workspace.mjs` with the same arguments to check navigation and tabs. Run `node tests/embedded.mjs` with the same arguments as the browser test for job cards, compact tabs, the Genie setting, scroll position, editing, stale changes and visual evidence. Run `node tests/look.mjs` with the same arguments for the built-in appearance controls and motion. The latter test does not load the two external scripts. The examples use synthetic job IDs.

## Source guide

- `routes.js` checks heading links, resolves open destinations and remembers the confirmed project link for a running clock.
- `company.js` reads the company clock, checks freshness and resolves competing samples. It never calls a site control.
- `site.js` reads visible project, timer and theme details. `content.js` attaches the floating panel and hides the Genie launcher if selected. `details.js` checks where a job card can be attached and verifies the displayed order again before tagging.
- `worker.js` coordinates tabs, local storage and restart handling. `ledger.js` validates timing and imports.
- `timer-ui.js`, `view.js` and `theme.css` are shared by the panel and popup. The four toolbar icons come from the original Companion.
- `motion.js` handles panel and tab animations. `appearance.js` contains the controls, `look.js` validates settings and `style-site.js` manages the local CSS from `workspace.js` and `colors.js`.
- The synthetic test fixtures contain no customer data. Do not commit personal backups, live screenshots or real job links.
