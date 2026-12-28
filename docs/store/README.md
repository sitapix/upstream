# Upstream store submission

Run `pnpm package:stores` from the repository root. It runs checks and prepares local files. No upload or signing happens in this command.

| Destination | Package | Additional files |
| --- | --- | --- |
| [Chrome Web Store](https://chrome.google.com/webstore/devconsole) | `chrome_extension.zip` | Listing and privacy fields below |
| [Firefox Add-ons](https://addons.mozilla.org/developers/addon/submit/) | `firefox_extension.zip` | Attach `source_code.zip` separately for review |

## Before upload

1. Publish [PRIVACY.md](../../PRIVACY.md) and check the public page while signed out. Once the file is on the public main branch, use [this policy URL](https://github.com/sitapix/upstream/blob/main/PRIVACY.md). Keep the policy, the extension and your answers in the two developer dashboards consistent. [Chrome policy](https://developer.chrome.com/docs/webstore/program-policies/policies)
2. Check the developer name, support address and [issue tracker](https://github.com/sitapix/upstream/issues). Use your verified publisher accounts. Check the availability of the name for a first release. For an update, use the existing listing and make sure the package version is higher than the published one. Preserve the existing Firefox ID.
3. Review the data disclosures below and confirm them against the live forms. Include the network behavior in the public description. Verify the privacy policy and support links in the listing preview.
4. Test in a clean profile with other new tab extensions disabled. Check both outcomes of the site access prompt. Install steps and exact rebuild instructions are in the [project README](../../README.md). The web app build is a separate product target.

## Listing copy for both stores

**Name** Upstream

**Summary**

Turn your new tab into a developer dashboard with Hacker News, GitHub Trending, project launches and your own RSS feeds.

**Description**

Open a new tab to catch up on developer news and find projects worth a closer look. Upstream puts your favorite publications, repositories and RSS feeds in one place.

- Choose a starting set for your interests, then add or remove individual sources.
- Read sources side by side, or mix stories in a single feed that skips duplicate links.
- See which repositories and discussions are gaining stars or points. Look for small projects, tools and hardware launches.
- Press / to find a story by title, topic or domain. Search includes saved links and stories you already read.
- Hide read stories, save links for later and export your bookmarks. Recent feed results stay available during outages.
- Choose light, dark or system appearance and adjust the number of columns and reading density.

Upstream replaces your new tab page. Your address bar and default search engine stay the same. No sign-in, ads or analytics.

Your preferences, saved links and read status stay in this browser. Search runs locally. Upstream contacts publishers and public APIs directly to load feeds, thumbnails, project details and selected topics. It requests site access for additional publishers and custom HTTPS feeds when needed. The optional Threads lookup sends a public handle to mastodon.social. Project lookups send public repository names to GitHub.

Upstream is an independent open-source project based on Hackertab. It is unaffiliated with the publishers it displays.

**Suggested categories** Developer Tools on Chrome and News, RSS & Blogs on Firefox. Use English for this release.

**Release notes for 2.1.0**

Search across feeds and bookmarks from the keyboard, show unread stories and undo bookmark removal. The new Sources view makes it easier to find and manage publishers. This release also improves reading on smaller screens, keeps recent feed results during outages and asks for fewer sites at installation.

## Listing artwork

Use the numbered screenshots in order. Each is an unedited 1280 × 800 capture of the extension in a fresh profile. Live headlines will change. See [Chrome image specifications](https://developer.chrome.com/docs/webstore/images) and [Mozilla listing guidance](https://extensionworkshop.com/documentation/develop/create-an-appealing-listing/).

| File | Suggested caption |
| --- | --- |
| [01-dashboard.png](01-dashboard.png) | Follow Hacker News, GitHub and Kickstarter side by side. |
| [02-feed.png](02-feed.png) | Read one combined feed in light mode. |
| [03-search.png](03-search.png) | Search feeds and saved links without sending the query anywhere. |
| [04-sources.png](04-sources.png) | Choose individual publications or add your own feed. |
| [05-setup.png](05-setup.png) | Pick a focus and customize your first dashboard. |

The [128 × 128 icon](../../public/logos/store128.png) is in both packages. Use the [440 × 280 promotional tile](promo-440x280.png) and [1400 × 560 marquee](marquee-1400x560.png) in Chrome's corresponding image fields.

## Chrome privacy fields

**Single purpose**

Replace the new tab with a customizable reading dashboard for developer news, projects and public feeds.

**Permission justifications**

| Access | What it enables |
| --- | --- |
| New tab override | Loads the packaged dashboard whenever the user opens a new tab. The toolbar button opens the same page. |
| `news.ycombinator.com` | Reads the public front page, newest stories and Show HN lists for the Hacker News column. |
| `github.com` | Reads GitHub Trending by language and date range. |
| `kicksonar.com`, `www.pledgebox.com` | Reads public campaign listings, launches and daily backer changes for Kickstarter Tech. |
| `www.producthunt.com` | Loads the public Atom feed of new launches. |
| Optional `https://*/*` | Users can add a public RSS or Atom feed on any HTTPS host. At runtime the extension requests only the specific hosts chosen for feeds or additional publishers. Each request follows a user action. |

**Remote code** No. All scripts, styles, parsers and the new tab page ship in the ZIP. The extension reads external data and images. It never runs scripts from a publisher or inserts publisher HTML into the page.

**Data usage** Review the [privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) against [the policy](../../PRIVACY.md). Disclose website content, including public text, project identifiers and links used for lookups. The app stores reading actions, saved URLs and preferences on the device. It does not request browser history, tabs, cookies, bookmarks or content-script access. It has no telemetry or advertising service. Public feed URLs, chosen topics, campaign slugs and public profile lookups go to the services described above. Calendar links pass event details to the provider the user selects. Check the limited-use certifications after verifying these details.

## Firefox and reviewer notes

Submit for desktop Firefox 142 or newer. The package declares `websiteContent` under Firefox's built-in consent system because feed content can supply public identifiers for subsequent requests, such as repository names for GitHub and campaign slugs for PledgeBox. This permission is distinct from access to individual publishers. Review the [Firefox taxonomy](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) and [add-on policies](https://extensionworkshop.com/documentation/publish/add-on-policies/).

**Reviewer instructions**

No login or test credentials are required. Open a new tab, keep General selected and choose Open dashboard. Switch between Columns and Feed. Save a link and press / to find it. Open Settings → Sources, search for Lobsters and select it to exercise optional host access. Declining leaves the other feeds usable. Grant access and choose Done to read it. Add RSS feed requests a single host and validates the public feed. The Social and Builds pages use public sources. No code is fetched from these services.

The included source README explains how to reproduce the minified Vite build with Node.js 26.15.1 and pnpm 12.29.0. Run `pnpm install --frozen-lockfile`, then `pnpm build:firefox`. Compare `dist/firefox` with the uploaded package. See [Mozilla's source submission instructions](https://extensionworkshop.com/documentation/publish/source-code-submission/).

Local web-ext validation reports two innerHTML warnings in the unmodified React DOM production renderer. The application does not call dangerouslySetInnerHTML. Publisher markup is parsed into data and displayed as text, links and images. The production dependency notices are included in the package.
