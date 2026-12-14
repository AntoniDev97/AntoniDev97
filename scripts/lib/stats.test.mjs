import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveStats, addDays, prettyDate, todayISO } from './stats.mjs';
import { renderStatsCard, renderMonths } from './cards.mjs';
import { parseCalendarHtml } from './github.mjs';

/** Calendar data from a compact list of counts ending on `today`. */
function data(counts, today = '2026-12-14', extra = {}) {
  const days = counts.map((count, i) => ({ date: addDays(today, i - counts.length + 1), count }));
  return { createdAt: '2021-04-14T19:32:52Z', days, lastYear: null, byYear: null, repos: { public: 3 }, ...extra };
}

test('a streak stays alive while today has nothing yet', () => {
  const s = deriveStats(data([0, 2, 1, 3, 0]), '2026-12-14');
  assert.equal(s.currentStreak.length, 3);
  assert.equal(s.currentStreak.from, '2026-12-11');
});

test('a streak counts today once there is a contribution', () => {
  const s = deriveStats(data([1, 1, 4]), '2026-12-14');
  assert.equal(s.currentStreak.length, 3);
});

test('a missed day ends the current streak', () => {
  const s = deriveStats(data([5, 5, 0, 0]), '2026-12-14');
  assert.equal(s.currentStreak.length, 0);
  assert.equal(s.currentStreak.lastActive, '2026-12-12');
});

test('the longest streak reports its range', () => {
  const s = deriveStats(data([1, 1, 1, 1, 0, 2, 2, 0]), '2026-12-14');
  assert.deepEqual(s.longestStreak, { length: 4, from: '2026-12-07', to: '2026-12-10' });
});

test('days after today are ignored and gaps count as zero', () => {
  const raw = {
    createdAt: '2025-01-01T00:00:00Z',
    days: [
      { date: '2026-12-10', count: 2 },
      { date: '2026-12-13', count: 3 },
      { date: '2026-12-20', count: 99 },
    ],
    lastYear: null,
  };
  const s = deriveStats(raw, '2026-12-14');
  assert.equal(s.days.length, 5);
  assert.equal(s.allTime, 5);
  assert.equal(s.days.at(-1).date, '2026-12-14');
});

test('an account with no contributions yet still draws', () => {
  const s = deriveStats({ createdAt: '2026-12-01T00:00:00Z', days: [], lastYear: null }, '2026-12-14');
  assert.equal(s.allTime, 0);
  assert.equal(s.currentStreak.length, 0);
  assert.doesNotMatch(renderStatsCard(s) + renderMonths(s), /undefined|NaN/);
});

test('month and year facts add up', () => {
  const raw = {
    createdAt: '2025-01-01T00:00:00Z',
    days: [
      { date: '2025-08-03', count: 20 },
      { date: '2025-08-04', count: 6 },
      { date: '2026-03-01', count: 7 },
      { date: '2026-12-14', count: 1 },
    ],
    lastYear: null,
  };
  const s = deriveStats(raw, '2026-12-14');
  assert.deepEqual(s.bestMonth, { label: 'Aug 2025', count: 26 });
  assert.deepEqual(s.bestYear, { year: '2025', count: 26 });
  assert.deepEqual(s.yearSoFar, { year: '2026', count: 8 });
  assert.equal(s.lastYear, 8);
});

test('nothing finer than a month is derived or drawn', () => {
  const s = deriveStats(data(Array.from({ length: 400 }, (_, i) => (i * 7) % 5)), '2026-12-14');
  for (const key of Object.keys(s)) assert.doesNotMatch(key, /busiest|weekday|weekend|hour|favourite|calendar/i);
  const svgs = renderStatsCard(s) + renderMonths(s);
  assert.doesNotMatch(svgs, /busiest|favourite|weekend|weekday|o'clock/i);
  // No day names, and no per-day counts in tooltips or labels.
  assert.doesNotMatch(svgs, /\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)(day)?\b/);
  assert.doesNotMatch(svgs, /contributions? on \d/);
});

test('the card uses the full breakdown only when the token can see private repos', () => {
  const lastYear = { commits: 900, prs: 80, reviews: 12, issues: 1, newRepos: 2, total: 1000, reposCommittedTo: 7 };
  const full = renderStatsCard(deriveStats(data([1, 2, 3], undefined, { lastYear: { ...lastYear, restricted: 0 } }), '2026-12-14'));
  assert.match(full, />900</);
  assert.match(full, /pull requests/);

  const partial = renderStatsCard(deriveStats(data([1, 2, 3], undefined, { lastYear: { ...lastYear, restricted: 850 } }), '2026-12-14'));
  assert.doesNotMatch(partial, />900</);
  assert.match(partial, />85%</);
  assert.match(partial, /in private repos/);
});

test('both cards are well-formed SVG with the fonts embedded', () => {
  const s = deriveStats(data(Array.from({ length: 400 }, (_, i) => (i * 7) % 5)), '2026-12-14');
  for (const svg of [renderStatsCard(s), renderMonths(s)]) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /<\/svg>\n$/);
    assert.match(svg, /font-family:'Geist';src:url\(data:font\/woff2;base64,/);
    assert.doesNotMatch(svg, /undefined|NaN|\[object /);
    // Every element opened is closed (self-closing ones aside).
    const opened = (svg.match(/<(g|text|tspan|svg|defs|clipPath|pattern|radialGradient|linearGradient|title|desc|style)\b/g) || []).length;
    const closed = (svg.match(/<\/(g|text|tspan|svg|defs|clipPath|pattern|radialGradient|linearGradient|title|desc|style)>/g) || []).length;
    assert.equal(opened, closed);
  }
});

test('the month chart shows the last 12 months, ending with this one', () => {
  const raw = {
    createdAt: '2021-04-14T00:00:00Z',
    days: [
      { date: '2025-12-31', count: 50 }, // just outside the window
      { date: '2026-01-05', count: 4 },
      { date: '2026-10-10', count: 30 },
      { date: '2026-12-02', count: 6 },
    ],
    lastYear: null,
  };
  const s = deriveStats(raw, '2026-12-14');
  assert.deepEqual(
    s.months.map((m) => m.key),
    ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
  );
  assert.equal(s.months.at(-1).partial, true);
  assert.equal(s.activeMonths, 3);
  const svg = renderMonths(s);
  assert.match(svg, /<title>Oct 2026: 30 contributions<\/title>/);
  assert.match(svg, /<title>Dec 2026: 6 contributions so far<\/title>/);
  assert.match(svg, /Jan 2026 – Dec 2026/);
});

test('the month window crosses a year boundary', () => {
  const s = deriveStats(data([1, 2, 3], '2027-02-03'), '2027-02-03');
  assert.equal(s.months[0].key, '2026-03');
  assert.equal(s.months.at(-1).key, '2027-02');
  assert.match(renderMonths(s), />2027</);
});

test('the public calendar HTML parses into days', () => {
  const html = `
    <td data-date="2026-12-13" id="contribution-day-component-0-50" data-level="0"></td>
    <td data-date="2026-12-14" id="contribution-day-component-1-50" data-level="2"></td>
    <tool-tip for="contribution-day-component-0-50" class="sr-only">No contributions on December 13th.</tool-tip>
    <tool-tip for="contribution-day-component-1-50" class="sr-only">1,204 contributions on December 14th.</tool-tip>`;
  assert.deepEqual(parseCalendarHtml(html), [
    { date: '2026-12-13', count: 0 },
    { date: '2026-12-14', count: 1204 },
  ]);
});

test('dates print the UK way', () => {
  assert.equal(prettyDate('2025-09-03'), '3 Sep 2025');
  assert.equal(prettyDate('2025-09-03', { year: false }), '3 Sep');
  assert.equal(todayISO('Europe/London', new Date('2026-06-30T23:30:00Z')), '2026-07-01');
});
