// The native token mapping and CSS come from the user's Theme Menu 2.0.1.
export function personalRules(settings){
  const html = document.documentElement;
  const active = 'html[data-sc-personal-theme]';
  // When Refresh is installed let it draw the panels. Its color variables
  // work in either install order and preserve the native status colors.
  const scope = active + ':not(:has(#sc-workspace-refresh-style))';
  const on = scope + '[data-sc-personal-theme="outlined"]';
  const off = scope + '[data-sc-personal-theme="flat"]';
  const utility = (...names) => names
    .flatMap(name => [name, 'dark:' + name, name + '!'])
    .map(name => '.' + CSS.escape(name)).join(', ');

  const rgb = color => color.slice(1).match(/.{2}/g).map(part => parseInt(part, 16));
  function blend(base, tint, amount) {
    const rgbTint = rgb(tint);
    return '#' + rgb(base).map((v, i) => Math.round(v + (rgbTint[i] - v) * amount)
      .toString(16).padStart(2, '0')).join('');
  }
  function lightness(color) {
    const channels = rgb(color).map(value => {
      const v = value / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  function contrast(a, b) {
    const values = [lightness(a), lightness(b)].sort((x, y) => y - x);
    return (values[0] + 0.05) / (values[1] + 0.05);
  }
  function hslChannels(color) {
    const [r, g, b] = rgb(color).map(v => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const span = max - min, l = (max + min) / 2;
    const s = span ? span / (1 - Math.abs(2 * l - 1)) : 0;
    let h = 0;
    if (span) {
      if (max === r) h = ((g - b) / span + 6) % 6;
      else if (max === g) h = (b - r) / span + 2;
      else h = (r - g) / span + 4;
    }
    return [(h * 60).toFixed(1), (s * 100).toFixed(1) + '%', (l * 100).toFixed(1) + '%'];
  }

  // SquareCoil uses semantic color tokens. Preserve the format of tokens that use channel values.
  const tokenRoles = {
    background: 'app', foreground: 'text',
    card: 'surface', 'card-foreground': 'text',
    popover: 'surface', 'popover-foreground': 'text',
    sidebar: 'surface', 'sidebar-background': 'surface', 'sidebar-foreground': 'text',
    primary: 'accent', 'primary-foreground': 'onAccent',
    secondary: 'surface', 'secondary-foreground': 'text',
    muted: 'muted', 'muted-foreground': 'subdued',
    accent: 'accent', 'accent-foreground': 'onAccent',
    'sidebar-primary': 'accent', 'sidebar-primary-foreground': 'onAccent',
    'sidebar-accent': 'selected', 'sidebar-accent-foreground': 'text',
    input: 'border', border: 'border', 'sidebar-border': 'border',
    ring: 'accent', 'sidebar-ring': 'accent',
  };
  const originalRoot = getComputedStyle(html);
  const originalBody = getComputedStyle(document.body);
  const siteTokens = Object.entries(tokenRoles).flatMap(([key, role]) => ['', 'color-'].map(prefix => {
    const name = '--' + prefix + key;
    const existing = (originalBody.getPropertyValue(name) || originalRoot.getPropertyValue(name)).trim();
    return { name, role, existing };
  })).filter(token => token.existing);
  function formatToken(color, existing) {
    const delimiter = existing.includes(',') ? ', ' : ' ';
    const channels = existing.split(/[\s,]+/);
    if (channels.length === 3 && /^[\d.]+(?:deg)?$/.test(channels[0]) &&
        channels.slice(1).every(channel => /^[\d.]+%$/.test(channel))) {
      return hslChannels(color).join(delimiter);
    }
    if (channels.length === 3 && channels.every(channel => /^[\d.]+$/.test(channel))) {
      return rgb(color).join(delimiter);
    }
    return color;
  }

  const app = utility('bg-background');
  const surfaces = utility('bg-card', 'bg-popover', 'bg-sidebar', 'bg-sidebar-background', 'bg-secondary');
  const raised = utility('bg-card', 'bg-popover');
  const neutralText = utility('text-foreground', 'text-card-foreground', 'text-popover-foreground',
    'text-sidebar-foreground', 'text-secondary-foreground');
  const borders = utility('border', 'border-t', 'border-r', 'border-b', 'border-l', 'border-x', 'border-y',
    'border-border', 'border-input', 'border-sidebar-border');
  const outlines = utility('outline', 'outline-1', 'outline-2', 'outline-border');
  const form = 'input:not([type="checkbox"], [type="radio"], [type="color"], [type="range"]), select, textarea';
  const menus = 'dialog, [role="dialog"], [role="menu"], [role="listbox"]';
  const activeNav = 'nav a[aria-current="page"], [role="tab"][aria-selected="true"], nav [data-active="true"]';
  const link = utility('text-primary', 'text-accent', 'text-sidebar-primary');
  const baseRules = `
    ${scope}, ${scope} body, ${scope} :is(${app}) {
      background-color: var(--sc-theme-app) !important;
      color: var(--sc-theme-text) !important;
    }
    ${scope} :is(header, aside, [role="banner"], [role="complementary"], ${menus}, ${surfaces}) {
      background-color: var(--sc-theme-surface) !important;
      color: var(--sc-theme-text) !important;
    }
    ${scope} :is(main, h1, h2, h3, h4, label, ${neutralText}) { color: var(--sc-theme-text) !important; }
    ${scope} :is(${utility('text-muted-foreground')}) { color: var(--sc-theme-subdued) !important; }
    ${scope} :is(${form}) {
      background-color: var(--sc-theme-app) !important;
      color: var(--sc-theme-text) !important;
    }
    ${scope} :is(${link}) { color: var(--sc-theme-accent) !important; }
    ${scope} :is(${utility('bg-primary', 'bg-sidebar-primary', 'bg-accent')}) {
      background-color: var(--sc-theme-accent) !important;
      color: var(--sc-theme-onAccent) !important;
    }
    ${scope} :is(${utility('text-primary-foreground', 'text-accent-foreground', 'text-sidebar-primary-foreground')}) {
      color: var(--sc-theme-onAccent) !important;
    }
    ${scope} :is(${activeNav}) {
      background-color: var(--sc-theme-selected) !important;
      color: var(--sc-theme-text) !important;
      box-shadow: inset 3px 0 var(--sc-theme-accent);
    }
    ${scope} :is(input[type="checkbox"], input[type="radio"], input[type="range"]) {
      accent-color: var(--sc-theme-accent);
    }
    ${on} :is(header, aside, table, th, td, ${menus}, ${form}, ${borders}) {
      border-color: var(--sc-theme-border) !important;
    }
    ${on} :is(${raised}, ${menus}):not(th, td, :focus-visible) {
      outline: 1px solid var(--sc-theme-border);
      outline-offset: -1px;
    }
    ${off} :is(header, aside, table, th, td, ${menus}, ${form}, ${borders}, ${outlines}):not([aria-invalid="true"],[data-invalid="true"],:focus-visible,[class*="destructive"],[class*="danger"]) {
      border-color: transparent !important;
    }
    ${off} :is(${raised}, ${menus}, ${form}, ${outlines}):not(:focus-visible,[aria-invalid="true"],[data-invalid="true"],[class*="destructive"],[class*="danger"]) {
      outline-color: transparent !important;
    }
    ${scope} :is(a, button, input, select, textarea, [tabindex]):focus-visible {
      outline: 2px solid var(--sc-theme-accent) !important;
      outline-offset: 2px;
    }
  `;

  const {app:background,surface,text,accent,outlines:showOutlines}=settings;
    const palette = {
      app: background, surface, text, accent,
      onAccent: contrast(accent, '#FFFFFF') >= contrast(accent, '#101218') ? '#FFFFFF' : '#101218',
      muted: blend(surface, text, 0.08),
      subdued: blend(text, surface, 0.26),
      border: blend(surface, text, 0.22),
      selected: blend(surface, accent, 0.22),
    };
    const variables = Object.entries(palette).map(([key, value]) => `--sc-theme-${key}: ${value};`);
    const siteVariables = siteTokens.map(({ name, role, existing }) =>
      `${name}: ${formatToken(palette[role], existing)} !important;`);
    const refresh = {
      canvas:background, surface, ink:text, accent, 'on-accent':palette.onAccent,
      copy:blend(text,surface,.10), muted:palette.subdued,
      raised:blend(surface,text,.065), overlay:blend(surface,text,.09),
      rail:blend(background,surface,.5), field:blend(background,surface,.25),
      line:palette.border, 'soft-line':blend(surface,text,.12),
      hover:blend(surface,accent,.15), selection:palette.selected,
      shadow:(showOutlines?'inset 0 0 0 1px '+palette.border+', ':'')+'0 3px 12px #00000012',
    };
    const workspaceVars=Object.entries(refresh).map(([key,value])=>'--sc-refresh-'+key+':'+value+' !important;').join(' ');
    return `
      @media screen and (forced-colors: none) {
        ${active} { ${variables.join(' ')} ${workspaceVars} color-scheme: ${lightness(background) > 0.32 ? 'light' : 'dark'} !important; }
        ${active}, ${active} body, ${active} body.dark, ${active} body.light { ${siteVariables.join(' ')} }
        ${baseRules}
      }`;

}
