// Shared look for every SVG in this profile: the donicodes.co.uk palette
// (zinc surfaces, red / burgundy accents), embedded Geist fonts, text
// measurement and a small Lucide icon set.

import { readFileSync } from 'node:fs';

const here = (p) => new URL(p, import.meta.url);

// Palette, taken from the portfolio's DaisyUI theme ("custom-dark-red").
export const C = {
  page: '#18181B', //    base-100 (zinc-900)
  card: '#27272A', //    base-200 (zinc-800)
  raised: '#3F3F46', //  base-300 (zinc-700)
  text: '#F4F4F5', //    base-content (zinc-100)
  soft: '#D4D4D8', //    zinc-300
  muted: '#A1A1AA', //   zinc-400
  dim: '#71717A', //     zinc-500
  faint: '#52525B', //   zinc-600 (neutral)
  red: '#DC2626', //     primary (red-600)
  redHot: '#EF4444', //  red-500
  redSoft: '#F87171', // accent (red-400)
  redMid: '#B91C1C', //  red-700
  redDeep: '#991B1B', // secondary (red-800)
  redDark: '#7F1D1D', // red-900
  redInk: '#450A0A', //  red-950
};

export const SANS = "Geist, 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
export const MONO = "'Geist Mono', ui-monospace, 'Cascadia Code', SFMono-Regular, Menlo, Consolas, monospace";

// ---------------------------------------------------------------- fonts --

const fontData = {
  sans: () => readFileSync(here('../fonts/Geist-latin.woff2')).toString('base64'),
  mono: () => readFileSync(here('../fonts/GeistMono-latin.woff2')).toString('base64'),
};

/** @font-face rules with the fonts inlined, so GitHub renders them exactly. */
export function fontCSS({ sans = true, mono = false } = {}) {
  const face = (family, data) =>
    `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data}) format('woff2');font-weight:100 900;font-display:block}`;
  return [sans && face('Geist', fontData.sans()), mono && face('Geist Mono', fontData.mono())]
    .filter(Boolean)
    .join('\n');
}

// ----------------------------------------------------------- measuring --

const metrics = JSON.parse(readFileSync(here('../fonts/metrics.json'), 'utf8'));
const charIndex = new Map([...metrics.chars].map((ch, i) => [ch, i]));
const nearestWeight = (w) =>
  Object.keys(metrics.sans)
    .map(Number)
    .reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));

/**
 * Width in px of `text` set in Geist (or Geist Mono with `mono: true`).
 * Ignores kerning, so it errs a touch wide: fine for padding boxes around text.
 */
export function measure(text, { size, weight = 400, mono = false, tracking = 0 }) {
  const chars = [...String(text)];
  let units = 0;
  for (const ch of chars) {
    if (mono) units += metrics.mono;
    else units += metrics.sans[nearestWeight(weight)][charIndex.get(ch) ?? charIndex.get('M')];
  }
  return (units / 1000) * size + tracking * chars.length;
}

// -------------------------------------------------------------- helpers --

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const r1 = (n) => Math.round(n * 10) / 10;

export const fmt = (n) => Number(n).toLocaleString('en-GB');

/** Wraps a body in a standalone SVG document with fonts, CSS and a11y text. */
export function svgDoc({ width, height, title, desc, css = '', body, fonts = { sans: true } }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc ?? title)}</desc>
<style>
${fontCSS(fonts)}
.sans{font-family:${SANS}}
.mono{font-family:${MONO}}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${body}
</svg>
`;
}

/** Shared entrance animation (the portfolio fades sections up as they load). */
export const riseCSS = `.rise{animation:rise .8s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}`;

export const delay = (s) => `style="animation-delay:${s}s"`;

/**
 * The card every panel sits on: zinc-800 with a faint dot grid and a soft
 * red glow, like the hero card on donicodes.co.uk.
 */
export function panel(width, height, { id = 'p', radius = 18, glow = true } = {}) {
  return `<defs>
  <clipPath id="${id}-clip"><rect width="${width}" height="${height}" rx="${radius}"/></clipPath>
  <pattern id="${id}-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#FFFFFF" fill-opacity=".055"/></pattern>
  <radialGradient id="${id}-glow"><stop offset="0" stop-color="${C.red}" stop-opacity=".22"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}-edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.red}" stop-opacity="0"/><stop offset=".5" stop-color="${C.red}"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></linearGradient>
</defs>
<g clip-path="url(#${id}-clip)">
  <rect width="${width}" height="${height}" fill="${C.card}"/>
  <rect width="${width}" height="${height}" fill="url(#${id}-dots)"/>
  ${glow ? `<ellipse cx="${width * 0.92}" cy="${height * 0.05}" rx="${width * 0.32}" ry="${height * 0.75}" fill="url(#${id}-glow)"/>` : ''}
  <rect x="${width * 0.2}" width="${width * 0.6}" height="2" fill="url(#${id}-edge)" opacity=".9"/>
</g>
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${radius - 0.5}" fill="none" stroke="#FFFFFF" stroke-opacity=".07"/>`;
}

/** Red uppercase mono eyebrow, as used above headings on the portfolio. */
export function eyebrow(x, y, text, { size = 13, color = C.redSoft, anchor = 'start' } = {}) {
  return `<text x="${x}" y="${y}" class="mono" font-size="${size}" font-weight="600" letter-spacing="${r1(size * 0.18)}" fill="${color}" text-anchor="${anchor}">${esc(text.toUpperCase())}</text>`;
}

// ---------------------------------------------------------------- icons --
// Lucide icons (ISC licence, https://lucide.dev), drawn on a 24px grid.

export const ICONS = {
  activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  blocks: '<path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2"/><rect x="14" y="2" width="8" height="8" rx="1"/>',
  'credit-card': '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  'scan-qr-code': '<path d="M17 12v4a1 1 0 0 1-1 1h-4"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M17 8V7"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M7 17h.01"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="5" height="5" rx="1"/>',
  send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
  'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  sparkles: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  store: '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
  telescope: '<path d="m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44"/><path d="m13.56 11.747 4.332-.924"/><path d="m16 21-3.105-6.21"/><path d="M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z"/><path d="m6.158 8.633 1.114 4.456"/><path d="m8 21 3.105-6.21"/><circle cx="12" cy="13" r="2"/>',
  'user-round': '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  'calendar-check': '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  'chart-column': '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  'git-commit': '<circle cx="12" cy="12" r="3"/><line x1="3" x2="9" y1="12" y2="12"/><line x1="15" x2="21" y1="12" y2="12"/>',
  'git-pull-request': '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" x2="6" y1="9" y2="21"/>',
  'git-merge': '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  'arrow-up-right': '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
  'flask-conical': '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>',
};

/** A Lucide icon placed at (x, y) and scaled to `size` px. */
export function icon(name, { x, y, size = 24, color = C.text, width = 2, opacity = 1 }) {
  const paths = ICONS[name];
  if (!paths) throw new Error(`Unknown icon: ${name}`);
  const s = size / 24;
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}>${paths}</g>`;
}

