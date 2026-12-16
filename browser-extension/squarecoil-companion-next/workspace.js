// Adapted from the user's Workspace Refresh 2.2.0. Only generates local CSS.
export function workspaceRules(){
  // These landmarks identify the workspace shell. CSS also matches content
  // rendered after navigation, without a page watcher or route interception.
  const sidebar = ':is(aside.bg-sidebar, [role="complementary"].bg-sidebar, [data-sidebar="sidebar"])';
  const toolbar = ':is(header.bg-sidebar, [role="banner"].bg-sidebar)';
  const main = ':is(main, [role="main"])';
  const workspace = `html:has(${main}):has(${sidebar}, ${toolbar})`;
  const content = `${workspace} ${main}`;
  const shell = `${workspace} :is(${sidebar}, ${toolbar})`;
  const navItem = ':is(nav a, [role="navigation"] a, [data-sidebar="menu-button"])';
  const current = ':is([aria-current="page"], [data-active="true"], [data-state="active"], .bg-brand-electric.text-white)';
  const orders = `${content} div:has(> section > div > table > thead) > section:has(> div:first-child):not(:has(> header))`;
  const orderPane = `${content} [role="region"][aria-label="Design order detail" i]`;
  const calendar = `${content} :is([role="grid"]:has([role="columnheader"]), .fc, .rbc-calendar)`;
  const nativeCalendar = `${content} [role="region"] > .bg-card:has(> .grid.grid-cols-7:first-child)`;
  const calendarControls = `${content} .flex.flex-col:has(> [role="region"] > .bg-card > .grid.grid-cols-7) > .flex.flex-wrap:has(button)`;
  const calendarLegend = `${content} .grid.gap-x-1.gap-y-0[role="group"]:has(> button > span[style*="background"])`;
  const frame = `${content} > .mx-auto.pt-4.pb-8`;
  const page = `${frame} > div.flex.w-full.flex-col`;
  const pageHeader = `${page} > header, ${page} > div > header:has(h1)`;
  const searchInput = 'input[aria-label^="Search" i]';
  const filters = `${page} :is(.flex.flex-wrap.items-center, .flex.flex-col[class~="sm:flex-row"], .flex.flex-col[class~="lg:flex-row"]):has(> ${searchInput}, > div > ${searchInput}, > div > div > ${searchInput}, > button[role="combobox"])`;
  const toolbarSearch = `${workspace} ${toolbar} > .flex.h-full > .flex.min-w-0.justify-center:has(input[aria-label*="Search" i])`;
  const projectLayout = `${content} div.grid.grid-cols-1:has(> div > .bg-card > nav[aria-label]):has(> div + div.min-w-0)`;
  const projectNavCard = `${projectLayout} > div:first-child > .bg-card`;
  const projectNav = `${projectNavCard} > nav[aria-label]`;
  const projectPanel = `${projectLayout} > div.min-w-0`;
  const library = `${projectPanel}:is(
    :has(input[type="file"]):has(button.rounded-full,[role="tablist"],.border.rounded-lg),
    :has(svg.lucide-folder-plus),:has([aria-label="Upload files" i]),
    :has(button.rounded-full + button.rounded-full):has(.rounded-lg.border button[aria-haspopup]),
    :has(div.flex > button.rounded-full + button.rounded-full):has(.border > button + button + button)
  ):not(:has(> div > div > .bg-card > button[aria-expanded] + div.grid))`;
  const libraryTabs = `${library} :is([role="tablist"],div.flex:is(.border,.rounded-lg,.bg-muted,.bg-surface-sunken):has(> button + button + button)):not(:has(> button.rounded-full))`;
  const libraryTags = `${library} div.flex.flex-wrap:has(> button.rounded-full)`;
  const folder = `${library} :is(section,article,div):is(.rounded-lg,.rounded-xl,.rounded-md).border:not(.border-dashed,[style*="background"],[role="tablist"],[role="menu"],[aria-selected="true"]):has(> :is(header,h3,.flex) :is(svg.lucide-folder,h3,button)):not(:has(> button + button))`;
  const projectStatus = `${content} div.rounded-xl.text-brand-foreground:has(> span.text-xs + span.font-heading)`;
  const projectTitle = `${content} h1.font-heading:has(> span.text-brand-electric)`;
  const projectMeta = `${content} div.flex.min-w-0.flex-col:has(> div > h1.font-heading > span.text-brand-electric)`;
  const projectSummary = `${content} div.flex.flex-col:has(> div.flex.min-w-0.flex-col:not([role],[aria-label],[tabindex]) > div > h1.font-heading > span.text-brand-electric):has(> div > div.rounded-xl.text-brand-foreground > span.text-xs + span.font-heading)`;
  const identity = `${projectSummary} > div.flex.min-w-0 > div:has(> h1.font-heading)`;
  const facts = `${projectSummary} > div.flex.min-w-0 > div.flex.flex-col`;
  const team = `${facts} > div.flex.flex-wrap:has(> span.flex > span.text-xs + span.text-sm)`;
  const address = `${facts} > p.flex.flex-wrap:has(> span.flex:first-child > svg):has(> button.text-brand-electric)`;
  const references = `${facts} > div.flex.flex-wrap:has(> span.text-xs:first-child + :is(a,span).rounded-full.bg-card)`;
  const projectFrame = `${frame}:has(h1.font-heading > span.text-brand-electric)`;
  const orderToolbar = `${projectLayout} > div.min-w-0 > div.flex.flex-col > div.flex.flex-wrap:has(> h2)`;
  const orderCard = `${projectLayout} .bg-card:has(> button + div.grid)`;
  const orderBody = `${content} [role="region"] > div.flex.flex-col.gap-5.p-6:has(> div.grid.border-y):has(> div:first-child.justify-between)`;
  const orderFields = `${orderBody} > div.grid.border-y`;
  const brief = `${orderBody} > [class~="gap-1.5"]:has(> [class~="bg-muted/30"])`;
  const drawings = `${orderBody} > .gap-4:has(> [class~="gap-1.5"])`;
  const history = `${orderBody} > div:has(> ol)`;
  const hoursRow = `${orderFields} > div.flex:has(> div > p)`;
  const timerGroup = `${hoursRow} > div:has(> button + button, > div > button + button)`;

  const fileRow = `${drawings} :is(div,li):is(.border,.border-border,.rounded-lg,.rounded-xl):has(> button,> div > button):not(.border-dashed):not(:has(input))`;
  const editField = ':is(select,button[role="combobox"],button[aria-haspopup],input[type="text"],input[type="date"],input[type="number"]):not([aria-invalid="true"],[data-invalid="true"],[class*="destructive"],[class*="danger"])';
  const neutral = ':not([aria-pressed="true"],[aria-selected="true"],[aria-expanded="true"],[data-state="active"],[data-state="open"],.bg-primary,[class*="destructive"],[class*="danger"],[class*="success"],[class*="warning"])';
  // Use structural hooks, so matching panels survive in-app navigation.
  const card = ':is(.bg-card,[data-slot="card"])';
  const inbox = `${page} > .flex.min-h-0.flex-1.overflow-hidden:has(> .bg-card.flex-col)`;
  const splitView = `${page} > .grid[class~="lg:items-start"]:has(> div.min-w-0 > .bg-card)`;
  const sectionLinks = `${page} section > .flex.flex-col:has(> a.bg-card,> [data-slot="card"])`;
  const summaries = `${page} > .grid[class~="sm:grid-cols-3"]:has(> ${card})`;
  const dashboard = `${page} > .grid[class~="lg:grid-cols-12"]`;
  const board = `${content} :is(.flex.overflow-x-auto,.overflow-x-auto > .flex):has(> .shrink-0 + .shrink-0):has(> div > :is(h2,h3,header),> div > div > h3)`;
  const tableFrame = `${content} :is(.overflow-x-auto,.overflow-auto,.bg-card,[data-slot="table-container"]):has(> table > thead)`;
  const panels = `${content} :is(div,article,section,aside,form)${card}:not(:has(> nav,> button + div.grid),[class*="border-dashed"],[aria-selected="true"])`;
  const splitOrder = `${orderBody}:has(> [class~="gap-1.5"] > [class~="bg-muted/30"]):has(> .gap-4 > [class~="gap-1.5"]):is(:has(> :nth-child(4):last-child),:has(> :nth-child(5):last-child):has(> div > ol))`;
  return `
  @media screen and (forced-colors: none) {
    ${workspace} {
      color-scheme: light dark;
      /* Page, side rail, panel, panel header and inset controls. */
      --sc-refresh-canvas: light-dark(#e6ebf2, #101217);
      --sc-refresh-rail: light-dark(#f6f8fc, #191c23);
      --sc-refresh-surface: light-dark(#fff, #242933);
      --sc-refresh-raised: light-dark(#f1f4fa, #2e3542);
      --sc-refresh-overlay: light-dark(#fff, #313846);
      --sc-refresh-line: light-dark(#99a5b7, #535e70);
      --sc-refresh-soft-line: light-dark(#e2e7ef, #393f4c);
      --sc-refresh-ink: light-dark(#171e2d, #f5f7fb);
      --sc-refresh-copy: light-dark(#343e50, #dce2ed);
      --sc-refresh-muted: light-dark(#535f73, #b3bdcd);
      --sc-refresh-accent: light-dark(#304fb0, #b1caff);
      --sc-refresh-on-accent: light-dark(#fff, #142136);
      --sc-refresh-selection: light-dark(#dce6ff, #304568);
      --sc-refresh-hover: light-dark(#e3ebf8, #343e4f);
      --sc-refresh-field: light-dark(#edf1f7, #171b23);
      --sc-refresh-shade: light-dark(rgb(34 54 90 / 7%), rgb(0 0 0 / 14%));
      --sc-refresh-shadow: 0 2px 4px var(--sc-refresh-shade), 0 8px 24px -12px var(--sc-refresh-shade);
      --sc-refresh-radius: 15px;
      --sc-refresh-pad: clamp(14px,1.35vw,22px);
      --sc-refresh-gutter: clamp(15px, 1.95vw, 31px);
      --sc-refresh-page-gap: clamp(13px, 1.2vw, 20px);
      --sc-refresh-control: 40px;
    }

    ${workspace}:is(.light, [data-theme="light"]),
    ${workspace}:has(> body:is(.light, [data-theme="light"])) { color-scheme: light; }
    ${workspace}:is(.dark, [data-theme="dark"]),
    ${workspace}:has(> body:is(.dark, [data-theme="dark"])) { color-scheme: dark; }

    ${workspace} > body,
    ${content},
    ${workspace} .bg-background:not(button, a, input, select, textarea,.bg-card,[data-slot="card"]) {
      color: var(--sc-refresh-ink);
      background-color: var(--sc-refresh-canvas) !important;
    }
    ${content},
    ${content} > :is([class*="bg-[radial-gradient"], [style*="background-image: radial-gradient"]),
    ${workspace} .bg-background:is([class*="bg-[radial-gradient"], [style*="background-image: radial-gradient"]) {
      background-image: none !important;
    }
    ${content}, ${shell} {
      font-family: Inter, "Inter Variable", "Segoe UI", system-ui, sans-serif;
    }
    ${workspace} ${sidebar} {
      color: var(--sc-refresh-ink);
      background-color: var(--sc-refresh-rail) !important;
      border-color: transparent;
      box-shadow: none;
    }
    ${workspace} ${toolbar} {
      background-color: var(--sc-refresh-rail) !important;
      border-color: transparent;
      box-shadow: none;
    }
    ${workspace} ${sidebar} ${navItem} {
      border-radius: 8px;
      color: var(--sc-refresh-muted);
      min-block-size: 39px;
      font-size: .88rem;
      padding-block: 8px;
      padding-inline: 11px;
      font-weight: 510;
    }
    ${workspace} ${sidebar} ${navItem}${current} {
      background-color: var(--sc-refresh-selection) !important;
      color: var(--sc-refresh-accent) !important;
      font-weight: 650;
    }
    ${workspace} ${sidebar} :is([data-sidebar="group-label"], .text-sidebar-foreground, .text-muted-foreground) {
      color: var(--sc-refresh-muted);
    }
    ${workspace} ${sidebar} nav.flex.flex-col { gap: 12px; }
    ${workspace} ${sidebar} div.overflow-y-auto:has(> nav) { scrollbar-width: thin; }
    ${workspace} ${sidebar} nav > div.flex.flex-col > button[aria-expanded] {
      min-block-size: 30px;
      padding: 5px 11px;
      font-size: .71rem;
      color: var(--sc-refresh-muted);
      font-weight: 610;
      letter-spacing: .01em;
    }
    @media (min-width: 950px) {
      ${workspace} ${toolbar}.h-14 { block-size: 64px; }
      ${workspace} ${sidebar} > div.pt-14 { padding-block-start: 64px; }
      ${workspace} ${toolbar} > .flex.h-full { padding-inline: var(--sc-refresh-gutter); }
      ${toolbarSearch} { justify-content: flex-start; }
      ${toolbarSearch} > div.max-w-lg { max-inline-size: 430px; }
      ${toolbarSearch} input[aria-label*="Search" i] { block-size: var(--sc-refresh-control); border-radius: 8px; }
    }

    ${frame} {
      max-inline-size: 1600px;
      inline-size: 100%;
      padding: clamp(16px, 1.7vw, 26px) var(--sc-refresh-gutter) 44px;
    }
    ${page} { gap: var(--sc-refresh-page-gap); }
    ${pageHeader} { gap: 12px; }
    ${page} header:has(h1) > div:has(> div h1) { align-items: center; }
    ${page} header:has(h1) span.grid.shrink-0.bg-card:has(> svg) {
      inline-size: 30px;
      block-size: 30px;
      background-color: transparent !important;
    }
    ${content} h1 {
      color: var(--sc-refresh-ink);
      font-size: clamp(1.55rem, 1.25rem + .85vw, 2rem);
      font-weight: 650;
      line-height: 1.13;
      letter-spacing: -.03em;
      text-wrap: balance;
      overflow-wrap: anywhere;
    }
    ${content} h2 { letter-spacing: -.025em; }
    ${content} h3 { letter-spacing: -.016em; }
    ${content} .text-foreground { color: var(--sc-refresh-ink); }
    ${content} .text-muted-foreground,
    ${shell} .text-muted-foreground { color: var(--sc-refresh-muted); }

    ${content} :is(.bg-card, [data-slot="card"]) {
      background-color: var(--sc-refresh-surface) !important;
      border-color: transparent;
      border-radius: var(--sc-refresh-radius);
      box-shadow: none;
    }
    ${content} :is(.border-border, .divide-border > :not([hidden]) ~ :not([hidden])),
    ${shell} .border-border {
      border-color: var(--sc-refresh-soft-line);
    }
    /* Layer 1 groups related content. Layer 2 is a header, inset or control.
       Keep status fills, colored markers, charts, menus and drag handles native. */
    /* Additional landing panels without a card token. Keep alerts, menus,
       authored colors, previews and form controls outside these rules. */
    ${page} > :is(section,article,div):is(.rounded-xl.border-border,.rounded-lg.border-border,.bg-surface-raised):has(> header,> h2,> div > h2,> dl,> table > thead):not([style*="background"],[role],.border-dashed,[class*="warning"],[class*="danger"],[class*="success"]) {
      background-color:var(--sc-refresh-surface);
      border-color:transparent; border-radius:var(--sc-refresh-radius);
      box-shadow:var(--sc-refresh-shadow);
    }
    ${page} > :is(section,article,div).bg-surface-sunken:has(> div.flex > button[aria-pressed]) {
      background-color:var(--sc-refresh-field); border-radius:11px;
    }
    ${panels} {
      color:var(--sc-refresh-ink);
      border-color:transparent;
      border-radius:var(--sc-refresh-radius);
      box-shadow:var(--sc-refresh-shadow);
    }
    ${panels} > :is([data-slot="card-header"],header.flex,div.flex.border-b):first-child {
      border-block-end-color:var(--sc-refresh-soft-line);
      padding: 14px var(--sc-refresh-pad);
      gap: 10px;
      border-start-start-radius: inherit;
      border-start-end-radius: inherit;
    }
    ${panels} > [data-slot="card-content"] { padding-inline:var(--sc-refresh-pad); }
    ${panels} :is(h2,h3,[data-slot="card-title"]):not([class*="text-destructive"]) {
      font-size:1.03rem; font-weight:630; letter-spacing:-.015em; line-height:1.36;
    }
    ${panels} :is([data-slot="card-description"],.text-muted-foreground) {
      color:var(--sc-refresh-muted); line-height:1.48;
    }
    ${panels} > :is(section,div).bg-card:not([style],.border-dashed,.overflow-x-auto,:has(> table)) {
      background-color:var(--sc-refresh-raised) !important;
      border-radius:10px; box-shadow:none;
    }
    ${panels} > :is(.overflow-x-auto,.overflow-auto):has(> table) {
      background-color:var(--sc-refresh-surface) !important;
      border-top-left-radius:0; border-top-right-radius:0; box-shadow:none;
    }
    ${page} :is(h2,h3) { text-wrap:pretty; }
    ${page} :is(header,section,article,.grid,.flex) > :is(.min-w-0,section,article) { min-inline-size:0; }
    ${page} > header:has(h1), ${page} > div > header:has(h1) {
      align-content:center; row-gap:12px;
    }
    ${page} header:has(h1) > :is(div,span):has(> button,> a.bg-primary) {
      flex-wrap:wrap; align-items:center; gap:8px;
    }
    ${page} header :is(a,button).bg-primary {min-block-size:38px; padding-inline:15px;}
    ${page} :is(header,.bg-card) > :is(p,div).text-muted-foreground {font-size:.86rem;line-height:1.5;}
    ${workspace} :is([role="dialog"],[role="listbox"],[role="menu"],[data-slot="popover-content"]).bg-popover {
      box-shadow:0 10px 38px rgb(0 0 0 / 21%); border-radius:12px;
    }

    /* Dashboard & My Time. Preserve the existing grid spans and drag order. */
    ${summaries} {
      grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));
      gap:clamp(12px,1.1vw,18px);
    }
    ${summaries} > ${card}:not(button),
    ${dashboard} > ${card}:not(:has(table)):not(.p-0) { padding:var(--sc-refresh-pad); }
    ${summaries} > ${card} :is(.text-2xl,.text-3xl,.font-heading):not(h2,h3) {
      font-size:clamp(1.45rem,1.85vw,1.9rem); line-height:1.22;
      font-weight:660; letter-spacing:-.035em; font-variant-numeric:tabular-nums;
    }
    ${summaries} > ${card} :is(p,span).text-xs.uppercase {
      color:var(--sc-refresh-muted); font-size:.74rem; letter-spacing:.04em;
    }
    ${dashboard} { gap:clamp(14px,1.4vw,23px); align-items:start; }
    ${dashboard} > :is(section,div) {min-inline-size:0}
    ${dashboard} :is(.bg-card,section) > header:has(h2,h3),
    ${page} .bg-card > div.flex:first-child:has(> div > h2) {
      flex-wrap:wrap; gap:8px 16px; align-items:center; justify-content:space-between;
    }
    ${dashboard} .bg-card :is(a,button).flex:not(.bg-primary,[aria-current],.rounded-full) {
      min-block-size:36px; gap:10px;
    }
    ${page} .bg-card > .grid.grid-cols-3:not(:has(button,input,select)) {
      row-gap:12px; column-gap:18px; font-variant-numeric:tabular-nums;
    }
    @media(max-width:600px) {
      ${page} .bg-card > .grid.grid-cols-3:has(> div > p):not(:has(button,input,select)) {
        grid-template-columns: repeat(auto-fit,minmax(min(100%,128px),1fr));
      }
    }

    /* Reports, forms and document libraries. Allow link titles to wrap. */
    ${sectionLinks} {gap:10px}
    ${page} section:has(> .flex.flex-col > a.bg-card) > :is(h2,h3) {
      margin-block:0 12px; font-size:1.04rem; letter-spacing:-.012em; font-weight:630;
    }
    ${page} section :is(a,button).bg-card:not(.rounded-full,.border-dashed) {
      border:0; border-radius:12px; padding:16px;
      box-shadow:var(--sc-refresh-shadow); text-align:start; min-inline-size:0;
      color:var(--sc-refresh-ink);
    }
    ${sectionLinks} > :is(a,button).bg-card {gap:12px; align-items:center;}
    ${sectionLinks} > :is(a,button).bg-card :is(strong,h3,.font-medium,.font-semibold) {
      font-size:.93rem; font-weight:610; line-height:1.4;
    }
    ${sectionLinks} > a.bg-card :is(p,span).truncate { white-space:normal; overflow-wrap:anywhere; }
    ${sectionLinks} > a.bg-card > span:has(> svg):first-child {
      display:grid; place-items:center; flex:none;
      inline-size:36px; block-size:36px; border-radius:10px;
      background-color:var(--sc-refresh-selection); color:var(--sc-refresh-accent);
    }
    @media(min-width:1100px) {
      ${sectionLinks}:has(> a.bg-card:nth-child(2)):not(:has(> :not(a.bg-card))) {
        display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));
        gap:14px;
      }
    }

    /* Messages and split directory views. Keep each native scroll container. */
    ${inbox} {
      min-inline-size:0; gap:14px; border:0;
      background-color:transparent; box-shadow:none;
    }
    ${inbox} > .bg-card.flex-col,
    ${inbox} > .min-w-0.flex-1:not([role="dialog"]) {
      min-inline-size:0; border:0; background-color:var(--sc-refresh-surface) !important;
      border-radius:var(--sc-refresh-radius);
    }
    ${inbox} > .bg-card.flex-col > div.border-b,
    ${inbox} > .min-w-0.flex-1 > header {
      padding:14px; gap:10px; background-color:var(--sc-refresh-raised);
      border-block-end:0; border-radius:var(--sc-refresh-radius) var(--sc-refresh-radius) 0 0;
    }
    ${inbox} .overflow-y-auto > :is(a,button,[role="option"]) {
      max-inline-size:100%; min-block-size:48px; padding:14px 16px;
      border-color:var(--sc-refresh-soft-line);
    }
    ${inbox} :is([aria-selected="true"],[aria-current="page"],[data-active="true"]) {
      background-color:var(--sc-refresh-selection) !important; color:var(--sc-refresh-ink);
      box-shadow:inset 3px 0 var(--sc-refresh-accent);
    }
    ${splitView} {gap:18px; align-items:start}
    ${splitView} > div.min-w-0 > .bg-card {min-inline-size:0;}
    ${splitView} .bg-card > :is(nav,ul) :is(a,button) {min-block-size:36px}
    @media (min-width:1100px) {
      ${splitView}:has(> div:nth-child(2):last-child) {
        grid-template-columns:minmax(230px,26%) minmax(0,1fr);
      }
    }

    /* Projects and production boards. Preserve column widths, drag/drop targets
       and virtual scrolling. Never turn a board into a wrapped card grid. */
    ${board} {gap:16px; padding-block-end:10px; scrollbar-width:thin;}
    ${board} > div.shrink-0:not([style*="background"],[role="dialog"]) {
      border-radius:var(--sc-refresh-radius); background-color:var(--sc-refresh-rail);
      border-color:transparent;
    }
    ${board} > div.shrink-0 > :is(h2,h3,header) {
      padding:14px 14px 10px; font-size:.94rem; font-weight:630;
    }
    ${board} > div.shrink-0 :is(a,article,button).bg-card {
      background-color:var(--sc-refresh-surface) !important; border:0;
      border-radius:11px; padding:13px 14px; box-shadow:var(--sc-refresh-shadow);
    }
    ${board} > div.shrink-0 :is(a,article,button).bg-card :is(time,.font-mono) {
      font-variant-numeric:tabular-nums;
    }
    @media (hover:hover) {
      ${page} section :is(a,button).bg-card${neutral}:not(:disabled):hover,
      ${board} :is(a,button).bg-card${neutral}:hover,
      ${inbox} .overflow-y-auto > :is(a,button)${neutral}:hover {
        background-color:var(--sc-refresh-hover) !important;
      }
    }

    ${workspace} :is([role="menu"], [role="listbox"], [role="dialog"], [data-slot="popover-content"]).bg-popover {
      color: var(--sc-refresh-ink);
      background-color: var(--sc-refresh-overlay) !important;
      border-color: var(--sc-refresh-line);
    }

    /* Keep native state and severity colors. Restyle only neutral and primary controls. */
    ${content} :is(button.bg-primary, a.bg-primary, button.bg-secondary, [role="tab"], button[role="combobox"], button[aria-pressed]):not(.rounded-full) {
      border-radius: 8px;
    }
    ${content} :is(button, a).bg-primary {
      color: var(--sc-refresh-on-accent) !important;
      background-color: var(--sc-refresh-accent) !important;
    }
    ${content} button.bg-secondary:not([aria-pressed="true"], [data-state="active"]) {
      color: var(--sc-refresh-ink);
      background-color: var(--sc-refresh-surface);
      border-color: var(--sc-refresh-line);
    }
    ${content} :is([role="tab"][aria-selected="true"], [role="tab"][data-state="active"], button.bg-secondary[aria-pressed="true"]) {
      color: var(--sc-refresh-accent);
      background-color: var(--sc-refresh-selection);
      box-shadow: inset 0 -2px var(--sc-refresh-accent);
    }
    ${content} :is(input[type="search"], input[role="searchbox"], button[role="combobox"].border-input),
    ${shell} :is(input[type="search"], input[role="searchbox"]) {
      color: var(--sc-refresh-ink);
      background-color: var(--sc-refresh-surface);
      border: 1px solid transparent;
      box-shadow: none;
      border-radius: 9px;
    }
    ${workspace} :is(input[type="search"], input[role="searchbox"])::placeholder { color: var(--sc-refresh-muted); }

    ${toolbarSearch} input[aria-label*="Search" i],
    ${filters} :is(${searchInput},button[role="combobox"]) {
      color: var(--sc-refresh-ink);
      background-color: var(--sc-refresh-surface);
      border-color: transparent;
      box-shadow: none;
      font-size: .88rem;
    }
    ${content} :is(button,a).bg-secondary${neutral} {
      background-color: var(--sc-refresh-surface);
      border-color: transparent;
      box-shadow: none;
    }

    /* Page-level list controls share a row, control rhythm and wrap behavior. */
    ${filters} { gap: 8px 10px; align-items: center; }
    ${filters} > div.relative:has(> input[aria-label^="Search" i]) {
      flex: 1 1 min(100%, 340px);
      max-inline-size: 430px;
      min-inline-size: min(100%, 215px);
    }
    ${filters} > div.min-w-0.flex-1:has(> div > input[aria-label^="Search" i]) {
      flex: 1 1 min(100%, 340px);
      max-inline-size: 430px;
    }
    ${filters} > div.relative:has(> ${searchInput}) > ${searchInput} { inline-size: 100%; }
    ${filters} > input[aria-label^="Search" i] { inline-size: min(100%, 340px); }
    ${filters} input[aria-label^="Search" i],
    ${filters} > button[role="combobox"],
    ${page} button[data-slot="button"]:is(.h-8, .h-9) {
      min-block-size: var(--sc-refresh-control);
      border-radius: 8px;
    }
    ${filters} > div.inline-flex:has(> button + button) {
      max-inline-size: 100%;
      flex-wrap: wrap;
      padding: 3px;
      border: 0;
      border-radius: 10px;
      gap: 2px;
      background-color: var(--sc-refresh-surface);
    }
    ${filters} > div.inline-flex > button {
      min-block-size: 34px; padding: 5px 12px; font-size: .85rem; font-weight: 550;
      border: 0; border-radius: 7px; color: var(--sc-refresh-muted); background-color: transparent;
    }
    ${filters} > div.inline-flex > button:is(.bg-secondary,[aria-pressed="true"],[aria-selected="true"]) {
      color: var(--sc-refresh-accent);
      background-color: var(--sc-refresh-selection);
    }
    ${filters} > div.inline-flex.bg-surface-sunken:has(> button + button) { margin-inline-start: auto; }
    ${page} [role="tablist"]:not([role="grid"] *) > button[role="tab"] {
      min-block-size: 37px;
      padding-inline: 11px;
    }

    /* The filter panel sits above the data. Use one background for the group
       and inset controls so it does not read like another table row. */
    ${filters}:not(:is([role="dialog"],.bg-card) *):not(:has(> header,> h1)) {
      background-color:var(--sc-refresh-surface); padding:12px 14px;
      border-radius:var(--sc-refresh-radius); border:0; box-shadow:var(--sc-refresh-shadow);
      flex-wrap:wrap; max-inline-size:100%; min-inline-size:0;
    }
    ${filters} :is(${searchInput},button[role="combobox"],select):not([aria-invalid="true"]),
    ${filters} > div.inline-flex:has(> button + button),
    ${inbox} input[type="search"], ${panels} input[type="search"] {
      background-color:var(--sc-refresh-field); color:var(--sc-refresh-ink); border-color:transparent;
    }
    ${filters} :is(input,select,button) {max-inline-size:100%;}
    ${filters} > div.inline-flex > button:is([aria-pressed="true"],[aria-selected="true"]) {
      color:var(--sc-refresh-accent); background-color:var(--sc-refresh-selection);
      font-weight:650;
    }
    ${page} > [role="tablist"]:not(.overflow-x-auto),
    ${page} > .flex.flex-wrap:has(> [role="tab"]):not(:has(input)) {
      background-color:var(--sc-refresh-surface); padding:5px; border-radius:11px;
      gap:3px; flex-wrap:wrap; max-inline-size:100%; width:fit-content;
    }
    ${page} [role="tablist"] > button[role="tab"]${neutral} {
      color:var(--sc-refresh-muted);background-color:transparent;border:0;
    }
    ${page} [role="tablist"] > button[role="tab"][aria-selected="true"] {
      border-color:transparent;box-shadow:none;font-weight:650;
    }
    ${content} table:not([role]):has(> thead) > tbody > tr:not([aria-selected="true"],[class*="warning"],[class*="danger"],[style*="background"]):focus-within {background-color:var(--sc-refresh-hover);}
    ${content} table:not([role]):has(> thead) > tbody > tr > td :is(time,.font-mono) {
      font-variant-numeric:tabular-nums;
    }
    ${content} [role="table"]:not([aria-busy="true"]) {
      background-color:var(--sc-refresh-surface);border:0;border-radius:var(--sc-refresh-radius);
    }
    ${content} [role="table"] [role="columnheader"] {
      background-color:var(--sc-refresh-raised); color:var(--sc-refresh-copy);
      font-size:.79rem; font-weight:610;
    }
    ${content} table:not([role]):has(> thead) > tbody > tr > td > :is(button,a).bg-secondary${neutral},
    ${panels} :is(button,a).bg-secondary${neutral} {
      background-color:var(--sc-refresh-raised);
    }
    @media (max-width:680px) {
      ${filters}:not(:has(> header,> h1)) {gap:8px; padding:10px;}
      ${filters} > div.inline-flex > button {padding-inline:9px;}
      ${filters} > div.inline-flex.bg-surface-sunken:has(> button + button) {margin-inline-start:0;}
      ${filters} > :is(div.relative,div.flex-1):has(input) {flex-basis:100%; max-inline-size:none;}
    }

    /* Shared list rules apply to data tables. Role grids stay with the calendar's layout. */
    ${content} table:not([role]):has(> thead) {
      font-size: .875rem;
      line-height: 1.45;
    }
    ${content} table:not([role]) > thead > tr > th {
      color: var(--sc-refresh-copy);
      background-color: var(--sc-refresh-raised);
      border-block-end: 0;
      padding: 9px 12px;
      font-size: .76rem;
      font-weight: 630;
    }
    ${content} table:not([role]) > thead > tr > th > a {
      color: inherit;
      text-decoration: none;
    }
    ${content} table:not([role]):has(> thead) > tbody > tr > td {
      padding: 10px 12px;
      font-variant-numeric: tabular-nums;
      color: var(--sc-refresh-copy);
      border-block-end: 1px solid var(--sc-refresh-soft-line);
    }
    ${content} table:not([role]):has(> thead) > tbody > tr:last-child > td {border-block-end:0;}
    ${content} table:not([role]):has(> thead) > :is(thead,tbody) > tr > :is(th,td):first-child {padding-inline-start:16px}
    ${content} table:not([role]):has(> thead) > :is(thead,tbody) > tr > :is(th,td):last-child {padding-inline-end:16px}
    ${content} table:not([role]) > tbody > tr > td > a {
      color: inherit;
      text-decoration: none;
      text-underline-offset: .19em;
    }
    ${content} table:not([role]) > tbody > tr > td:first-child > a,
    ${orders} td:nth-child(2) > a {
      color: var(--sc-refresh-accent);
      font-weight: 600;
    }
    ${tableFrame} {
      background-color: var(--sc-refresh-surface) !important;
      box-shadow: var(--sc-refresh-shadow);
      border: 0;
      border-radius: var(--sc-refresh-radius);
      max-inline-size: 100%;
      min-inline-size: 0;
    }
    ${orders} {
      background-color: var(--sc-refresh-surface);
      color: var(--sc-refresh-ink);
      min-inline-size: 0;
      max-inline-size: 100%;
      border: 0;
      margin-block: 0 16px;
      padding-block-end: 5px;
      border-radius: var(--sc-refresh-radius);
      box-shadow: var(--sc-refresh-shadow);
    }
    ${orders} > div:has(> table) {
      border:0; border-radius:0;
      background-color:transparent !important;
      box-shadow:none;
      max-inline-size:100%;
      overflow-x:auto;
      scrollbar-width:thin;
    }
    ${orders} > div:first-child:not(:has(table)) {
      background-color: transparent;
      padding: 12px 16px;
      border: 0;
      font-size: .96rem;
      font-weight: 650;
    }
    ${orders} > div:first-child:has(> div > p):has(> span:last-child):not(:has(table)) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      column-gap: 10px;
    }
    ${orders} > div:first-child:not(:has(table)) > p,
    ${orders} > div:first-child:not(:has(table)) > div > p { margin-block: 0; }
    ${orders} > div:first-child:has(> div > p):not(:has(table)) > span:last-child {
      color: var(--sc-refresh-muted);
      font-size: .75rem;
      font-variant-numeric: tabular-nums;
    }
    ${orders} td:first-child > span:has(+ a) { margin-inline-end: .4em; }
    ${orders} td:first-child > a:has(+ button) { margin-inline-end: .55em; }
    ${orders} > div:first-child:not(:has(table)) > span:last-child {
      background-color: var(--sc-refresh-raised); padding: 2px 7px; border-radius: 6px;
    }
    ${orders} > div:not(:has(table)):not(:first-child) > p {
      color: var(--sc-refresh-muted); font-size: .88rem; margin: 0 16px 12px;
    }
    ${orders} td:first-child > button${neutral}:not([role="combobox"]) {
      border: 0; border-radius: 6px; min-block-size: 30px;
      background-color: var(--sc-refresh-raised); color: var(--sc-refresh-copy);
      font-size: .78rem; padding: 4px 8px;
    }
    ${orders} td:first-child > span:has(+ a) {color: var(--sc-refresh-muted); font-size: .8rem}
    ${orders} td:nth-child(2) > a { color: var(--sc-refresh-ink); }
    ${orders} td > button[role="combobox"]:not([style],[class*="bg-"],[class*="text-"]) {
      background: var(--sc-refresh-raised); color: var(--sc-refresh-copy); border: 0; padding: 6px 10px; font-size:.8rem;
    }
    /* Keep the same columns aligned across separate status groups. Only
       apply these widths to the known nine-column queue, never role grids. */
    ${orders} table:not([role]):has(> thead > tr > th:nth-child(9):last-child):not(:has(th[colspan])) {
      table-layout: fixed; width: 100%; min-inline-size: 1120px;

      & > thead > tr > th:first-child { width: 18%; }
      & > thead > tr > th:nth-child(2) { width: 14%; }
      & > thead > tr > th:nth-child(3) { width: 12%; }
      & > thead > tr > th:nth-child(4) { width: 7%; }
      & > thead > tr > th:nth-child(5), & > thead > tr > th:nth-child(6) { width: 10%; }
      & > thead > tr > th:nth-child(7) { width: 10%; }
      & > thead > tr > th:nth-child(8) { width: 10%; }
      & :is(th,td) {
        padding-inline: 10px; white-space: normal; overflow-wrap: anywhere;
        vertical-align: middle;
      }
      & :is(th,td):first-child {padding-inline-start:16px}
      & :is(th,td):is(:nth-child(7),:nth-child(8)) {padding-inline:6px}
      & td > :is(a,button) { white-space: normal; max-inline-size:100%; overflow-wrap:anywhere; }
    }

    ${orderPane} :is(p, li) {
      line-height: 1.55;
      overflow-wrap: anywhere;
    }

    /* Project sections stay in their original DOM and keyboard order.
       The existing mobile navigation remains available below its native breakpoint. */
    @media (min-width: 1024px) {
      ${projectLayout} {
        grid-template-columns: minmax(0, 1fr) !important;
        align-items: start;
        gap: 12px;
      }
      ${projectLayout} > div:first-child {
        position: static;
        min-inline-size: 0;
        inline-size: auto;
        max-inline-size: none;
      }
      ${projectNavCard} {
        padding: 0;
        overflow: visible;
        background-color: transparent !important;
        border: 0;
        border-block-end: 1px solid var(--sc-refresh-soft-line);
        border-radius: 0;
      }
      ${projectNav} {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: 3px;
      }
      ${projectNav} > span.border-t {
        align-self: center;
        block-size: 20px;
        inline-size: 0;
        margin-inline: 3px;
        border: 0;
        border-inline-start: 1px solid var(--sc-refresh-soft-line);
      }
      ${projectNav} > div {
        flex: 0 0 auto;
        min-inline-size: 0;
      }
      ${projectNav} > div > button {
        min-block-size: 42px;
        padding: 6px clamp(6px,.62vw,11px);
        font-weight: 550;
        font-size: .85rem;
        gap: 6px;
        white-space: nowrap;
        color: var(--sc-refresh-muted);
        background-color: transparent !important;
        border: 0;
      }
      ${projectNav} > div:is([class~="bg-success/15"], :has(> button:is([aria-current="page"], [aria-pressed="true"]))) {
        color: var(--sc-refresh-accent);
        background-color: transparent;
        border-radius: 0;
        box-shadow: inset 0 -2px var(--sc-refresh-accent);
      }
      ${projectNav} > div:is([class~="bg-success/15"], :has(> button:is([aria-current="page"], [aria-pressed="true"]))) > button {
        color: inherit;
      }
      ${projectNav} > div:not([class~="bg-success/15"]):not(:has(> button:is([aria-current="page"],[aria-pressed="true"]))) > button > svg {
        color: var(--sc-refresh-muted);
      }
    }

    @media (max-width: 1023px) {
      ${projectNavCard}, ${projectNav} {
        padding: 0;
        border: 0;
        background-color: transparent !important;
        box-shadow: none;
      }
      ${projectNav} {gap: 3px;}
      ${projectNav} > div > button {
        min-block-size: 37px;
        padding: 6px 8px;
        gap: 5px;
        font-size: .81rem;
        font-weight: 530;
        border: 0;
        border-radius: 7px;
        background: transparent;
        color: var(--sc-refresh-muted);
      }
      ${projectNav} > div > button:is([aria-current="page"],[aria-pressed="true"]),
      ${projectNav} > div[class~="bg-success/15"] > button {
        background-color: var(--sc-refresh-selection);
        color: var(--sc-refresh-accent);
      }
      ${projectNav} > div > button:hover { background-color: var(--sc-refresh-hover); }
      ${projectMeta} { min-inline-size:0; }
      ${projectLayout} { gap: 12px; }
    }
    ${projectFrame} { max-inline-size: 1480px; padding-block-start: 13px; }
    ${projectMeta} :is(a,button):is(.border,.rounded-full,[class*="font-mono"])${neutral} {
      display: inline-flex; align-items: center; min-block-size: 24px;
      background: transparent; border: 0; color: var(--sc-refresh-accent);
      font-size: .8rem; padding: 2px 4px; text-decoration: none;
    }
    ${projectMeta} :is(a,button):hover {text-decoration: underline; text-underline-offset: .18em}
    ${projectMeta} :is(div,p):has(> a + a) {display:flex; flex-wrap:wrap; align-items:center; gap:3px 6px}
    ${projectMeta} :is(div,p):has(> a + a) > a {padding-inline: 3px}
    ${projectMeta} :is(div,p) > .text-xs.uppercase {font-size: .7rem; color:var(--sc-refresh-muted); letter-spacing:.04em}
    ${projectMeta} :is(div,p) > .text-muted-foreground {color:var(--sc-refresh-muted)}
    ${projectNav} > div > button > svg {inline-size: 16px; block-size: 16px}
    ${projectNav} > div > button:hover {color:var(--sc-refresh-ink);}
    ${projectNav} > div > button > span.rounded-full {font-size: .72rem; min-inline-size: 18px; padding: 1px 5px;}
    ${projectNav} > div > button:is([aria-current="page"],[aria-pressed="true"]) {font-weight:650}
    /* Stretch the title row, not the column that also contains every order. */
    ${orderToolbar} {
      align-self:stretch; min-inline-size:0; justify-content:flex-start;
      align-items:center; gap:7px 9px;
    }
    ${orderToolbar} > h2 {margin:0;}
    ${orderToolbar} > h2 ~ div.flex.items-center:last-child:not(:has(> a.bg-primary)) {
      margin-inline-start:auto; color:var(--sc-refresh-copy);
      font-variant-numeric:tabular-nums;
    }
    @media (max-width:540px) {
      ${orderToolbar} > h2 ~ div.flex.items-center:last-child:not(:has(> a.bg-primary)) {
        flex-basis:100%; margin-inline-start:0;
      }
    }

    ${projectFrame} a:not([class]):not([style]) {color: var(--sc-refresh-accent);}
    ${projectMeta} .text-xs.uppercase {color: var(--sc-refresh-muted);}
    ${workspace} ${sidebar} nav strong {color: var(--sc-refresh-muted); opacity:1}
    ${projectMeta} { gap: 6px; }
    ${projectMeta} > div:has(> h1) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px 7px;
    }
    ${projectMeta} > div:has(> h1) > p { flex-basis: 100%; margin-block: 0; }
    ${projectMeta} > div.flex.flex-col:has(> p.flex.flex-wrap) > :is(div,p) {
      line-height: 1.4;
      font-size: .84rem;
    }
    ${projectMeta} > div > h1 ~ span { margin-inline-start: 0; }
    ${projectTitle} {
      display: flex;
      flex-basis: 100%;
      flex-wrap: wrap;
      align-items: baseline;
      gap: .08em .43em;
      font-size: clamp(1.58rem, 1.06rem + 1vw, 2rem);
      line-height: 1.16;
      letter-spacing: -.035em;
      text-wrap: initial;
      margin-block: 0;
    }
    ${projectTitle} > span.text-brand-electric {
      order: 1;
      color: var(--sc-refresh-muted);
      font-size: .5em;
      font-weight: 570;
      letter-spacing: 0;
      padding: 0; border: 0; font-variant-numeric: tabular-nums;
    }
    ${projectLayout} div.flex.flex-wrap:has(> h2) > h2 {
      color: var(--sc-refresh-ink);
      font-size: 1.18rem;
      font-weight: 690;
    }
    ${projectLayout} div.flex.flex-wrap:has(> h2) > span:has(> svg) {
      background-color: transparent;
      color: var(--sc-refresh-muted);
    }
    ${projectLayout} div.flex.flex-wrap:has(> h2) > div > a.bg-primary,
    ${orderBody} > div:first-child a.bg-primary {
      color: var(--sc-refresh-accent) !important;
      background-color: var(--sc-refresh-selection) !important;
      border: 0;
      min-block-size: 36px;
    }
    ${projectLayout} div.flex.flex-wrap:has(> h2) > div > a.bg-primary:hover,
    ${orderBody} > div:first-child a.bg-primary:hover {
      background-color: var(--sc-refresh-hover) !important;
    }
    ${projectStatus} {
      inline-size: fit-content;
      max-inline-size: 100%;
      padding: 4px 0;
      gap: 2px;
      border: 0; box-shadow: none;
      background-color: transparent !important;
      color: var(--sc-refresh-ink);
    }
    ${projectStatus} > span:first-child { color: var(--sc-refresh-muted); font-size: .69rem; }
    ${projectStatus} > span.font-heading { color: var(--sc-refresh-accent); font-size: .94rem; line-height: 1.35; }
    ${content} div:has(> div.rounded-xl.text-brand-foreground > span.text-xs + span.font-heading) {
      align-items: flex-end;
    }

    /* One work area. Leave the native accordion, content, links and inputs intact. */
    ${orderCard}, ${orderBody},
    ${content} [role="region"]:has(> div.flex.flex-col.gap-5.p-6 > div.grid.border-y) {
      border: 0;
      box-shadow: none;
      background-color: transparent !important;
      border-radius: 0;
    }
    /* This empty accent belongs to the native continuous card. With split
       panels its paint bleeds through the gutters. Keep the toggle and badges. */
    ${orderCard} > span.absolute.w-1.rounded-l-xl:empty:has(+ button[aria-expanded]):not([role],[tabindex]) {
      background-color:transparent !important;
    }
    ${orderCard} > button:first-of-type {
      background: transparent;
      color: var(--sc-refresh-copy);
      font-size: .86rem;
      min-block-size: 36px;
      padding: 6px 13px;
      border: 0;
      box-shadow: none;
      border-radius: 9px;
    }
    ${orderCard} > button[aria-expanded="true"] {
      background: var(--sc-refresh-selection);
      color: var(--sc-refresh-ink);
    }
    ${orderCard} > button:focus-visible { outline-offset: -3px !important; }
    ${orderBody} {
      min-inline-size: 0;
      gap: 22px;
      padding: 18px 2px 24px;
    }
    ${orderBody} > * { min-inline-size: 0; }
    ${orderBody} > div:first-child {
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      padding: 0;
      border: 0;
    }
    ${orderBody} > div:first-child > div:has(> a.bg-primary, > button) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      min-inline-size: 0;
    }
    ${orderBody} > div:first-child > div > :is(a,button)${neutral},
    ${orderBody} > div:first-child > div > div > button${neutral},
    ${fileRow} button${neutral} {
      color: var(--sc-refresh-copy);
      background-color: transparent;
      border: 0;
      box-shadow: none;
      padding: 6px 9px;
      min-block-size: 34px;
      min-inline-size: 32px;
      font-size: .84rem;
      font-weight: 550;
      border-radius: 7px;
    }
    ${orderBody} > div:first-child > div > :is(a,button)${neutral}:hover,
    ${orderBody} > div:first-child > div > div > button${neutral}:hover,
    ${fileRow} button${neutral}:hover,
    ${filters} > div.inline-flex > button${neutral}:hover {
      background-color: var(--sc-refresh-hover);
      color: var(--sc-refresh-ink);
    }
    ${orderBody} > div:first-child :is(h2,h3) {
      font-size: 1.28rem; font-weight: 650; line-height: 1.4;
      color: var(--sc-refresh-ink); letter-spacing: -.015em;
    }
    ${orderBody} > div:first-child > div > p:first-child {
      color: var(--sc-refresh-muted); font-size:.71rem; letter-spacing:.055em; font-weight:600;
    }
    ${orderBody} > div:first-child > div > p:last-child {
      color: var(--sc-refresh-muted); font-size:.82rem;
    }
    ${orderFields} {
      padding: 16px;
      gap: 12px;
      border: 0;
      border-radius: 14px;
      background-color: var(--sc-refresh-surface);
      font-variant-numeric: tabular-nums;
    }
    ${orderFields}::before {
      content: "Order details";
      grid-column: 1 / -1;
      padding-block-end: 6px;
      color: var(--sc-refresh-ink);
      font-size: 1.03rem;
      font-weight: 640;
      letter-spacing: -.015em;
    }
    ${orderFields} ${editField} {
      min-inline-size: 0;
      max-inline-size: 100%;
      color: var(--sc-refresh-ink);
      font-size: .87rem;
      font-weight: 525;
      padding-block: 6px;
      min-block-size: 35px;
      border-color: transparent;
      border-radius: 7px;
      box-shadow: none;
      background-color: var(--sc-refresh-field);
    }
    ${orderFields} button[role="combobox"] .truncate {
      white-space: normal; overflow-wrap: anywhere;
    }
    ${orderFields} ${editField}:is(:hover,:focus-visible) {background-color: var(--sc-refresh-hover)}
    ${orderFields} input:is([type="text"],[type="date"],[type="number"]):not([aria-invalid="true"],[class*="danger"],[class*="destructive"]) {
      border-block-end: 1px solid color-mix(in srgb, var(--sc-refresh-muted), var(--sc-refresh-field) 25%);
    }
    ${orderFields} :is([aria-invalid="true"],[data-invalid="true"]):not(:focus-visible) {
      outline: 2px solid light-dark(#b12435,#ff8d96); outline-offset: 1px;
    }
    ${orderFields} > div:has(> :is(p,label) + :is(button,select,input,div)) > :is(p,label),
    ${hoursRow} > div:has(> p):not(:has(button)) > p {
      color: var(--sc-refresh-muted);
      font-size: .81rem;
      font-weight: 500;
      text-transform: none;
      letter-spacing: normal;
      line-height: 1.3;
      margin-block: 0;
    }
    ${hoursRow} > button${neutral}, ${timerGroup} button${neutral} {
      min-block-size: 34px;
      border: 0; border-radius: 8px;
      color: var(--sc-refresh-ink);
      background: var(--sc-refresh-hover);
    }
    ${timerGroup}, ${timerGroup} > div:has(> button + button) {
      min-inline-size: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      justify-content: flex-start;
    }
    ${timerGroup} > :is(span,p):not(:has(button)) {flex: 1 1 115px; font-size:.8rem; color: var(--sc-refresh-muted);}
    ${timerGroup} :is(button,a) {white-space: nowrap; min-block-size: 34px; font-size:.84rem}
    ${brief}, ${drawings}, ${history} {
      padding: 0;
      border: 0;
      min-inline-size: 0;
      align-self: start;
    }
    ${brief} > [class~="bg-muted/30"] {
      max-inline-size: min(100%, 70ch);
      padding: 1px 0;
      color: var(--sc-refresh-copy);
      font-size: .95rem;
      line-height: 1.65;
      overflow-wrap: anywhere;
      background-color: transparent;
      border: 0;
      box-shadow: none;
    }
    ${brief} > [class~="bg-muted/30"] :is(p,ul,ol,blockquote) {
      margin-block: .58em;
      line-height: inherit;
      overflow-wrap: anywhere;
    }
    ${brief} > [class~="bg-muted/30"] :is(ul,ol) { padding-inline-start: 1.45em; }
    ${brief} > [class~="bg-muted/30"] li + li { margin-block-start: .26em; }
    ${brief} > [class~="bg-muted/30"] p:empty { min-block-size: 0; margin: 0; }
    ${brief} > [class~="bg-muted/30"] a:not([style]) { color:var(--sc-refresh-accent); text-underline-offset: .18em; text-decoration: underline; }
    ${brief} > [class~="bg-muted/30"] mark:not([style],[class]) {
      background-color: light-dark(#fff0bd,#514329); color: light-dark(#604400,#ffe5a1);
      border-radius: 3px; padding: 2px 3px; box-decoration-break: clone;
    }
    ${brief} > :is(h2,h3), ${brief} > div:first-child > p,
    ${drawings} > div:first-child > :is(h2,h3),
    ${drawings} > div:first-child > div:first-child > p,
    ${history} > :is(h2,h3), ${history} > div:first-child > p {
      color: var(--sc-refresh-ink);
      font-size: 1.03rem;
      line-height: 1.35;
      font-weight: 640;
      text-transform: none;
      letter-spacing: -.015em;
      margin: 0 0 5px;
    }
    ${drawings} > div:first-child > div.flex.flex-col { gap: 9px; }
    ${drawings} :is(a,button):focus-visible { outline-offset: 2px; }
    ${fileRow} {
      padding: 12px; gap: 9px;
      background-color: var(--sc-refresh-surface);
      border: 0; border-radius: 10px;
      font-size: .86rem;
    }
    ${fileRow} > :is(div,span):not(.shrink-0) { min-inline-size: 0; overflow-wrap: anywhere; }
    ${fileRow} :is(.truncate,strong,a) { overflow-wrap: anywhere; white-space: normal; }
    ${fileRow} :is(.text-xs,p) { font-size: .77rem; color: var(--sc-refresh-muted); }
    ${drawings} .border-dashed {border-color: var(--sc-refresh-line); border-radius: 9px; background-color: transparent;}
    ${history} > ol { margin-block: 8px 0; font-size: .87rem; color: var(--sc-refresh-muted); }
    ${history} > ol > li {padding-block: 4px;}
    /* Only split recognized orders with a brief, files and optional history.
       Extra notices retain native flow so they cannot fall after the brief. */
    @media (min-width: 1024px) {
      ${splitOrder} {
        display: grid;
        grid-template-columns: minmax(0,1fr) clamp(332px,33%,410px);
        grid-template-areas:
          "header fields"
          "brief fields"
          "brief drawings"
          "history drawings";
        grid-template-rows: max-content auto auto 1fr;
        align-items: start;
        gap: 16px clamp(26px,3vw,54px);
        padding: 18px 10px 28px;
      }
      ${orderBody} > div:first-child { grid-area: header; }
      ${orderFields} {
        grid-area: fields;
        grid-template-columns: minmax(0,1fr);
        gap: 7px;
      }
      ${orderFields} > * { grid-column: 1 / -1; min-inline-size:0; }
      ${orderFields} > div:has(> :is(p,label) + :is(button,select,input,div)),
      ${hoursRow} > div:has(> p):not(:has(button)) {
        display: grid;
        grid-template-columns: minmax(93px,.79fr) minmax(0,1.32fr);
        align-items: center;
        column-gap: 7px;
        min-block-size: 36px;
        padding: 0;
        border: 0;
      }
      ${hoursRow} {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        align-items: stretch;
        row-gap: 13px;
      }
      ${brief} { grid-area: brief; }
      ${drawings} { grid-area: drawings; }
      ${history} { grid-area: history; }
    }
    /* Short, paired fields avoid burying the attached file. Respect extra
       fields and the native timer wrapping when the site's layout changes. */
    @media (min-width: 1024px) {
      ${orderFields}:has(> div:nth-child(5):last-child.flex > div > p) {
        grid-template-columns: repeat(2, minmax(0,1fr));
        gap: 10px 12px;
        padding: 15px 17px;
        &::before {padding-block-end: 0;}
        & > div:nth-child(-n+4) {
          grid-column: auto;
          grid-template-columns: minmax(0,1fr);
          display: grid;
          align-content: start;
          gap: 4px;
          min-inline-size: 0;
        }
        & > div:nth-child(-n+4) > :is(label,p) {font-size: .78rem;}
        & > div:nth-child(-n+4) > :is(button,div,select,input) {min-inline-size:0; max-inline-size:100%}
        & > div:nth-child(-n+4) :is(button,select) {white-space:normal; overflow-wrap:anywhere; block-size:auto}
        & > div:last-child {row-gap: 7px;}
        & > div:last-child > div:has(> p):not(:has(button)) {grid-template-columns: minmax(80px,1fr) minmax(0,1fr);gap:12px;}
      }
      ${orderBody} > div:first-child {min-block-size: 63px;}
      ${brief} {padding-top: 3px}
      ${history} {padding-top: 6px}
    }
    @media (max-width: 1023px) {
      ${orderFields} > div { min-inline-size: 0; }
      ${orderFields} > div > :is(p,label) { margin-block-end: 5px; }
      ${orderBody} > div:first-child { align-items: flex-start; }
    }
    @media (max-width: 700px) {
      ${content} div:has(> div.rounded-xl.text-brand-foreground > span.text-xs + span.font-heading) {
        align-items: flex-start;
      }
      ${orderFields} {grid-template-columns:minmax(0,1fr)}
      ${orderFields} > * {grid-column:1/-1}
      ${orderBody} > div:first-child > div > :is(a,button) {min-block-size: 40px}
    }

    @media (min-width: 380px) and (max-width: 1023px) {
      ${orderFields}:has(> div:nth-child(5):last-child.flex > div > p) {
        grid-template-columns: repeat(2,minmax(0,1fr));
        gap: 9px;
        padding: 12px;
        & > div:nth-child(-n+4) {grid-column:auto;}
        & > div:nth-child(-n+4) :is(button,select) { max-inline-size:100%; white-space:normal; block-size:auto; overflow-wrap:anywhere; }
      }
    }
    @media (min-width: 1024px) and (max-height: 820px) {
      ${projectFrame} {padding-block-start: 7px;}
      ${projectLayout} {gap: 8px;}
      ${projectNav} > div > button {min-block-size: 36px;}
      ${orderBody} {padding-block-start:12px;}
      ${orderFields}:has(> div:nth-child(5):last-child.flex > div > p) {gap:6px 10px;padding-block:11px;}
      ${orderFields} ${editField} {min-block-size:32px; padding-block:4px;}
    }

    /* Project header, navigation and order content have distinct elevations.
       Leave collapsed regions, native controls and the tab order alone. */
    ${projectStatus} {
      background-color:var(--sc-refresh-selection) !important;
      border-radius:11px; padding:9px 15px; line-height:1.35;
      color:var(--sc-refresh-ink);
    }
    ${projectStatus} > span:first-child {color:var(--sc-refresh-copy);letter-spacing:.045em}
    /* Shared across project tabs. Only flatten the unlabelled layout wrapper
       when both native heading and project status have the expected structure. */
    ${projectSummary} {
      --header-x:clamp(14px,1.4vw,22px);
      --header-y:16px;
      display:grid; grid-template-columns:minmax(0,1fr) fit-content(29%);
      align-items:center; gap:0 16px;
      background-color:var(--sc-refresh-surface);
      border-radius:var(--sc-refresh-radius); box-shadow:var(--sc-refresh-shadow);
    }
    ${projectSummary} > div.flex.min-w-0:has(> div > h1.font-heading) {display:contents;}
    ${identity} {
      min-inline-size:0; padding:var(--header-y) 0 var(--header-y) var(--header-x);
      gap:8px; overflow-wrap:anywhere;
    }
    ${identity} > h1 {
      min-inline-size:0; align-items:center; gap:6px 12px;
      letter-spacing:-.025em; font-size:clamp(1.4rem,1.05rem + .75vw,1.9rem);
    }
    ${identity} > h1 > span.text-brand-electric {
      color:var(--sc-refresh-copy); background-color:var(--sc-refresh-field);
      font-size:.84rem; font-weight:570; letter-spacing:.025em;
      padding:4px 8px; border-radius:6px; margin:0;
    }
    ${identity} > p {
      flex:1 1 20rem; min-inline-size:0;
      color:var(--sc-refresh-muted); font-size:.83rem; line-height:1.45;
    }
    ${projectSummary} > div:has(> .text-brand-foreground.rounded-xl) {
      grid-column:2; grid-row:1; justify-self:end; align-items:flex-end;
      inline-size:fit-content; max-inline-size:100%; min-inline-size:0;
      padding:12px var(--header-x) 12px 0; overflow-wrap:anywhere;
    }
    ${facts} {
      grid-column:1/-1; flex-flow:row wrap; align-items:center;
      gap:12px clamp(24px,2.3vw,42px);
      padding:12px var(--header-x); min-inline-size:0;
      background-color:var(--sc-refresh-raised);
      border-radius:0 0 var(--sc-refresh-radius) var(--sc-refresh-radius);
    }
    ${facts} > :is(div,p) {
      margin:0; min-inline-size:0; max-inline-size:100%;
      overflow-wrap:anywhere; color:var(--sc-refresh-copy);
    }
    ${team} {gap:10px clamp(24px,2.3vw,42px);align-items:flex-start;}
    ${team} > span.flex {flex-direction:column;align-items:flex-start;gap:3px;min-inline-size:0;}
    ${team} > span.flex > span.text-xs, ${address}::before {
      font-size:.7rem; line-height:1.25; font-weight:600; text-transform:uppercase;
      letter-spacing:.055em; color:var(--sc-refresh-muted);
    }
    ${team} > span.flex > span.text-sm, ${address} > span:first-child {
      font-size:.91rem; font-weight:550; line-height:1.45; color:var(--sc-refresh-ink);
    }
    ${address} {gap:3px 12px; align-items:center; flex:1 1 min(100%,26rem);}
    ${address}::before {content:"Location";flex-basis:100%;}
    ${address} > span:first-child {min-inline-size:0; max-inline-size:100%; font-weight:480;}
    ${address} > span:first-child > svg {flex-shrink:0; color:var(--sc-refresh-muted);}
    ${address} > button.text-brand-electric {color:var(--sc-refresh-accent);font-size:.84rem;min-block-size:24px;}
    ${facts} > div:has(> span.text-xs.uppercase + div > a) {
      flex-direction:column;align-items:flex-start;gap:3px;
    }
    @media (max-width:760px) {
      ${projectSummary} {grid-template-columns:minmax(0,1fr);--header-y:13px;}
      ${identity} {padding-inline-end:var(--header-x);}
      ${projectSummary} > div:has(> .text-brand-foreground.rounded-xl) {
        grid-column:1; grid-row:auto; justify-self:start; align-items:flex-start;
        padding:0 var(--header-x) var(--header-y);
      }
      ${facts} {grid-row:3;}
      ${address} {flex-basis:100%;}
    }
    @media (min-width:1024px) and (max-height:820px) {
      ${content} div:has(> div.flex.flex-col > div.flex.min-w-0 > div > h1.font-heading > span.text-brand-electric) {
        margin-block:8px;row-gap:8px;
      }
      ${projectLayout} > div.min-w-0 > div.flex.flex-col:has(> div.flex.flex-wrap > h2) {row-gap:9px;}
      ${orderToolbar} {margin:0;}
      ${orderCard} > button:first-of-type {min-block-size:34px; padding-block:4px;}
      ${projectSummary} {--header-y:9px;}
      ${identity} {gap:5px 8px;}
      ${facts} {padding-block:7px; gap:6px 20px;}
      ${team} {gap:8px 20px;}
      ${team} > span.flex {flex-direction:row; align-items:baseline; gap:6px;}
      ${facts} > div:has(> span.text-xs.uppercase + div > a) {flex-direction:row;align-items:center;gap:6px;}
      ${address} {flex-basis:auto; flex-grow:0;}
      ${address}::before {content:none;}
    }
    ${projectNavCard} {
      background-color:var(--sc-refresh-surface) !important; border:0;
      border-radius:12px; padding:4px 5px; box-shadow:var(--sc-refresh-shadow);
    }
    ${projectNav} {padding:0; gap:3px; border:0;}
    ${projectNav} > div:is([class~="bg-success/15"],:has(> button:is([aria-pressed="true"],[aria-current="page"]))) {
      background-color:var(--sc-refresh-selection) !important;
      border-radius:8px; box-shadow:none; color:var(--sc-refresh-accent);
    }
    ${projectNav} > div > button {min-block-size:38px;}
    @media (min-width:1024px) and (max-width:1460px) {
      ${projectNav} > div > button {padding-inline:6px; gap:5px;font-size:.819rem;}
    }
    ${projectNav} > div > button:is([aria-pressed="true"],[aria-current="page"]) {
      color:var(--sc-refresh-accent); font-weight:650;
    }
    ${projectNav} > div > button:not([aria-pressed="true"],[aria-current="page"]):hover {
      background-color:var(--sc-refresh-hover) !important; border-radius:8px;
    }
    ${projectLayout} > div.min-w-0 :is(.bg-card,[data-slot="card"]) > dl:has(> div > dt):not(:has(> dt)),
    ${projectLayout} > div.min-w-0 > section > dl:has(> div > dt):not(:has(> dt)) {
      display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));
      gap:16px; margin-block:0;
    }
    ${projectLayout} > div.min-w-0 dl > div > dt {
      color:var(--sc-refresh-muted); font-size:.81rem; font-weight:510;
    }
    ${projectLayout} > div.min-w-0 dl > div > dd {
      margin:4px 0 0; color:var(--sc-refresh-ink); font-weight:585; overflow-wrap:anywhere;
    }
    ${orderPane}:not(:has(> div.flex.flex-col.gap-5.p-6 > div.grid.border-y)) {
      background-color:var(--sc-refresh-surface);
      color:var(--sc-refresh-ink); border:0; border-radius:var(--sc-refresh-radius);
    }
    ${orderCard} > button[aria-expanded="false"] {background-color:var(--sc-refresh-rail)}
    ${orderCard} > button[aria-expanded="false"]:hover {background-color:var(--sc-refresh-raised)}
    ${orderCard} > button[aria-expanded="true"] {background-color:var(--sc-refresh-selection)}
    ${orderBody} {gap:14px; padding:14px 0 20px;}
    ${orderBody} > div:first-child, ${brief}, ${drawings}, ${history}, ${orderFields} {
      align-self:stretch;
      border-radius:var(--sc-refresh-radius);
      color:var(--sc-refresh-ink);
      background-color:var(--sc-refresh-surface);
      box-shadow:var(--sc-refresh-shadow);
      min-inline-size:0;
    }
    ${orderBody} > div:first-child,
    ${brief}, ${drawings}, ${history} {padding:var(--sc-refresh-pad);}
    ${orderBody} > div:first-child {
      background-color:var(--sc-refresh-raised); padding-block:13px;
    }
    ${orderBody} > div:first-child a.bg-primary,
    ${orderBody} > div:first-child button.bg-primary {
      color:var(--sc-refresh-on-accent) !important;
      background-color:var(--sc-refresh-accent) !important;
    }
    ${orderBody} > div:first-child > div > :is(a,button)${neutral}:hover {
      background-color:var(--sc-refresh-field); color:var(--sc-refresh-ink);
    }
    ${fileRow} {
      background-color:var(--sc-refresh-field); padding:11px; gap:9px;
    }
    ${drawings} .border-dashed {
      background-color:var(--sc-refresh-raised); border-color:transparent;
      color:var(--sc-refresh-accent); min-block-size:35px;
    }
    ${drawings} .border-dashed:hover {background-color:var(--sc-refresh-hover);}
    ${history} > ol > li {
      padding:8px 12px; border-inline-start:3px solid var(--sc-refresh-accent);
      color:var(--sc-refresh-copy);
    }
    ${orderFields} > div:nth-child(-n+4) button[role="combobox"]${neutral} {
      background-color:var(--sc-refresh-field);
    }
    ${orderFields} > div:nth-child(-n+4) button[aria-expanded="true"] {
      background-color:var(--sc-refresh-selection);
    }
    @media(min-width:1024px) {
      ${splitOrder} {
        grid-template-rows:max-content auto auto minmax(0,1fr);
        gap:0 clamp(14px,1.35vw,22px);
        padding:12px 0 20px;
        & > div:first-child {
          border-end-start-radius:0; border-end-end-radius:0;
          box-shadow:none;
        }
        & > [class~="gap-1.5"]:has(> [class~="bg-muted/30"]) {
          border-start-start-radius:0; border-start-end-radius:0;
          padding-block:16px; margin:0; align-self:stretch;
        }
        & > div:has(> ol), & > .gap-4:has(> [class~="gap-1.5"]) {
          margin-block-start:14px; align-self:start;
        }
        & > .gap-4:has(> [class~="gap-1.5"]) {padding:14px 16px;}
        & > .grid.border-y {align-self:start;}
      }
    }
    @media(min-width:1024px) and (max-height:820px) {
      ${splitOrder} {padding-block-start:9px;}
      ${splitOrder} > .gap-4:has(> [class~="gap-1.5"]) {padding:11px 14px; margin-block-start:10px;}
      ${fileRow} {padding-block:6px;}
    }

    /* Keep the two kinds of project references in reading order. Repeated
       IDs are text, not a long row of pill buttons. Actual links stay distinct. */
    ${facts}:has(> div.flex.flex-wrap > span.text-xs:first-child + :is(a,span).rounded-full.bg-card) {
      row-gap:6px;
    }
    ${references} {
      --label-room:6.25rem;
      box-sizing:border-box;
      flex:1 0 100%; max-inline-size:100%; padding-inline-start:var(--label-room);
      align-items:baseline; column-gap:0; row-gap:2px;
    }
    ${references}:not(div:has(> span.text-xs + .rounded-full.bg-card) + div) {
      padding-block-start:9px; margin-block-start:4px;
      border-block-start:1px solid color-mix(in srgb,var(--sc-refresh-copy) 15%,transparent);
    }
    ${references} > span:first-child {
      margin-inline-start:calc(-1 * var(--label-room));
      flex:0 0 var(--label-room); color:var(--sc-refresh-muted);
      font-size:.7rem; font-weight:600; letter-spacing:.055em; text-transform:uppercase;
    }
    ${references} > :is(span,a).rounded-full.bg-card {
      display:inline-flex; flex:0 0 auto; min-inline-size:6.42rem; max-inline-size:100%;
      justify-content:flex-start; align-items:center; box-sizing:border-box;
      font:500 .86rem/1.5 ui-monospace,Consolas,monospace; font-variant-numeric:tabular-nums;
      overflow-wrap:anywhere; white-space:normal; margin:0; padding:1px 6px 1px 0;
      background-color:transparent !important; box-shadow:none; border:0; border-radius:4px;
      color:var(--sc-refresh-copy) !important;
    }
    ${references} > a.rounded-full.bg-card {
      min-block-size:26px; color:var(--sc-refresh-accent) !important;
      font-weight:650; text-decoration:underline; text-underline-offset:3px;
      text-decoration-color:color-mix(in srgb,currentColor 40%,transparent);
    }
    ${references} > a.rounded-full.bg-card > span {color:inherit;}
    ${references} > a.rounded-full.bg-card:hover {text-decoration-color:currentColor;}
    @media (max-width:700px) {
      ${references} {--label-room:0px;row-gap:5px;}
      ${references} > span:first-child {flex-basis:100%;}
      ${references} > a.rounded-full.bg-card {min-block-size:40px;}
    }
    /* Keep collapsed order dates and status groups in predictable columns. */
    @media (min-width:1100px) {
      ${orderCard} > button[aria-expanded] > span.min-w-0 > span.flex.flex-wrap:has(> span.truncate + span.ml-auto:last-child):has(> span.text-brand-electric:first-child + span.text-xs + span.truncate) {
        display:grid; grid-template-columns:3.4rem 7.3rem minmax(0,1fr) minmax(14rem,max-content);
        align-items:center; gap:10px;
      }
    }

    /* Project tabs with outlined sections instead of bg-card. Keep empty
       states, upload areas, focus rings, previews and selection colors native. */
    ${projectPanel} > :is(section,div) > :is(div,section,article):is(.rounded-xl,.rounded-lg).border:has(> header,> h3,> .flex > h3,> .flex > div > h3):not(.bg-card,.border-dashed,[role],[style],[class*="warning"],[class*="danger"]),
    ${folder} {
      border-color:transparent; border-radius:var(--sc-refresh-radius);
      background-color:var(--sc-refresh-surface); box-shadow:var(--sc-refresh-shadow);
      min-inline-size:0; color:var(--sc-refresh-ink);
    }
    ${library} :is(div,header).flex:has(> h2):has(button) {
      display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap;
      gap:10px 16px; min-inline-size:0;
    }
    ${library} h2 {font-size:1.24rem; font-weight:660; letter-spacing:-.025em;}
    ${library} :is(div,header).flex:has(> h2) > div.flex:has(> button) {
      flex-wrap:wrap; gap:7px; min-inline-size:0;
    }
    ${library} :is(div,header).flex:has(> h2) > div.flex > button${neutral} {
      border-color:transparent; background-color:var(--sc-refresh-raised);
      color:var(--sc-refresh-copy); min-block-size:34px; border-radius:8px;
    }
    ${libraryTabs}, ${libraryTags} {
      flex-wrap:wrap; gap:5px; border-color:transparent; border-radius:12px;
      padding:6px; min-inline-size:0; background-color:var(--sc-refresh-surface);
    }
    ${libraryTabs}:has(+ div.flex.flex-wrap > button.rounded-full) {
      border-end-start-radius:0; border-end-end-radius:0;
    }
    ${libraryTabs} + div.flex.flex-wrap:has(> button.rounded-full) {
      border-start-start-radius:0; border-start-end-radius:0;
      background-color:var(--sc-refresh-rail); padding:9px 12px;
    }
    ${libraryTabs} > button, ${libraryTags} > button.rounded-full {
      min-block-size:34px; max-inline-size:100%; white-space:normal; overflow-wrap:anywhere;
      padding:5px 12px; border-radius:8px; border:0; box-shadow:none; font-size:.88rem;
    }
    ${libraryTags} > button.rounded-full {min-block-size:30px; padding:4px 10px; font-size:.81rem;}
    ${library} :is([role="tablist"],div.flex:has(> button.rounded-full)) > button:not([aria-pressed="true"],[aria-selected="true"],[data-state="active"],[class*="brand-electric"],[class*="primary"],.bg-card) {
      color:var(--sc-refresh-copy); background-color:transparent;
    }
    ${library} :is([role="tablist"],div.flex:has(> button.rounded-full)) > button:is([aria-pressed="true"],[aria-selected="true"],[data-state="active"],[class*="bg-brand-electric"],[class*="border-brand-electric"]) {
      color:var(--sc-refresh-accent); background-color:var(--sc-refresh-selection);
      font-weight:650;
    }
    ${folder}:has(> :is(div,ul).border,> :is(div,ul).divide-y) {
      padding:0;
      & > :is(header,.flex):first-child {
        color:var(--sc-refresh-ink); background-color:var(--sc-refresh-raised);
        padding:10px 16px; border-radius:var(--sc-refresh-radius) var(--sc-refresh-radius) 0 0;
        margin-block:0;
      }
      & > :is(ul,div):is(.border,.divide-y):not(.border-dashed) {
        border:0; border-radius:0 0 var(--sc-refresh-radius) var(--sc-refresh-radius);
        box-shadow:none; margin:0;
      }
    }
    ${library} :is(.divide-y,.rounded-lg.border,.rounded-md.border) > :is(li,div).flex:has(> .min-w-0,> div > .min-w-0):not(.border-dashed,[aria-selected="true"],[style]) {
      min-inline-size:0; padding:12px 16px; gap:12px; border-color:var(--sc-refresh-soft-line);
      & .truncate {white-space:normal; overflow-wrap:anywhere;}
      & .text-xs {color:var(--sc-refresh-muted);line-height:1.55;}
      & button {min-block-size:32px; min-inline-size:32px;}
    }
    ${library} button:not(:disabled,[aria-pressed="true"],[aria-selected="true"],.bg-primary,[class*="danger"]):hover {
      background-color:var(--sc-refresh-hover);
    }
    @media (max-width:700px) {
      ${library} :is(div,header).flex:has(> h2) > div.flex > button {flex:1 1 auto;}
      ${libraryTags} > button.rounded-full {min-block-size:36px;}
    }
    /* Calendar geometry and event colors are owned by the site. */
    ${calendarControls} { align-items: center; gap: 9px; }
    ${calendarControls} :is(button,select) { min-block-size: 37px; }
    ${calendarLegend} {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 120px), 1fr)) !important;
      gap: 4px 9px;
      padding: 7px 0 3px;
      border-block-start: 1px solid var(--sc-refresh-soft-line);
    }
    ${calendarLegend} > button {
      min-block-size: 29px;
      gap: 7px;
      padding: 4px 6px;
      border-radius: 5px;
      font-size: .75rem;
      line-height: 1.25;
    }
    ${calendarLegend} > button > span[style*="background"] {
      inline-size: 9px;
      block-size: 9px;
      flex: 0 0 9px;
      border-radius: 2px;
    }
    ${calendarLegend} > button > span.truncate {
      min-inline-size: 0;
      white-space: normal;
      overflow: visible;
      overflow-wrap: anywhere;
      text-overflow: clip;
    }
    @media (max-width: 700px) {
      ${calendarLegend} > button { min-block-size: 35px; }
    }
    ${nativeCalendar} {
      border: 1px solid var(--sc-refresh-soft-line);
      border-radius: 10px;
    }
    ${nativeCalendar} > .grid.grid-cols-7:first-child > div {
      min-block-size: 35px;
      padding-block: 8px;
      color: var(--sc-refresh-muted);
    }
    ${nativeCalendar} > .grid.grid-cols-7 > div + div { border-inline-start: 1px solid var(--sc-refresh-soft-line); }
    ${calendar} {
      --fc-border-color: var(--sc-refresh-soft-line);
      --fc-page-bg-color: var(--sc-refresh-canvas);
      --fc-neutral-bg-color: var(--sc-refresh-surface);
      --fc-today-bg-color: var(--sc-refresh-selection);
    }
    ${calendar} :is([role="columnheader"], .fc-col-header-cell, .rbc-header) {
      background-color: var(--sc-refresh-surface);
      color: var(--sc-refresh-muted);
      border-color: var(--sc-refresh-soft-line);
    }
    ${calendar} :is([role="gridcell"], .fc-daygrid-day, .rbc-day-bg) {
      border-color: var(--sc-refresh-soft-line);
    }

    /* Separate scheduling controls, the key and calendar without changing event geometry. */
    ${calendarControls} {
      flex-wrap:wrap; padding:10px 12px;
      background-color:var(--sc-refresh-surface); border-radius:12px;
    }
    ${calendarControls} > button${neutral}:not([style]) {
      background-color:var(--sc-refresh-field); border-color:transparent;
      color:var(--sc-refresh-copy);
    }
    ${calendarLegend} {
      padding:10px 12px;
      background-color:var(--sc-refresh-rail); border:0; border-radius:12px;
    }
    ${calendarLegend} > button:not([style]) {
      color:var(--sc-refresh-copy); border-color:transparent; background-color:transparent;
    }
    ${calendarLegend} > button[aria-pressed="false"] {text-decoration:line-through;}
    ${calendarLegend} > button:not([style]):hover {background-color:var(--sc-refresh-hover);}
    ${nativeCalendar} {border:0; border-radius:var(--sc-refresh-radius);box-shadow:var(--sc-refresh-shadow);}
    ${nativeCalendar} > .grid.grid-cols-7:first-child {
      background-color:var(--sc-refresh-raised);
      border-radius:var(--sc-refresh-radius) var(--sc-refresh-radius) 0 0;
    }
    ${nativeCalendar} > .grid.grid-cols-7:first-child > div {
      color:var(--sc-refresh-copy);font-weight:610;font-size:.84rem;
    }
    ${nativeCalendar} > .grid.grid-cols-7 > :is([role="columnheader"],[role="gridcell"]):not([aria-current],[aria-selected="true"],[style],[class*="border-brand"]) {
      border-color:var(--sc-refresh-soft-line);
    }

    ${workspace} :is(a, button, input, select, textarea, summary, [role="tab"]):focus-visible {
      outline: 2px solid var(--sc-refresh-accent) !important;
      outline-offset: 2px;
    }
    @media (hover: hover) {
      ${workspace} ${sidebar} ${navItem}:not(${current}):hover {
        color: var(--sc-refresh-ink);
        background-color: var(--sc-refresh-hover);
      }
      ${content} :is(button, a).bg-primary:not([disabled], [aria-disabled="true"]):hover {
        background-color: color-mix(in srgb, var(--sc-refresh-accent), var(--sc-refresh-on-accent) 12%) !important;
      }
      ${content} table:not([role]):has(> thead) > tbody > tr:not([aria-selected="true"],[class*="warning"],[class*="danger"],[style*="background"]):hover {
        background-color: var(--sc-refresh-hover);
      }
      ${content} :is(th, td) > a:hover { text-decoration: underline; }
    }
    @media (max-width: 700px) {
      ${content} table:not([role]):has(> thead) > tbody > tr > td,
      ${content} table:not([role]) > thead > tr > th { padding-block: 9px; }
    }
  }
  `;
}
