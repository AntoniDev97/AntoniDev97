// Loads everything the stats cards need from GitHub.
//
// With a token (the nightly Action) it uses the GraphQL API. GitHub's
// contribution calendar counts private work whenever "Include private
// contributions on my profile" is on, whoever is asking. The per-type
// totals (commits, pull requests, reviews) only include private repos when
// the token belongs to the profile owner, which is what PROFILE_STATS_TOKEN is for.
//
// Without a token (a quick local run) it falls back to the public
// contribution calendar on github.com, which is enough for the calendar,
// streaks and fun facts.

const UA = 'donicodes-profile-stats';

async function graphql(token, query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': UA },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors?.length) {
    const why = json.errors?.map((e) => e.message).join('; ') || `${res.status} ${res.statusText}`;
    throw new Error(`GitHub GraphQL request failed: ${why}`);
  }
  return json.data;
}

const TYPED = `totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions
  totalIssueContributions totalRepositoryContributions restrictedContributionsCount`;

const typed = (c) => ({
  commits: c.totalCommitContributions,
  prs: c.totalPullRequestContributions,
  reviews: c.totalPullRequestReviewContributions,
  issues: c.totalIssueContributions,
  newRepos: c.totalRepositoryContributions,
  restricted: c.restrictedContributionsCount,
});

async function fromGraphQL(login, token) {
  const profile = await graphql(
    token,
    `query($login: String!) {
      user(login: $login) {
        login name createdAt
        contributionsCollection { contributionYears }
        publicRepos: repositories(ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount }
        ownedRepos: repositories(ownerAffiliations: OWNER) { totalCount }
        pullRequests { totalCount }
        mergedPullRequests: pullRequests(states: MERGED) { totalCount }
      }
    }`,
    { login },
  );
  const user = profile.user;
  if (!user) throw new Error(`No GitHub user called ${login}`);

  // One aliased collection per calendar year (the API caps a range at a
  // year), plus the default rolling "last year" window.
  const years = [...user.contributionsCollection.contributionYears].sort();
  const now = new Date();
  const yearEnd = (y) => (y === now.getUTCFullYear() ? now.toISOString().slice(0, 19) + 'Z' : `${y}-12-31T23:59:59Z`);
  const perYear = years
    .map(
      (y) => `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${yearEnd(y)}") {
        ${TYPED}
        contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
      }`,
    )
    .join('\n');
  const history = await graphql(
    token,
    `query($login: String!) {
      user(login: $login) {
        ${perYear}
        lastYear: contributionsCollection {
          ${TYPED}
          totalRepositoriesWithContributedCommits
          contributionCalendar { totalContributions }
        }
      }
    }`,
    { login },
  );

  const days = [];
  const byYear = {};
  for (const y of years) {
    const c = history.user[`y${y}`];
    byYear[y] = { ...typed(c), total: c.contributionCalendar.totalContributions };
    for (const w of c.contributionCalendar.weeks)
      for (const d of w.contributionDays) days.push({ date: d.date, count: d.contributionCount });
  }

  const ly = history.user.lastYear;
  return {
    source: 'graphql',
    login: user.login,
    name: user.name,
    createdAt: user.createdAt,
    days,
    byYear,
    lastYear: {
      ...typed(ly),
      total: ly.contributionCalendar.totalContributions,
      reposCommittedTo: ly.totalRepositoriesWithContributedCommits,
    },
    repos: { public: user.publicRepos.totalCount, owned: user.ownedRepos.totalCount },
    pullRequests: { opened: user.pullRequests.totalCount, merged: user.mergedPullRequests.totalCount },
  };
}

/** Days from the HTML of github.com/users/<login>/contributions. */
export function parseCalendarHtml(html) {
  // Each day is a <td data-date=… id=…>; its count lives in a <tool-tip for=id>.
  const tips = new Map(
    [...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2].trim()]),
  );
  return [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*\bid="([^"]+)"/g)].map((m) => {
    const n = /^([\d,]+) contribution/.exec(tips.get(m[2]) ?? '');
    return { date: m[1], count: n ? Number(n[1].replace(/,/g, '')) : 0 };
  });
}

async function fromPublicPages(login) {
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`, {
    headers: { 'user-agent': UA },
  });
  if (!res.ok) throw new Error(`GitHub REST request failed: ${res.status}`);
  const user = await res.json();

  const firstYear = new Date(user.created_at).getUTCFullYear();
  const thisYear = new Date().getUTCFullYear();
  const days = [];
  for (let y = firstYear; y <= thisYear; y++) {
    const url = `https://github.com/users/${encodeURIComponent(login)}/contributions?from=${y}-01-01&to=${y}-12-31`;
    const res = await fetch(url, { headers: { 'user-agent': UA } });
    if (!res.ok) throw new Error(`Could not read the public calendar for ${y}: ${res.status}`);
    days.push(...parseCalendarHtml(await res.text()));
  }
  return {
    source: 'public-calendar',
    login: user.login,
    name: user.name,
    createdAt: user.created_at,
    days,
    byYear: null,
    lastYear: null,
    repos: { public: user.public_repos, owned: null },
    pullRequests: null,
  };
}

export async function loadGitHubData({ login, token }) {
  return token ? fromGraphQL(login, token) : fromPublicPages(login);
}
