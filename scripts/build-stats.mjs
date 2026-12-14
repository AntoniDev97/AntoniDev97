#!/usr/bin/env node
// Redraws assets/stats.svg and assets/months.svg from live GitHub data.
// Runs nightly in .github/workflows/profile-stats.yml.
//
//   GITHUB_TOKEN=… node scripts/build-stats.mjs        uses the GraphQL API
//   node scripts/build-stats.mjs                       no token: public calendar only
//
// Env: GH_LOGIN (default AntoniDev97), GITHUB_TOKEN, STATS_TIMEZONE (default Europe/London).

import { writeFileSync, mkdirSync } from 'node:fs';
import { loadGitHubData } from './lib/github.mjs';
import { deriveStats, todayISO } from './lib/stats.mjs';
import { renderStatsCard, renderMonths } from './lib/cards.mjs';

const login = process.env.GH_LOGIN || 'AntoniDev97';
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const out = (p) => new URL(`../assets/${p}`, import.meta.url);

const data = await loadGitHubData({ login, token });
const stats = deriveStats(data, todayISO(process.env.STATS_TIMEZONE || 'Europe/London'));

mkdirSync(out('.'), { recursive: true });
writeFileSync(out('stats.svg'), renderStatsCard(stats));
writeFileSync(out('months.svg'), renderMonths(stats));

const b = stats.breakdown;
console.log(
  [
    `source: ${data.source}${b ? (stats.seesPrivate ? ' (private repos visible)' : ` (${b.restricted} private contributions hidden from this token)`) : ''}`,
    `last year: ${stats.lastYear}, all time: ${stats.allTime} since ${stats.joinedYear}`,
    `streak: ${stats.currentStreak.length} current, ${stats.longestStreak.length} longest`,
    b ? `this year: ${b.commits} commits, ${b.prs} PRs, ${b.reviews} reviews, ${b.issues} issues` : '',
  ]
    .filter(Boolean)
    .join('\n'),
);
