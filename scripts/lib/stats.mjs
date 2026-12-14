// Turns raw contribution days into the numbers shown on the cards.

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DAY = 86_400_000;
export const toTime = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const toISO = (t) => new Date(t).toISOString().slice(0, 10);
export const addDays = (iso, n) => toISO(toTime(iso) + n * DAY);
export const weekday = (iso) => new Date(toTime(iso)).getUTCDay();

/** "3 Aug 2025", or "3 Aug" with { year: false }. */
export function prettyDate(iso, { year = true } = {}) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ''}`;
}

/** Today's date in the UK, where the profile owner works. */
export function todayISO(timeZone = 'Europe/London', now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function deriveStats(data, today) {
  // One entry per day from the first calendar day up to today, no gaps.
  const counts = new Map();
  for (const d of data.days) if (d.date <= today) counts.set(d.date, d.count);
  const dates = [...counts.keys()].sort();
  const days = [];
  for (let iso = dates[0] ?? today; iso <= today; iso = addDays(iso, 1)) days.push({ date: iso, count: counts.get(iso) ?? 0 });

  const yearAgo = addDays(today, -364);
  const lastYearDays = days.filter((d) => d.date >= yearAgo);
  const sum = (list) => list.reduce((n, d) => n + d.count, 0);

  // Streaks. Today with nothing yet doesn't break a streak: the day isn't over.
  let end = days.length - 1;
  if (days[end].count === 0) end--;
  let start = end;
  while (start >= 0 && days[start].count > 0) start--;
  const currentStreak = {
    length: end - start,
    from: end - start > 0 ? days[start + 1].date : null,
    lastActive: [...days].reverse().find((d) => d.count > 0)?.date ?? null,
  };

  let longest = { length: 0, from: null, to: null };
  let run = 0;
  days.forEach((d, i) => {
    run = d.count > 0 ? run + 1 : 0;
    if (run > longest.length) longest = { length: run, from: days[i - run + 1].date, to: d.date };
  });

  // Deliberately nothing finer than a month is drawn: days of the week or times of
  // day would read as "when I work". Days are only used for streaks and totals.
  const lastYearSum = sum(lastYearDays);

  const byMonth = new Map();
  for (const d of days) byMonth.set(d.date.slice(0, 7), (byMonth.get(d.date.slice(0, 7)) ?? 0) + d.count);
  const [bestMonthKey, bestMonthCount] = [...byMonth].reduce((a, b) => (b[1] > a[1] ? b : a));

  const byYear = new Map();
  for (const d of days) byYear.set(d.date.slice(0, 4), (byYear.get(d.date.slice(0, 4)) ?? 0) + d.count);
  const [bestYearKey, bestYearCount] = [...byYear].reduce((a, b) => (b[1] > a[1] ? b : a));
  const thisYear = today.slice(0, 4);

  const activeLastYear = lastYearDays.filter((d) => d.count > 0).length;

  // The last 12 calendar months, oldest first; the current one is still running.
  const [ty, tm] = today.split('-').map(Number);
  const months = [];
  for (let k = 11; k >= 0; k--) {
    const first = new Date(Date.UTC(ty, tm - 1 - k, 1));
    const key = first.toISOString().slice(0, 7);
    months.push({
      key,
      label: MONTHS[first.getUTCMonth()],
      year: first.getUTCFullYear(),
      count: byMonth.get(key) ?? 0,
      partial: k === 0,
    });
  }

  return {
    today,
    days,
    joinedYear: new Date(data.createdAt).getUTCFullYear(),
    lastYear: data.lastYear?.total ?? lastYearSum,
    allTime: sum(days),
    currentStreak,
    longestStreak: longest,
    bestYear: { year: bestYearKey, count: bestYearCount },
    yearSoFar: { year: thisYear, count: byYear.get(thisYear) ?? 0 },
    monthlyAverage: lastYearSum / 12,
    months,
    activeMonths: months.filter((m) => m.count > 0).length,
    bestMonth: {
      label: `${MONTHS[Number(bestMonthKey.slice(5)) - 1]} ${bestMonthKey.slice(0, 4)}`,
      count: bestMonthCount,
    },
    activeDaysLastYear: activeLastYear,
    perActiveDay: activeLastYear ? lastYearSum / activeLastYear : 0,
    // Per-type totals; present when the data came from the API.
    breakdown: data.lastYear,
    byYear: data.byYear,
    pullRequests: data.pullRequests,
    repos: data.repos,
    // True when the token could see private repos, so the per-type totals are complete.
    seesPrivate: Boolean(data.lastYear) && data.lastYear.restricted === 0,
  };
}
