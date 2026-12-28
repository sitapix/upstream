# Upstream privacy policy

Updated December 28, 2026 for Upstream 2.4.0 on Chrome and Firefox.

Upstream replaces your new tab with a reading dashboard. It has no account system, advertising, analytics or developer-operated data collection service. The developer does not receive your reading activity, sell your data or use it for profiling. Upstream uses information only to provide the features described here. Its use of information complies with the Chrome Web Store User Data Policy, including the Limited Use requirements.

## What stays in your browser

Upstream saves your setup choices as you go. When you open the dashboard, your chosen sources and topics replace the draft. It keeps your settings, custom feed addresses and bookmarks in the same browser profile. A bookmark includes the article title, link, source and story identifier when available.

When you open a story in Upstream or mark it as read, Upstream converts its identifier, which can include the source and link, into a fixed-length code called a hash. The read list keeps up to 5,000 of these codes so you can hide stories you have read. The codes contain no readable article URLs or query strings. Each new read mark beyond the limit replaces the oldest one. The marks stay until you remove them, clear the list or uninstall the extension.

To show what’s new, Upstream stores hashes of source and filter combinations, hashes of the stories returned for each one, and the time of each saved result. It keeps up to 64 such lists in your browser, replacing the oldest as you use more filters. Reviewing new stories updates these lists separately from your read marks. Scroll positions stay in memory for the current tab.

The feed cache contains recent headlines, links and other public feed details for faster loading and offline reading. When Upstream loads or saves the cache, it discards results older than 24 hours. Bookmarks and read marks have their own controls and do not expire with the cache.

Upstream encrypts settings, drafts, custom feeds, bookmarks, read marks, lists for new stories, pending changes and cached results on your device using AES-256-GCM. Your browser profile holds the key. Anyone who can use your unlocked profile can still open Upstream and view your dashboard. Upstream also saves the theme separately without encryption to set the page color immediately.

On upgrade, Upstream converts older read identifiers, which could include article URLs and query strings, into hashes. It encrypts existing records locally as they are migrated. If the browser cannot access the key, new changes stay in the current tab.

Search runs locally. Upstream does not send your search text, bookmark list or read status to publishers or the developer. It does not inspect your browser history, browser bookmarks, open tabs or the contents of pages you visit.

## What publishers receive

When you use the dashboard, Upstream requests public feeds directly from the sources you select. The dashboard checks selected sources even when their columns are off screen. Feeds normally refresh every 15 minutes. Widening search to all topics can request the default feeds for those sources. Feed requests omit cookies, login credentials and the referring page. Upstream does not load remote thumbnails or tracking pixels.

Each recipient can see your IP address, normal request headers and the requested URL. Depending on the source, that URL can include a selected topic, programming language, time range or public story ID. Publishers and their hosting providers have their own privacy and retention policies.

Hacker News lists and public story details come from hacker-news.firebaseio.com. GitHub repository searches go to api.github.com. Conference lists come from raw.githubusercontent.com. Other available sources include DuckDB, Schneier on Security, DEV.to, freeCodeCamp, Product Hunt, Medium, HackerNoon, Console, Android Weekly, This Week in React, weekly.tf via Beehiiv, and the blogs of Apple, Cloudflare, Docker, Meta, Netflix, OpenAI and Sentry.

When you add a custom feed, Upstream requests the HTTPS address you supply, including any query parameters, to validate and refresh it. Use public feed addresses without secrets. Some publishers and custom feeds require optional site access. You can decline and continue using other sources.

When you run the web app locally with the development or preview server, that server requests some built-in feeds and can read public custom feeds for the browser. It receives the feed address, including its query parameters, and contacts the publisher without forwarding your browser cookies or credentials. The Chrome and Firefox extensions contact publishers directly.

## Links and files you choose to open

Opening a story or other external link visits that site in your browser. The site's normal cookie and privacy settings apply. If you choose Google, Outlook or Yahoo Calendar, Upstream opens that service with the public event title, dates, location and link. Choosing Apple Calendar downloads a calendar file. Bookmark imports and exports use local files.

## Your controls

Choose Settings → General settings → Clear read history to remove all read marks without affecting your bookmarks. You can also mark individual stories unread.

Use Settings to change sources and topics, apply another preset, delete custom feeds and manage bookmarks. Previewing presets and searching the source catalog or topic list happen locally. Removing a source stops future refreshes for it. Revoke optional site permissions in your browser's extension settings. Uninstalling Upstream removes its local extension data. Exported bookmarks and downloaded calendar files are ordinary, unencrypted files. They remain on your device until you delete them.

## Contact

Use the support contact on the Upstream store listing or open an issue at https://github.com/sitapix/upstream/issues. Issues are public. Please leave out personal information and private feed addresses.
