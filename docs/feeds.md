# Reading with Upstream

Choose **Columns** to read each source separately or **Feed** to alternate between them and skip duplicate links. Press **/** to search selected sources and bookmarks, including stories you have read. Search uses the current filters and can load selected sources that were off screen. Your search text stays in the browser.

Active feeds normally refresh every 15 minutes. Choose **Refresh feeds** to check sooner. Cached results can be restored for up to 24 hours. **Try again** retries a failed request. **Allow access** requests permission for the listed sites.

## Choosing sources

Start with **General** for a broad mix without website permission prompts. Choose **Custom** for an empty selection or **Everything** for the full catalog. Both let you search for sources. Choose at least one feed, then select **Open dashboard**. Upstream remembers your edits separately for each preset during setup and saves the one you finish with.

| Focus | Starting sources |
| --- | --- |
| General | Hacker News, GitHub Projects, freeCodeCamp, DEV.to, Sentry Blog |
| Frontend | DEV.to, This Week in React, GitHub Projects, freeCodeCamp, Sentry Blog |
| Backend | DEV.to, GitHub Projects, Cloudflare Blog, Datadog Blog, Sentry Blog |
| Mobile | DEV.to, Apple Developer News, Android Weekly, GitHub Projects, freeCodeCamp |
| DevOps | DEV.to, Docker Blog, Datadog Blog, weekly.tf, GitHub Projects |
| Data | DuckDB Blog, DEV.to, GitHub Projects, freeCodeCamp, Datadog Blog |
| Security | DEV.to, Krebs on Security, Schneier on Security, GitHub Projects, Cloudflare Blog |
| AI & ML | DEV.to, OpenAI News, GitHub Projects, Hacker News, freeCodeCamp |

Choose **Remove source** in a column menu or deselect a feed in **Sources**. The source stays off until you turn it back on or apply a preset that includes it. Choose **Undo** to put it back in its original position. Later, you can use **Sources → All sources** to add it at the end. Your saved links remain available.

Use **Settings → Presets** to preview a new selection. **Reset preset** restores the suggested choices in the preview. **Apply preset → Apply changes** replaces your built-in columns and topics. Active custom feeds remain on the dashboard. Leaving the preview without applying it keeps your current setup.

## Choosing topics

Use **Edit topics** during setup or **Topics** on the dashboard. Choose **Select all** or **Clear all** to change the whole list. Searching narrows the controls to matching topics. Removing a topic takes it out of your filters. Stories about it can still appear.

A single topic can filter DEV.to or Medium at the publisher. A supported language can filter GitHub searches. Broader selections can move matching results to the top locally. Upcoming events uses the selected conference topics.

Built-in feeds use [published feeds](../src/features/sources/endpoints.ts) and public APIs. Upstream filters direct links to common social networks and crowdfunding sites by hostname. It does not follow links to inspect their destinations. This filter leaves your custom feeds and bookmarks alone.

## Adding an RSS or Atom feed

Choose **Sources → Add RSS feed**. Paste a public HTTPS feed URL without passwords or tokens. The extension asks for [site access](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests) for that host and checks the feed. You can decline and continue reading other sources. The standalone web app needs the publisher to allow cross-origin requests.

Use **Selected** to review your active feeds, then **Done** to return to the dashboard. Disabling a feed keeps it in your catalog. Deleting a custom feed removes the saved subscription. You can revoke the site's permission separately in your browser.

## GitHub Projects

Upstream uses [GitHub repository search](https://docs.github.com/en/rest/search/search#search-repositories). Each search requests up to 30 repositories with at least five stars, excluding forks and archived repositories. The time range refers to when the repository was created. Stars and forks are totals.

- **Discover** alternates between the most starred projects from the last 7 and 30 days. Each project appears once.
- **24 hours**, **7 days** and **30 days** show one creation window. Sort by stars or forks from the column menu.
- **Rising** ranks projects from the 24-hour and 7-day lists by stars per hour. Turn on **Under 1,000 stars** to see smaller projects.

Views share cached API results. GitHub limits anonymous searches. If you hit the limit, wait a minute before refreshing.

## Hacker News

The [Hacker News API](https://github.com/HackerNews/API) supplies the ranked story IDs for **Front page**, **Show HN** and **Newest**. Upstream requests details for up to 24 stories per list, with up to six requests at a time. Deleted, dead or unavailable stories are skipped. The comment count opens the discussion.

**Rising** ranks front-page stories from the last 24 hours by points per hour. **Projects only** keeps Show HN submissions and direct links to GitHub repositories.

## Reading the hourly rate

When Upstream has two results from the same list between 10 minutes and 6 hours apart, it uses the change in points or stars. For example, a gain of 8 stars in 15 minutes is 32 stars per hour. Otherwise it shows an average since creation or posting. It allows a minimum age of 15 minutes and excludes the initial submission point on Hacker News. Only positive rates appear in Rising.
