#!/usr/bin/env node
// Draws the profile's static artwork in the donicodes.co.uk style:
// banner, link buttons, section icons, divider and tech stack.
// Run it after changing any text or colours here:  node scripts/build-assets.mjs

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { C, svgDoc, panel, icon, esc, measure, r1, riseCSS, delay, ICONS } from './lib/svg.mjs';

const asset = (p) => new URL(`../assets/${p}`, import.meta.url);
const write = (p, svg) => {
  writeFileSync(asset(p), svg);
  console.log(`assets/${p}  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
};
mkdirSync(asset('icons'), { recursive: true });

// --------------------------------------------------------------- banner --

function banner() {
  const W = 1000;
  const H = 276;
  const tx = 160; // text column

  // Headline: "Hello there, I'm" + name on a red highlight.
  const hSize = 50;
  const hTrack = -1.6;
  const lead = "Hello there, I'm";
  const name = 'Antoni';
  const leadW = measure(`${lead} `, { size: hSize, weight: 800, tracking: hTrack });
  const nameW = measure(name, { size: hSize, weight: 800, tracking: hTrack });
  const hy = 132;
  const hlX = tx + leadW - 4;
  const hlW = nameW + 26;

  // Pills, sized to their text.
  const pills = [
    { text: 'Founder of TCG Drop', solid: true },
    { text: 'C# & .NET by day' },
    { text: 'Next.js after hours' },
    { text: 'First Class CS, Essex' },
  ];
  let px = tx;
  const pillSvg = pills
    .map((p, i) => {
      const w = Math.ceil(measure(p.text, { size: 14.5, weight: 600 }) + 28);
      const out = `<g class="rise" ${delay(0.42 + i * 0.07)}>
      <rect x="${px}" y="200" width="${w}" height="34" rx="9" fill="${C.red}" fill-opacity="${p.solid ? 1 : 0.07}" stroke="${p.solid ? C.red : C.redSoft}" stroke-opacity="${p.solid ? 1 : 0.85}"/>
      <text x="${px + w / 2}" y="222" text-anchor="middle" class="sans" font-size="14.5" font-weight="600" fill="${p.solid ? '#FFFFFF' : C.redSoft}">${esc(p.text)}</text>
    </g>`;
      px += w + 10;
      return out;
    })
    .join('\n');

  // Tilted site sticker, top right.
  const sticker = 'donicodes.co.uk';
  const sW = measure(sticker, { size: 15, mono: true, tracking: 0.2 }) + 30;
  const sX = W - 44 - sW;

  const body = `${panel(W, H, { id: 'bn' })}
<g class="rise" ${delay(0.05)}>
  <rect x="47" y="66" width="86" height="86" rx="22" fill="${C.red}"/>
  <rect x="40" y="59" width="86" height="86" rx="22" fill="${C.page}"/>
  <rect x="40.75" y="59.75" width="84.5" height="84.5" rx="21.25" fill="none" stroke="#FFFFFF" stroke-opacity=".14" stroke-width="1.5"/>
  <text y="114" text-anchor="middle" class="mono" font-size="34" font-weight="800"><tspan x="70.5" fill="${C.text}">D</tspan><tspan x="95.5" fill="${C.red}">C</tspan></text>
</g>
<g class="rise" ${delay(0.12)}>
  <text x="${tx}" y="74" class="mono" font-size="15" letter-spacing="3" font-weight="500"><tspan fill="${C.redDeep}">&lt; </tspan><tspan fill="${C.text}" font-weight="800">DONI</tspan><tspan fill="${C.red}" dx="6">CODES</tspan><tspan fill="${C.redDeep}"> /&gt;</tspan></text>
</g>
<g class="rise" ${delay(0.2)}>
  <g transform="rotate(-1.6 ${r1(hlX + hlW / 2)} ${hy - 16})">
    <rect x="${r1(hlX + 5)}" y="${hy - 44}" width="${r1(hlW)}" height="58" rx="8" fill="${C.redDark}"/>
    <rect x="${r1(hlX)}" y="${hy - 48}" width="${r1(hlW)}" height="58" rx="8" fill="${C.red}"/>
  </g>
  <text x="${tx}" y="${hy}" class="sans" font-size="${hSize}" font-weight="800" letter-spacing="${hTrack}" fill="${C.text}">${esc(lead)} <tspan dx="9" fill="#FFFFFF">${esc(name)}</tspan></text>
  <rect class="caret" x="${r1(hlX + hlW + 12)}" y="${hy - 38}" width="4" height="40" rx="2" fill="${C.redSoft}"/>
</g>
<g class="rise" ${delay(0.3)}>
  <text x="${tx}" y="176" class="sans" font-size="20" fill="${C.soft}">Full-stack developer in Colchester, UK, and founder of <tspan fill="${C.text}" font-weight="600">DoniCodes Ltd</tspan>.</text>
</g>
${pillSvg}
<g class="rise" ${delay(0.55)}>
  <g transform="rotate(5 ${r1(sX + sW / 2)} 52)">
    <rect x="${r1(sX + 4)}" y="34" width="${r1(sW)}" height="38" rx="9" fill="${C.redDark}"/>
    <rect x="${r1(sX)}" y="30" width="${r1(sW)}" height="38" rx="9" fill="${C.red}"/>
    <text x="${r1(sX + sW / 2)}" y="54.5" text-anchor="middle" class="mono" font-size="15" font-weight="700" letter-spacing=".2" fill="#FFFFFF">${sticker}</text>
  </g>
</g>`;

  return svgDoc({
    width: W,
    height: H,
    title: "Hello there, I'm Antoni",
    desc: 'Antoni Christodoulou, full-stack developer in Colchester, UK, and founder of DoniCodes Ltd. Founder of TCG Drop, C# and .NET by day, Next.js after hours, First Class Computer Science from the University of Essex. donicodes.co.uk',
    css: `${riseCSS}
.caret{animation:blink 1.1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}`,
    fonts: { sans: true, mono: true },
    body,
  });
}

// -------------------------------------------------------------- buttons --

const LINKEDIN =
  '<rect width="18" height="18" rx="3.5" fill="#FFFFFF"/><g fill="__BG__"><rect x="3.6" y="7.2" width="2.6" height="7.4"/><circle cx="4.9" cy="4.6" r="1.55"/><path d="M8.2 7.2h2.5v1.1c.4-.7 1.3-1.3 2.6-1.3 2 0 2.8 1.2 2.8 3.4v4.2h-2.6v-3.8c0-1-.3-1.7-1.3-1.7-.9 0-1.4.6-1.4 1.7v3.8H8.2z"/></g>';
// TCG Drop's mark, scaled from its 1335 x 783 artboard to about 24 x 14.
const TCG_DROP = readFileSync(new URL('./logos/tcg-drop.svg', import.meta.url), 'utf8')
  .match(/<path[^>]*\/>/)[0]
  .replace('<path', '<path transform="scale(0.018)"');

function button({ label, face, edge, stroke, strokeOpacity = 1, text = '#FFFFFF', glyph, glyphW = 18 }) {
  const h = 44;
  const textW = measure(label, { size: 16, weight: 600 });
  const w = Math.ceil(18 + glyphW + 10 + textW + 20);
  return svgDoc({
    width: w,
    height: h + 4,
    title: label,
    fonts: { sans: true },
    body: `<rect y="4" width="${w}" height="${h}" rx="10" fill="${edge}"/>
<rect width="${w}" height="${h}" rx="10" fill="${face}"/>
<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="9.25" fill="none" stroke="${stroke}" stroke-opacity="${strokeOpacity}" stroke-width="1.5"/>
<g transform="translate(18 13)">${glyph}</g>
<text x="${18 + glyphW + 10}" y="28" class="sans" font-size="16" font-weight="600" fill="${text}">${esc(label)}</text>`,
  });
}

// ---------------------------------------------------------------- icons --

function sectionIcon(name) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
  <!-- Lucide "${name}", ISC licence, https://lucide.dev -->
  <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.redHot}"/><stop offset="1" stop-color="${C.redMid}"/></linearGradient></defs>
  <rect y="2" width="32" height="30" rx="9" fill="${C.redDark}"/>
  <rect width="32" height="30" rx="9" fill="url(#f)"/>
  <rect x=".5" y=".5" width="31" height="29" rx="8.5" fill="none" stroke="#FFFFFF" stroke-opacity=".22"/>
  ${icon(name, { x: 7, y: 6, size: 18, color: '#FFFFFF', width: 2.2 })}
</svg>
`;
}

// -------------------------------------------------------------- divider --

function divider() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="10" viewBox="0 0 1000 10" aria-hidden="true">
  <defs>
    <linearGradient id="l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.red}" stop-opacity="0"/><stop offset=".5" stop-color="${C.red}" stop-opacity=".7"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></linearGradient>
    <radialGradient id="s"><stop offset="0" stop-color="${C.redSoft}"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect y="4.25" width="1000" height="1.5" fill="url(#l)"/>
  <ellipse cy="5" rx="60" ry="3.5" fill="url(#s)"><animate attributeName="cx" values="-70;1070" dur="6s" repeatCount="indefinite"/></ellipse>
</svg>
`;
}

// ---------------------------------------------------------------- stack --

const logo = (file) =>
  readFileSync(new URL(`./logos/${file}.svg`, import.meta.url), 'utf8')
    .replace(/^<svg[^>]*>\s*/, '')
    .replace(/\s*<\/svg>\s*$/, '')
    // The original tiles are a navy grey; match the portfolio's zinc.
    .replace(/#242938/gi, C.page);

// Same shape as the "My Tech Stack & Skills" section on donicodes.co.uk:
// a 2 x 2 grid of category cards, each holding icon-and-name chips.
// [logo file in scripts/logos, label] or [lucide icon name, label, 'icon'].
const STACK = [
  {
    title: 'Back end',
    icon: 'layers',
    items: [
      ['csharp', 'C#'], ['dotnet', '.NET'], ['nodejs', 'Node.js'],
      ['blocks', 'ASP.NET Core', 'icon'], ['database', 'EF Core', 'icon'],
      ['credit-card', 'Stripe', 'icon'],
    ],
  },
  {
    title: 'Front end',
    icon: 'code',
    items: [
      ['typescript', 'TypeScript'], ['javascript', 'JavaScript'], ['react', 'React'],
      ['nextjs', 'Next.js'], ['tailwind', 'Tailwind CSS'], ['html', 'HTML'],
    ],
  },
  {
    title: 'Data',
    icon: 'database',
    items: [
      ['postgresql', 'PostgreSQL'], ['supabase', 'Supabase'], ['mongodb', 'MongoDB'],
      ['database', 'SQL Server', 'icon'], ['flask-conical', 'pgTAP', 'icon'], ['shield-check', 'Postgres RLS', 'icon'],
    ],
  },
  {
    title: 'Cloud & tooling',
    icon: 'git-merge',
    items: [
      ['vercel', 'Vercel'], ['actions', 'GitHub Actions'], ['git', 'Git'],
      ['vitest', 'Vitest'], ['visual-studio', 'Visual Studio'], ['vs-code', 'VS Code'],
      ['git-pull-request', 'Azure DevOps', 'icon'],
    ],
  },
];

function stack() {
  const W = 1000;
  const PAD = 28;
  const gap = 16;
  const cardW = (W - PAD * 2 - gap) / 2;
  const inner = 16;
  const cols = 3;
  const chipGap = 8;
  const chipW = (cardW - inner * 2 - chipGap * (cols - 1)) / cols;
  const chipH = 42;
  const headH = 58;
  const rows = (cat) => Math.ceil(cat.items.length / cols);
  const cardH = (pair) => headH + Math.max(...pair.map(rows)) * (chipH + chipGap) - chipGap + inner;
  const rowHeights = [cardH(STACK.slice(0, 2)), cardH(STACK.slice(2, 4))];
  const H = PAD * 2 + rowHeights[0] + gap + rowHeights[1];

  const cards = STACK.map((cat, i) => {
    const x = PAD + (i % 2) * (cardW + gap);
    const y = PAD + (i < 2 ? 0 : rowHeights[0] + gap);
    const h = rowHeights[i < 2 ? 0 : 1];
    const chips = cat.items.map(([key, label, kind], j) => {
      const cx = r1(x + inner + (j % cols) * (chipW + chipGap));
      const cy = y + headH + Math.floor(j / cols) * (chipH + chipGap);
      const glyph =
        kind === 'icon'
          ? icon(key, { x: cx + 10, y: cy + 11, size: 20, color: C.redSoft, width: 2 })
          : `<svg x="${cx + 10}" y="${cy + 10}" width="22" height="22" viewBox="0 0 256 256">${logo(key)}</svg>`;
      const avail = chipW - 38 - 8;
      const size = Math.min(13.5, r1((13.5 * avail) / measure(label, { size: 13.5, weight: 500 })));
      return `<g><title>${esc(label)}</title>
    <rect x="${cx}" y="${cy}" width="${r1(chipW)}" height="${chipH}" rx="8" fill="${C.raised}" fill-opacity=".55"/>
    ${glyph}
    <text x="${r1(cx + 38)}" y="${cy + 26}" class="sans" font-size="${size}" font-weight="500" fill="${C.text}">${esc(label)}</text></g>`;
    });
    return `<g class="rise" ${delay(0.08 + i * 0.08)}>
  <rect x="${x}" y="${y}" width="${r1(cardW)}" height="${h}" rx="14" fill="${C.page}"/>
  <rect x="${x + 0.5}" y="${y + 0.5}" width="${r1(cardW - 1)}" height="${h - 1}" rx="13.5" fill="none" stroke="#FFFFFF" stroke-opacity=".07"/>
  ${icon(cat.icon, { x: x + inner, y: y + 18, size: 22, color: C.red, width: 2.2 })}
  <text x="${x + inner + 32}" y="${y + 36}" class="sans" font-size="19" font-weight="700" letter-spacing="-.3" fill="${C.red}">${esc(cat.title)}</text>
  ${chips.join('\n  ')}
</g>`;
  });

  const desc = STACK.map((c) => `${c.title}: ${c.items.map((it) => it[1]).join(', ')}.`).join(' ');
  return svgDoc({
    width: W,
    height: H,
    title: 'Tech stack',
    desc,
    css: riseCSS,
    fonts: { sans: true },
    body: [panel(W, H, { id: 'sk' }), ...cards].join('\n'),
  });
}

// ---------------------------------------------------------------- write --

write('banner.svg', banner());
write(
  'btn-portfolio.svg',
  button({ label: 'Portfolio', face: C.red, edge: C.redDark, stroke: C.red, glyph: icon('globe', { x: 0, y: 0, size: 18, color: '#FFFFFF', width: 2.2 }) }),
);
write(
  'btn-linkedin.svg',
  button({ label: 'LinkedIn', face: C.redDeep, edge: C.redInk, stroke: C.redDeep, glyph: LINKEDIN.replace('__BG__', C.redDeep) }),
);
write(
  'btn-tcg-drop.svg',
  button({ label: 'TCG Drop', face: C.raised, edge: C.page, stroke: '#FFFFFF', strokeOpacity: 0.12, text: C.text, glyph: `<g transform="translate(0 2)">${TCG_DROP}</g>`, glyphW: 24 }),
);
for (const name of ['user-round', 'chart-column', 'sparkles', 'layers', 'blocks', 'telescope', 'send', 'store', 'credit-card', 'zap', 'shield-check', 'scan-qr-code', 'activity']) {
  if (!ICONS[name]) throw new Error(name);
  write(`icons/${name}.svg`, sectionIcon(name));
}
write('divider.svg', divider());
write('stack.svg', stack());
