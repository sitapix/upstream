# Upstream

Upstream is an ad-free new tab for Firefox and Chrome that also runs as a web app. Read developer news, track trending repositories, and discover new projects in side-by-side columns or a single feed.

![Upstream showing DEV.to, GitHub, Kickstarter, and Medium in four columns](docs/upstream.png)

## Getting started

Upstream reads feeds directly from publishers without an account, API key or hosted feed service. Topics ship with the app. Bookmarks, preferences and cached results stay in your browser profile. Upstream doesn't track usage or record sessions.

Use Node.js 26 (the exact version is in `.nvmrc`) and pnpm 12.29.0. Run `pnpm install --frozen-lockfile`. No environment file is needed.

- **Web** — Run `pnpm dev` and open the local URL printed by Vite.
- **Chrome** — Run `pnpm build:chrome`. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `dist/chrome`. After rebuilding, click **Reload** on **Upstream**.
- **Firefox** — Run `pnpm build:firefox`. Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select `dist/firefox/manifest.json`. The temporary installation lasts until Firefox restarts.

If another extension controls new tabs, disable it before testing Upstream.

### Builds

Open **Builds** from the top bar or mobile menu to browse five project sources. Use **+** on a card to add it to your dashboard, or choose **Add all to dashboard**. You can also manage them in **Settings → Sources → Builds**. The page shares bookmarks, read status and cached results with your columns and combined feed.

- [Handmade Network](https://handmade.network/projects) and [Hackaday.io](https://hackaday.io/list/160277-featured-projects) follow the publishers’ featured lists in their original order. These collections can change slowly. Rows show creator credits and Hackaday thumbnails.
- [Terminal Trove](https://terminaltrove.com/tool-of-the-week/) and [Crowd Supply](https://www.crowdsupply.com/prelaunch) use the publishers’ public Bluesky feeds. Upstream checks up to 100 posts per account for tool previews and upcoming hardware announcements. Each item opens the publisher’s project page. Dates refer to announcements, and the selection covers only projects shared there.
- [Console](https://console.dev/tools) uses the [review feed](https://console.dev/reviews/feed.xml). The card links to the most recent review of each tool and displays its review date.

### How feeds work

- The extension contacts each selected publisher directly using [host permissions](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests). Feed requests omit credentials. Add an HTTPS RSS or Atom feed in **Settings → Sources** to request access to that host.
- The web app reads browser-accessible feeds directly. For built-in sites that block cross-origin requests, `pnpm dev` and `pnpm preview` include a local, fixed-destination feed helper. Serving `dist/web` as static files alone omits that helper. Custom web feeds must allow cross-origin requests.
- The combined feed alternates between selected sources, removes duplicate URLs and displays more results as you scroll. It ends when the available items run out. Refreshes use a 15-minute cache. Topic choices use publisher filters where available and otherwise prioritize relevant items locally on supported cards.
- **GitHub Projects** starts on **Global → Discover**. It alternates between GitHub’s daily, weekly and monthly Trending lists and **New**, then removes duplicate repositories. Each star gain is for the period shown. The **New** view uses GitHub Search for the 20 most-starred non-fork, unarchived repositories created in the past 30 days with at least 100 stars. It shows creation dates alongside total stars. GitHub may limit anonymous searches, in which case Discover still shows the available lists.
- **GitHub → Rising** ranks projects by stars per hour. It adds two GitHub searches to the Discover lists, each returning up to 50 repositories with at least five stars created in the last six or 48 hours. Select **Under 1,000 stars** to find smaller projects.
- **Kickstarter Tech** combines [Kicksonar’s most-funded projects](https://kicksonar.com/projects) and [daily movers](https://kicksonar.com/live-intel) with [PledgeBox launches](https://www.pledgebox.com/tracker-list?category=technology). Early and Newest fetch one launch page and its individual reports. These reports also provide a fallback if both summaries are unavailable. **Load more campaigns** continues from the first uncached page. PledgeBox listings refresh hourly and reports every six hours while in use.
- **Saved Kickstarter projects** are shared across views in this browser. Upstream keeps up to 200 projects for 24 hours after each last appeared in a listing, removes closed or expired campaigns, and keeps saved results through failed refreshes. Hover over a backer count to check its timestamp. The trackers sample campaigns and may report changes late.
- **Kickstarter → Early** ranks growing campaigns in their first seven days with 1–500 backers. **Trending** uses the same ranking across all sizes. Both use net backers gained between consecutive daily reports or in a 24-hour snapshot. When those figures are missing or stale, **/day avg** shows the average since launch, counting at least one day. **Newest** includes launches with no backers. **Most funded** ranks total pledges in USD and **Ending soon** sorts by deadline.
- **Social discovery → Tech posts** opens by default. Read public posts and linked articles, bookmark discussions or search the current sample. **Highlights** balances recent activity and different authors, with a recent pick from each available network. **Latest** sorts by time and **Most active** by reported likes, replies and reposts. Sources include Tech by Flipboard, Web Developers and Mac & iOS Dev on Bluesky, along with #programming, #webdev, #opensource and #technology on mastodon.social.
- **Social discovery → Projects** groups public posts by GitHub repository homepage. It checks two GitHub feeds on Bluesky and #github, #opensource, #foss, #cli and #selfhosted on mastodon.social. Select a row to read excerpts, open the original posts or bookmark the repo. Combine **2+ accounts** and **Under 1,000 stars** to look for small projects attracting attention. GitHub lookups cover up to four batches of eight repos per sample, prioritizing top results and reserving room for each network. A dash indicates an unknown star count. Select that row to check GitHub directly. Only known counts qualify for the star filter.
- **Threads** coverage in both views is limited to public posts shared to the fediverse and visible on mastodon.social. **Sources** lets you change the tracked profiles, initially @shanselman, @wesbos, @techcrunch and @verge. Tech posts uses a local keyword filter on these profiles, which may miss relevant posts or include unrelated ones. No Meta login or token is used.
- **Social ranking** gives each account one vote per repo, using its latest matching post. The weight halves every six hours, with extra credit for additional networks and a smaller contribution from reactions. Repos under 1,000 stars receive a 25% boost. The tab skips flagged bots, high-volume posting bursts, Hacker News mirrors and links to GitHub subpages. Multiple accounts can belong to the same person.
- **Coverage** is a sample of recent posts. The active view refreshes every 15 minutes. Tech posts checks up to 40 entries per source. Projects keeps up to 400 matching entries per feed in the local cache. The time window filters what the browser has seen, so selecting 30 days does not retrieve a full month of posts.
- **Hacker News → Rising** ranks stories from the last 24 hours by points per hour. It checks the front page, newest stories and both Show HN pages. **Projects only** keeps Show HN submissions and links to GitHub repository homepages. The **Show HN** tab also includes projects outside the Rising ranking.
- **Reading a rate** — Each Rising list uses positive net gains between two cached readings from the same source page, taken 10 minutes to six hours apart. A label like **+8 in 15m** means the count rose by eight over that interval. Without two readings the app shows an average since creation or posting, or over GitHub’s displayed period (24 hours, seven days or 30 days). Age averages use at least 15 minutes and exclude the initial Hacker News point. The browser only samples feeds while they are in use. Rankings cover the fetched lists and may miss projects.
- GitHub Trending, Hacker News, and Hashnode use public page markup that can change. Product Hunt uses Atom, which omits vote counts. Newsletters link to whole issues. Conference dates come from [Confs.tech's public data](https://github.com/tech-conferences/conference-data).
- Run `pnpm test` for offline source tests and `pnpm typecheck` for type checking.

## Development

Use `nvm use` if you manage Node with nvm. If needed, install the version of pnpm specified in [package.json](package.json) with `npm install -g pnpm@12.29.0`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Run `pnpm check` to type-check the application and tests, lint the source and run the offline tests.

### Production builds

| Command | Output |
| --- | --- |
| `pnpm build:web` | `dist/web`, served locally with `pnpm preview` |
| `pnpm build:chrome` | `dist/chrome` and `chrome_extension.zip` |
| `pnpm build:firefox` | `dist/firefox`, `firefox_extension.zip` and `source_code.zip` |

Each build type-checks the project before compiling. To reproduce the Firefox build, extract `source_code.zip` into an empty directory, run `pnpm install --frozen-lockfile` there, then run `pnpm build:firefox`.

## Credits and license

Upstream is based on [Hackertab](https://github.com/medyo/hackertab.dev) by Mehdi Sakout and contributors. It adds a redesigned dashboard, direct feed fetching, and local storage for preferences and bookmarks.

Upstream is licensed under the [Apache License, Version 2.0](LICENSE).
