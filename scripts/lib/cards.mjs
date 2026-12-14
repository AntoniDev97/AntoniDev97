// The two nightly cards: "On GitHub" stats and the six-month calendar.

import { C, svgDoc, panel, eyebrow, icon, esc, fmt, r1, riseCSS, delay } from './svg.mjs';
import { prettyDate } from './stats.mjs';

const W = 1000;
const PAD = 36;
const plural = (n, one, many = `${one}s`) => (n === 1 ? one : many);
const pct = (x) => `${Math.round(x * 100)}%`;

const liveCSS = `.live{animation:live 2.4s ease-in-out infinite}
@keyframes live{0%,100%{opacity:1}50%{opacity:.25}}`;

/** "redrawn every night · 14 Dec 2026" with a pulsing red dot. */
function stamp(x, y, today) {
  const text = `redrawn every night · ${prettyDate(today)}`;
  return `<g class="mono" font-size="13" fill="${C.muted}">
    <circle class="live" cx="${x - text.length * 7.8 - 14}" cy="${y - 4.5}" r="4" fill="${C.redHot}"/>
    <text x="${x}" y="${y}" text-anchor="end">${esc(text)}</text>
  </g>`;
}

// ------------------------------------------------------------- stats card --

/** A raised tile with a darker bottom edge, like a key cap. */
function bigTile({ x, y, w, h, face, edge, iconName, iconColor, value, unit, lines, d }) {
  return `<g class="rise" ${delay(d)}>
    <rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="14" fill="${edge}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${face}"/>
    <rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="13.5" fill="none" stroke="#FFFFFF" stroke-opacity=".10"/>
    ${icon(iconName, { x: x + w - 42, y: y + 18, size: 24, color: iconColor, width: 2.2 })}
    <text x="${x + 20}" y="${y + 66}" class="sans" fill="${C.text}" font-weight="800" font-size="44" letter-spacing="-1.4">${esc(value)}${unit ? `<tspan font-size="24" font-weight="700" letter-spacing="-.4" dx="7">${esc(unit)}</tspan>` : ''}</text>
    <text class="mono" font-size="13" fill="${C.text}" fill-opacity=".82">${lines
      .map((l, i) => `<tspan x="${x + 20}" y="${y + 94 + i * 18}">${esc(l)}</tspan>`)
      .join('')}</text>
  </g>`;
}

/** One full-width strip of "last 12 months" numbers with icon chips. */
function strip({ x, y, w, h, items, d }) {
  const capW = 128;
  const cellW = (w - capW) / items.length;
  const cy = y + h / 2;
  const cells = items.map((it, i) => {
    const cx = x + capW + i * cellW;
    const avail = cellW - 66 - 12;
    const labelSize = Math.min(12.5, r1(avail / (it.label.length * 0.6)));
    return `<line x1="${r1(cx)}" y1="${y + 16}" x2="${r1(cx)}" y2="${y + h - 16}" stroke="#FFFFFF" stroke-opacity=".08"/>
    <rect x="${r1(cx + 18)}" y="${cy - 18}" width="36" height="36" rx="10" fill="${C.red}" fill-opacity=".14" stroke="${C.red}" stroke-opacity=".45"/>
    ${icon(it.iconName, { x: cx + 27, y: cy - 9, size: 18, color: C.redSoft, width: 2.2 })}
    <text x="${r1(cx + 66)}" y="${cy - 1}" class="sans" font-size="24" font-weight="700" letter-spacing="-.6" fill="${C.text}">${esc(it.value)}</text>
    <text x="${r1(cx + 66)}" y="${cy + 18}" class="mono" font-size="${labelSize}" fill="${C.muted}">${esc(it.label)}</text>`;
  });
  return `<g class="rise" ${delay(d)}>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${C.page}"/>
    <rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="11.5" fill="none" stroke="#FFFFFF" stroke-opacity=".07"/>
    ${eyebrow(x + 22, cy - 3, 'Last 12', { size: 12 })}
    ${eyebrow(x + 22, cy + 15, 'months', { size: 12 })}
    ${cells.join('\n')}
  </g>`;
}

/** A fun-fact tile: red eyebrow, value, small print. */
function factTile({ x, y, w, h, title, value, sub, d }) {
  return `<g class="rise" ${delay(d)}>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${C.page}" fill-opacity=".55"/>
    <rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="11.5" fill="none" stroke="${C.red}" stroke-opacity=".28" stroke-dasharray="3 4"/>
    ${eyebrow(x + 18, y + 27, title, { size: 11.5 })}
    <text x="${x + 18}" y="${y + 55}" class="sans" font-size="20" font-weight="700" letter-spacing="-.3" fill="${C.text}">${esc(value)}</text>
    <text x="${x + 18}" y="${y + 75}" class="mono" font-size="12" fill="${C.muted}">${esc(sub)}</text>
  </g>`;
}

/** Second row: what the work was. Complete counts need the owner's token. */
function workFacts(s) {
  const b = s.breakdown;
  if (b && s.seesPrivate) {
    return [
      { iconName: 'git-commit', value: fmt(b.commits), label: plural(b.commits, 'commit') },
      { iconName: 'git-pull-request', value: fmt(b.prs), label: plural(b.prs, 'pull request') },
      { iconName: 'eye', value: fmt(b.reviews), label: `code ${plural(b.reviews, 'review')}` },
      { iconName: 'folder', value: fmt(b.reposCommittedTo), label: `${plural(b.reposCommittedTo, 'repo')} worked in` },
    ];
  }
  const facts = [];
  if (b && b.total) facts.push({ iconName: 'lock', value: pct(b.restricted / b.total), label: 'in private repos' });
  facts.push(
    { iconName: 'calendar-check', value: fmt(s.activeDaysLastYear), label: 'active days' },
    { iconName: 'zap', value: s.perActiveDay.toFixed(1), label: 'per active day' },
    { iconName: 'activity', value: `${Number(s.today.slice(0, 4)) - s.joinedYear}+ yrs`, label: 'on GitHub' },
  );
  if (facts.length < 4 && s.repos?.public != null)
    facts.push({ iconName: 'folder', value: fmt(s.repos.public), label: 'public repos' });
  return facts.slice(0, 4);
}

function funFacts(s) {
  return [
    { title: 'Best month', value: s.bestMonth.label, sub: `${fmt(s.bestMonth.count)} contributions` },
    { title: 'Best year', value: s.bestYear.year, sub: `${fmt(s.bestYear.count)} contributions` },
    { title: `${s.yearSoFar.year} so far`, value: fmt(s.yearSoFar.count), sub: 'contributions and counting' },
    { title: 'Consistency', value: `${s.activeMonths} of 12 months`, sub: 'with contributions' },
  ];
}

export function renderStatsCard(s) {
  const cols = 4;
  const gap = 16;
  const tileW = (W - PAD * 2 - gap * (cols - 1)) / cols;
  const xs = [...Array(cols)].map((_, i) => PAD + i * (tileW + gap));

  const cur = s.currentStreak;
  const long = s.longestStreak;
  const sameYear = long.from?.slice(0, 4) === long.to?.slice(0, 4);
  const big = [
    {
      face: C.red, edge: C.redDark, iconName: 'calendar', iconColor: '#FFFFFF',
      value: fmt(s.lastYear), lines: ['contributions in', 'the last year'],
    },
    cur.length > 0
      ? {
          face: C.raised, edge: '#1F1F23', iconName: 'flame', iconColor: C.redSoft,
          value: fmt(cur.length), unit: plural(cur.length, 'day'),
          lines: ['current streak,', `since ${prettyDate(cur.from, { year: false })}`],
        }
      : {
          face: C.raised, edge: '#1F1F23', iconName: 'flame', iconColor: C.redSoft,
          value: '0', unit: 'days',
          lines: cur.lastActive
            ? ['current streak, last', `active ${prettyDate(cur.lastActive, { year: false })}`]
            : ['current streak,', 'starting soon'],
        },
    {
      face: C.redDeep, edge: C.redInk, iconName: 'trophy', iconColor: '#FFFFFF',
      value: fmt(long.length), unit: plural(long.length, 'day'),
      lines: [
        'longest streak,',
        long.from
          ? `${prettyDate(long.from, { year: !sameYear })} – ${prettyDate(long.to)}`
          : 'still to come',
      ],
    },
    {
      face: C.raised, edge: '#1F1F23', iconName: 'chart-column', iconColor: C.redSoft,
      value: fmt(s.allTime), lines: ['contributions', `since ${s.joinedYear}`],
    },
  ];

  const top = 116;
  const bigH = 132;
  const row2 = top + bigH + 6 + 18;
  const smallH = 76;
  const row3 = row2 + smallH + 14;
  const factH = 90;
  const H = row3 + factH + PAD;

  const body = [
    panel(W, H, { id: 'st' }),
    `<g class="rise">`,
    eyebrow(PAD, 50, 'GitHub activity · private repos included'),
    `<text x="${PAD}" y="86" class="sans" font-size="32" font-weight="800" letter-spacing="-1" fill="${C.text}">On GitHub</text>`,
    stamp(W - PAD, 84, s.today),
    `</g>`,
    ...big.map((t, i) => bigTile({ ...t, x: xs[i], y: top, w: tileW, h: bigH, d: 0.08 + i * 0.07 })),
    strip({ x: PAD, y: row2, w: W - PAD * 2, h: smallH, items: workFacts(s), d: 0.36 }),
    ...funFacts(s).map((t, i) => factTile({ ...t, x: xs[i], y: row3, w: tileW, h: factH, d: 0.6 + i * 0.06 })),
  ].join('\n');

  const b = s.breakdown;
  const desc = [
    `${fmt(s.lastYear)} contributions in the last year.`,
    `Current streak ${cur.length} ${plural(cur.length, 'day')}; longest ${long.length} ${plural(long.length, 'day')}.`,
    `${fmt(s.allTime)} contributions since ${s.joinedYear}.`,
    b && s.seesPrivate ? `${fmt(b.commits)} commits, ${fmt(b.prs)} pull requests and ${fmt(b.reviews)} reviews this year.` : '',
    `Best month: ${s.bestMonth.label}, with ${fmt(s.bestMonth.count)} contributions.`,
  ]
    .filter(Boolean)
    .join(' ');

  return svgDoc({
    width: W,
    height: H,
    title: 'On GitHub',
    desc,
    css: `${riseCSS}\n${liveCSS}`,
    fonts: { sans: true, mono: true },
    body,
  });
}

// ------------------------------------------------------------ month chart --
// Contributions per calendar month. Nothing finer than a month is shown, so the
// chart says how much, never which days or hours.

/** A column with a 4px rounded top, square on the baseline. */
function column(x, w, base, h) {
  const r = Math.min(4, h, w / 2);
  return `M${r1(x)} ${base}V${r1(base - h + r)}Q${r1(x)} ${r1(base - h)} ${r1(x + r)} ${r1(base - h)}H${r1(x + w - r)}Q${r1(x + w)} ${r1(base - h)} ${r1(x + w)} ${r1(base - h + r)}V${base}Z`;
}

export function renderMonths(s) {
  const months = s.months;
  const H = 404;
  const plotL = PAD + 4;
  const plotR = W - PAD - 96; // room for the average line's label
  const top = 132;
  const base = 304;
  const slot = (plotR - plotL) / months.length;
  const barW = 24;
  const avg = s.monthlyAverage;
  const max = Math.max(1, avg, ...months.map((m) => m.count));
  const y = (v) => base - (v / max) * (base - top);
  const best = months.reduce((a, m) => (m.count > a.count ? m : a), months[0]);
  const first = months[0];
  const last = months.at(-1);
  const span = `${first.label} ${first.year} – ${last.label} ${last.year}`;

  const bars = months.map((m, i) => {
    const cx = plotL + slot * (i + 0.5);
    const h = m.count > 0 ? Math.max(3, base - y(m.count)) : 0;
    const isBest = m === best && m.count > 0;
    const fill = isBest ? C.red : C.redDeep;
    const tip = `${m.label} ${m.year}: ${fmt(m.count)} ${plural(m.count, 'contribution')}${m.partial ? ' so far' : ''}`;
    const mark = h
      ? `<path class="grow" ${delay(r1(0.25 + i * 0.05))} d="${column(cx - barW / 2, barW, base, h)}" fill="${fill}"${m.partial ? ` fill-opacity=".45" stroke="${C.redSoft}" stroke-width="1.5" stroke-dasharray="4 3"` : ''}/>`
      : '';
    const showValue = isBest || m.partial;
    const value = showValue
      ? `<text class="rise sans" ${delay(r1(0.6 + i * 0.05))} x="${r1(cx)}" y="${r1(base - h - 10)}" text-anchor="middle" font-size="15" font-weight="700" fill="${isBest ? C.text : C.soft}">${fmt(m.count)}</text>`
      : '';
    const yearLabel =
      i === 0 || m.label === 'Jan'
        ? `<text x="${r1(cx)}" y="${base + 42}" text-anchor="middle" class="mono" font-size="11.5" fill="${C.dim}">${m.year}</text>`
        : '';
    return `<g><title>${esc(tip)}</title>${mark}${value}
    <text x="${r1(cx)}" y="${base + 24}" text-anchor="middle" class="mono" font-size="12.5" fill="${m.partial ? C.soft : C.muted}">${m.label}</text>${yearLabel}</g>`;
  });

  const ay = r1(y(avg));
  const keyY = H - 30;
  const body = [
    panel(W, H, { id: 'mo' }),
    `<g class="rise">`,
    eyebrow(PAD, 50, `Contributions · ${span}`),
    `<text x="${PAD}" y="88" class="sans" font-size="32" font-weight="800" letter-spacing="-1" fill="${C.text}">Month by month</text>`,
    stamp(W - PAD, 86, s.today),
    `</g>`,
    `<line x1="${plotL}" y1="${base + 0.5}" x2="${plotR}" y2="${base + 0.5}" stroke="#FFFFFF" stroke-opacity=".14"/>`,
    ...bars,
    // The 12-month average: dashed, in a text colour, named at its end.
    `<g class="rise" ${delay(0.9)}>
    <line x1="${plotL}" y1="${ay}" x2="${plotR + 8}" y2="${ay}" stroke="${C.muted}" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="${plotR + 16}" y="${r1(ay - 3)}" class="mono" font-size="11.5" fill="${C.muted}">AVERAGE</text>
    <text x="${plotR + 16}" y="${r1(ay + 15)}" class="sans" font-size="15" font-weight="700" fill="${C.text}">${fmt(Math.round(avg))}<tspan font-size="12" font-weight="500" fill="${C.muted}"> / mo</tspan></text>
  </g>`,
    // Key: what the highlighted, dashed and plain columns mean.
    `<g class="mono" font-size="12.5" fill="${C.muted}">
    <rect x="${PAD}" y="${keyY - 11}" width="12" height="12" rx="3" fill="${C.red}"/>
    <text x="${PAD + 20}" y="${keyY}">best month</text>
    <rect x="${PAD + 128}" y="${keyY - 11}" width="12" height="12" rx="3" fill="${C.redDeep}"/>
    <text x="${PAD + 148}" y="${keyY}">other months</text>
    <rect x="${PAD + 270.75}" y="${keyY - 10.25}" width="10.5" height="10.5" rx="2.5" fill="${C.redDeep}" fill-opacity=".45" stroke="${C.redSoft}" stroke-width="1.5" stroke-dasharray="3 2"/>
    <text x="${PAD + 290}" y="${keyY}">${last.label} so far</text>
    <text x="${W - PAD}" y="${keyY}" text-anchor="end">private repos included</text>
  </g>`,
  ].join('\n');

  const desc = `Contributions per month from ${span}: ${months
    .map((m) => `${m.label} ${m.year} ${m.count}${m.partial ? ' so far' : ''}`)
    .join(', ')}. Average ${Math.round(avg)} a month over the last 12 months.`;

  return svgDoc({
    width: W,
    height: H,
    title: 'Contributions month by month',
    desc,
    css: `${riseCSS}
${liveCSS}
.grow{transform-box:fill-box;transform-origin:50% 100%;animation:grow .9s cubic-bezier(.2,.7,.2,1) both}
@keyframes grow{from{transform:scaleY(0)}}`,
    fonts: { sans: true, mono: true },
    body,
  });
}
