# How this profile is built

Everything in `assets/` is drawn by two small Node scripts with no dependencies.
The colours, type and shapes follow [donicodes.co.uk](https://www.donicodes.co.uk):
zinc surfaces, red and burgundy accents, Geist and Geist Mono.

| Script | Draws | When |
| :-- | :-- | :-- |
| `build-assets.mjs` | banner, link buttons, section icons, divider, tech stack | by hand, after editing text or colours in the script |
| `build-stats.mjs` | `stats.svg` (On GitHub) and `months.svg` (month by month) | every night, by `.github/workflows/profile-stats.yml` |

```sh
npm test          # node --test, covers the stats maths and the SVG output
npm run assets    # redraw the static artwork
npm run stats     # redraw the stats (uses GITHUB_TOKEN if set, else the public calendar)
```

## Where the numbers come from

The nightly job asks GitHub's GraphQL API for the contribution calendar of every
year since the account was created, plus totals for the last 12 months.

- **Private work is counted** because *Private contributions* is switched on (in
  *Contribution settings* above the graph on the profile). Streaks and totals include it,
  with no details of the private repos themselves.
- **Only totals are drawn.** No repository names, descriptions or code are fetched
  for the cards or written to them.
- **Nothing finer than a month is drawn.** No daily calendar, busiest day, favourite
  weekday, weekend share or time of day: tests fail if any of it comes back. Daily
  counts are only used to work out streaks and totals.

### Optional: count commits, pull requests and reviews in private repos

With only the workflow's built-in token, GitHub hides *what kind* of private
contribution each one was, so the card's middle strip shows the share of private
work and active days instead. To show commits, pull requests and code reviews:

1. Create a **fine-grained personal access token**: GitHub, then Settings, then
   Developer settings, then Personal access tokens, then Fine-grained tokens.
   - Resource owner: your account. Repository access: **All repositories**.
   - Repository permissions: leave everything at **No access**. Metadata: Read-only
     is added automatically, and that is all it should need. Never give it write access.
   - Give it an expiry date and put a reminder in your calendar to renew it.
2. In this repository, open Settings, then Secrets and variables, then Actions, and
   add it as a repository secret named `PROFILE_STATS_TOKEN`.
3. Run the workflow from the Actions tab. Its log says whether private repos were
   visible, for example `source: graphql (private repos visible)`. If it instead says
   some contributions were hidden from the token, edit the token and add
   **Contents: Read-only**, the smallest step up, then run it again.

The token is only passed to the step that reads from the API. It is never printed,
and the step that commits uses the workflow's own short-lived token.

## Licences

- Geist and Geist Mono: SIL Open Font License 1.1, see [`fonts/OFL.txt`](fonts/OFL.txt).
  They are embedded in the SVGs so GitHub shows the same type everywhere.
- Icons: [Lucide](https://lucide.dev), ISC licence.
- Tech logos: see [`logos/README.md`](logos/README.md).
