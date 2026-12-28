# Reading with Upstream

Choose **Columns** to read each source separately or **Feed** to alternate between them and skip duplicate links. Press **/** to search selected sources and bookmarks, including stories you have read. Search starts with the dashboard’s topics. **Include default feeds** keeps those results and checks the default topic lists for the same sources. You can see which sources are still loading or failed to refresh. Choose **Use dashboard topics** to switch back. Your search text stays in the browser.

The dashboard checks selected sources, including off-screen columns. Feeds normally refresh every 15 minutes. Choose **Refresh feeds** to check sooner. Cached results can be restored for up to 24 hours. **Try again** retries a failed request. **Allow access** requests permission for the listed sites.

## New since your last visit

Upstream remembers the story IDs from the first successful load of each source and filter. On later visits and refreshes, **Show new stories** displays a count of incoming links. Changing the order of familiar stories leaves the count alone. A source or filter you use for the first time starts without a count.

Open the list to review new stories from all selected sources. A link shared by several feeds appears once. This updates the lists used for comparison across your tabs. Open a story to mark it read, including from Bookmarks or search. **Unread** works independently of the new story count.

Feed treats a shared link as read if you opened any of its current copies. Marking that link unread in Feed clears the read marks for those copies. In Columns, the individual publishers keep independent read marks. Search checks all headlines and topics before showing each matching link once.

Switch layouts or visit Settings and return to pick up where you left off. Each tab remembers a separate position for Feed and each column. A fresh tab starts at the top.

## Choosing sources

Start with **General** for a broad mix without website permission prompts. Choose **Custom** for an empty selection or **Everything** for the full catalog. Both let you search for sources. Choose at least one feed, then select **Open dashboard**. Upstream remembers your edits separately for each preset during setup and saves the one you finish with.

| Focus | Starting sources |
| --- | --- |
| General | Hacker News, GitHub Projects, freeCodeCamp, DEV.to, Sentry Blog |
| Frontend | DEV.to, This Week in React, GitHub Projects, freeCodeCamp, Sentry Blog |
| Backend | DEV.to, GitHub Projects, Cloudflare Blog, freeCodeCamp, Sentry Blog |
| Mobile | DEV.to, Apple Developer News, Android Weekly, GitHub Projects, freeCodeCamp |
| DevOps | DEV.to, Docker Blog, Sentry Blog, weekly.tf, GitHub Projects |
| Data | DuckDB Blog, DEV.to, GitHub Projects, freeCodeCamp, Hacker News |
| Security | DEV.to, Schneier on Security, GitHub Projects, Cloudflare Blog, freeCodeCamp |
| AI & ML | DEV.to, OpenAI News, GitHub Projects, Hacker News, freeCodeCamp |

In Columns, use **Settings → General settings → Show a combined column** to add a mixed view alongside your publishers. Drag the source icon to move a column. With the icon focused, press **Space**, move with **←** or **→**, then press **Space** to drop or **Esc** to cancel.

Choose **Remove source** in a column menu or deselect a feed in **Sources**. The source stays off until you turn it back on or apply a preset that includes it. Choose **Undo** to put it back in its original position. Later, you can use **Sources → All sources** to add it at the end. Your saved links remain available.

Use **Settings → Presets** to preview a new selection. **Reset preset** restores the suggested choices in the preview. **Apply preset → Apply changes** replaces your built-in columns and topics. Active custom feeds remain on the dashboard. Leaving the preview without applying it keeps your current setup.

## Choosing topics

Use **Edit topics** during setup or **Topics** on the dashboard. Choose **Select all** or **Clear all** to change the whole list. Searching narrows the controls to matching topics. Exact searches such as **JS** for JavaScript and **Go** for Golang keep related matches separate. Choose **Include related topics** to add those results to the selection. The counts show how many topics will change. Settings saves automatically. Choose **Undo** to restore removed topics in order, including any dashboard and source choices that were cleared. Stories about it can still appear.

A dashboard topic temporarily overrides saved languages. Choose **All topics** to return to your saved choices. Choose **Topic** in a column’s settings to save an override. Use the × on a filter to remove it in either layout. Clearing dashboard filters leaves the list of topics in Settings intact.

A single topic can filter DEV.to or Medium at the publisher. A supported language can filter GitHub searches. Broader selections can move matching results to the top locally. Upcoming events uses the selected conference topics.

Built-in feeds use [published feeds](../src/features/sources/endpoints.ts) and public APIs. Upstream filters direct links to common social networks and crowdfunding sites by hostname. It does not follow links to inspect their destinations. This filter leaves your custom feeds and bookmarks alone.

## Adding an RSS or Atom feed

Choose **Sources → Add RSS feed**. Paste a public HTTPS feed URL without passwords or tokens. The extension asks for [site access](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests) for that host and checks the feed. If you decline, the address stays in the dialog and the extension won’t contact the publisher or add a subscription. Choose **Request access again** or press **Enter** to retry. You can also edit the address or close the dialog.

When you run the web app on localhost with `pnpm dev` or `pnpm preview`, the local server can read public HTTPS feeds on port 443, including feeds that block cross-origin requests. A static website still needs the publisher to allow browser requests.

After you add a feed, Sources shows its name and address. Use **Selected** to review active feeds, then **Done** to return to the dashboard. Disabling a feed keeps it in your catalog. Pasting its address again re-enables the same subscription. Deleting a custom feed removes the saved subscription and keeps your bookmarks. You can revoke the site's permission separately in your browser.

If a refresh returns an empty feed or a page without readable stories, the dashboard keeps the last successful results. If a publisher limits requests, wait a few minutes before choosing **Try again**.

## GitHub Projects

Upstream uses [GitHub repository search](https://docs.github.com/en/rest/search/search#search-repositories). Each search requests up to 30 repositories with at least five stars, excluding forks and archived repositories. The time range refers to when the repository was created. Stars and forks are totals.

- **Discover** alternates between the most starred projects from the last 7 and 30 days. Each project appears once.
- **24 hours**, **7 days** and **30 days** show one creation window. Use the sort dropdown beside the view to order projects by total stars or forks. The count on each row follows your choice.
- **Rising** ranks projects from the 24-hour and 7-day lists by stars per hour. Turn on **Under 1,000 stars** to see smaller projects.

Views share cached API results. GitHub limits anonymous searches. If you hit the limit, wait a minute before refreshing.

## Hacker News

The [Hacker News API](https://github.com/HackerNews/API) supplies the ranked story IDs for **Front page**, **Show HN** and **Latest submissions**. Upstream requests details for up to 24 stories per list, with up to six requests at a time. Deleted, dead or unavailable stories are skipped. The comment count opens the discussion.

Choose a list with the view dropdown. The adjacent sort dropdown reorders stories within that list. For example, **Newest in this list** keeps the current set of stories. Switching to **Latest submissions** loads the newest submissions across Hacker News. GitHub and Hacker News keep your sort choice when you switch lists and restore it when you leave Rising.

**Rising** ranks front-page stories from the last 24 hours by points per hour. **Projects only** keeps Show HN submissions and direct links to GitHub repositories.

## Reading the hourly rate

When Upstream has two results from the same list between 10 minutes and 6 hours apart, it uses the change in points or stars. For example, a gain of 8 stars in 15 minutes is 32 stars per hour. Otherwise it shows an average since creation or posting. It allows a minimum age of 15 minutes and excludes the initial submission point on Hacker News. Only positive rates appear in Rising.
