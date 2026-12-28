# Feed sources and rankings

Choose **Feed** to alternate between sources and skip duplicate links. Most active feeds refresh every 15 minutes. Use **Refresh feeds** to check the active sources sooner. If a request fails, **Try again** retries it. If site access is missing, **Allow access** requests permission for the listed sites.

Press **/** to search selected feeds and bookmarks, including read posts. Words can match different parts of a result, such as a title and a domain. Search uses the current topics and source filters. Opening search can load selected feeds that have not appeared on screen yet. Your search text stays local.

Pick a topic in **Settings → Topics** to filter DEV.to and Medium. On Hashnode and freeCodeCamp, matches appear first.

## Add an RSS or Atom feed

Paste a public HTTPS URL into **Settings → Sources → Add RSS feed**. Avoid private addresses or links containing tokens. Use **Selected** to review the feeds on your dashboard and **Done** to return to it.

Grant the extension [access to the feed's host](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests). It fetches feeds without credentials. In the web app, the publisher must allow cross-origin requests.

## GitHub and Hacker News

| Card and view | Results |
| --- | --- |
| GitHub → Discover | Daily, weekly and monthly Trending lists plus New, with duplicates removed |
| GitHub → New | The 20 most-starred repositories created in the past 30 days (100 stars minimum) |
| GitHub → Rising | Stars per hour across Discover and two searches for repositories created in the past 6 and 48 hours (5 stars minimum, up to 50 results each) |
| Hacker News → Rising | Points per hour for the past day's stories from the front page, Newest and both Show HN lists |

GitHub searches exclude forks and archived repositories. Search limits don't affect Trending.

In *Rising*, select *Under 1,000 stars* on GitHub or *Projects only* on Hacker News for Show HN submissions and GitHub repository links.

`+8 in 15m` means a net gain of 8 stars or points in 15 minutes, a rate of 32 per hour. Upstream compares counts on the same page 10 minutes to 6 hours apart. Without two readings, you see an [average since creation or over the Trending period](../src/features/sources/pace.ts).

## Builds

Click **+** to add one source or **Add all to dashboard** for all five.

| Source | Selection |
| --- | --- |
| [Handmade Network](https://handmade.network/projects) and [Hackaday.io](https://hackaday.io/list/160277-featured-projects) | Featured projects in the publisher's order |
| [Terminal Trove](https://terminaltrove.com/tool-of-the-week/) and [Crowd Supply](https://www.crowdsupply.com/prelaunch) | Tool and hardware announcements from up to 100 Bluesky posts per account |
| [Console](https://console.dev/tools) | The latest [review](https://console.dev/reviews/feed.xml) for each tool |

## Kickstarter Tech

Browse [Kicksonar's most-funded campaigns](https://kicksonar.com/projects) and [daily movers](https://kicksonar.com/live-intel). For [PledgeBox launches](https://www.pledgebox.com/tracker-list?category=technology), choose Early, Newest or **Load more campaigns**.

| View | Sort order |
| --- | --- |
| Trending | Net backers gained per day |
| Early | Daily backer growth in the first 7 days, limited to campaigns with 1–500 backers |
| Newest | Launch date, including campaigns with no backers |
| Most funded | Total pledges in USD |
| Ending soon | Nearest deadline first |

Hover over a backer count for its timestamp. Without recent daily figures, you'll see the average since launch (`backers/day avg`).

PledgeBox listings refresh every hour and reports every 6 hours. Your browser keeps up to 200 live campaigns for 24 hours after their last listing.

## Social discovery

Open **Social → Sources** to check Bluesky feeds and Mastodon tags or edit your Threads list. Threads posts must be public and visible on mastodon.social.

Search up to 40 posts per source in **Tech posts**. Choose *Most active* to sort by likes, replies and reposts.

In **Projects**, combine *2+ accounts* and *Under 1,000 stars* to find smaller repositories. The star filter skips unknown counts. Select a repository to check GitHub or read the discussion.

Each account's latest mention of a repository counts toward its [Rising score](../src/features/social/model.ts). A mention loses half its weight every 6 hours. Reactions and mentions across networks add points. Repositories under 1,000 stars get a 25% boost.

Your browser keeps up to 400 project mentions per feed, so the 30-day view can cover less than a month.

## Other sources

Conference dates come from [Confs.tech](https://github.com/tech-conferences/conference-data). Newsletter links open full issues. Product Hunt's Atom feed omits votes.
