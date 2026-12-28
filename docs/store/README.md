# Upstream store submission

Run `pnpm package:stores` in the checkout to prepare the extensions, reviewer source and `store_assets.zip`. The last archive contains the copy, policy and artwork for the listing forms. Extract it locally. Only the files in the table go in the package upload fields. The build does not upload or sign anything.

| Destination | Package | Additional files |
| --- | --- | --- |
| [Chrome Web Store](https://chrome.google.com/webstore/devconsole) | `chrome_extension.zip` | Listing and privacy fields below |
| [Firefox Add-ons](https://addons.mozilla.org/developers/addon/submit/) | `firefox_extension.zip` | Attach `source_code.zip` separately for review |

## Before upload

1. Use [the public privacy policy](https://github.com/sitapix/upstream/blob/main/PRIVACY.md) for both listings. Paste its text if a form asks for the policy itself. Keep the store disclosures aligned with the package and [Chrome policy](https://developer.chrome.com/docs/webstore/program-policies/policies).
2. Check the developer name, support address and [issue tracker](https://github.com/sitapix/upstream/issues). Use your verified publisher accounts. Check the availability of the name for a first release. For an update, use the existing listing and make sure the package version is higher than the published one. Preserve the existing Firefox ID.
3. Review the data disclosures below and confirm them against the live forms. Include the network behavior in the public description. Verify the privacy policy and support links in the listing preview.
4. Test in a clean profile with other new tab extensions disabled. Check both outcomes of the site access prompt. Install steps and exact rebuild instructions are in the [project README](../../README.md). The web app build is a separate product target.

## Listing copy for both stores

**Name** Upstream – Developer News in Your New Tab

**Summary**

Make your new tab a developer dashboard with Hacker News, GitHub projects, engineering blogs and your own RSS feeds.

**Description**

Open a new tab to see developer news, projects and tutorials from the sources you choose. Read them side by side or switch to a single feed that skips duplicate links.

Start with General, or pick Frontend, Backend, Mobile, DevOps, Data, Security or AI & ML. Choose Custom to start from scratch or Everything to browse the full catalog. Upstream saves your progress if you leave during setup.

- Choose Show new stories to see what arrived since your last visit. Links shared by several feeds appear once. Reviewing the list leaves read marks alone.
- Read Hacker News discussions, browse Show HN and find projects on GitHub by language and age.
- Follow publications such as This Week in React, Android Weekly, Docker Blog, DuckDB Blog and Schneier on Security. Add your own public HTTPS RSS or Atom feeds.
- Search topics, select the ones you care about and change them anytime. Remove a feed and undo the change in one click.
- Preview another preset in Settings. Switching keeps your custom feeds, saved links and reading history.
- Press / to search your feeds and bookmarks by title, topic or domain. Use the arrow keys to pick a result and Enter to open it.
- Save links for later and export your bookmarks. Read recent headlines offline when a publisher is unavailable.
- Open a story to mark it as read. Choose Unread to hide stories you’ve opened. You can clear read history anytime in General settings.
- Reorder columns with the mouse or keyboard. Return from Settings or switch views without losing your reading position.

No sign-in, ads or analytics. Your address bar and default search engine stay the same.

Search stays in your browser. Upstream encrypts your settings, bookmarks and cached feeds in this profile. To remember what you’ve read, it keeps up to 5,000 encrypted story codes locally. Upstream never reads your browser history or sends your read list anywhere.

Upstream requests public feeds directly from your chosen publishers and APIs. Requests can include topic or language filters, custom feed addresses and public story IDs. Some sources and custom feeds ask for optional site access. You can decline and keep reading other feeds. Choosing an online calendar sends the public event details to that service.

Upstream is an independent open-source project based on Hackertab. It is unaffiliated with the publishers it displays.

**Suggested categories** Developer Tools on Chrome and News, RSS & Blogs on Firefox. Use English for this release.

**Release notes for 2.4.0**

Choose Show new stories to catch up on links that arrived since your last visit. Upstream groups duplicate links and keeps your read marks separate. Each tab remembers your place when you switch layouts or visit Settings.

You can now reorder columns with the keyboard, search across topics without changing your dashboard filters and find custom feeds at the top of Sources. RSS and Atom feeds handle more link formats and keep saved stories when a refresh fails. If you decline site access, the feed address stays ready for another try.

## Listing artwork

Use the numbered screenshots in order. Each is an unedited 1280 × 800 capture of the extension in a fresh profile. Live headlines will change. See [Chrome image specifications](https://developer.chrome.com/docs/webstore/images) and [Mozilla listing guidance](https://extensionworkshop.com/documentation/develop/create-an-appealing-listing/).

| File | Suggested caption |
| --- | --- |
| [01-dashboard.png](01-dashboard.png) | Read Hacker News, GitHub and freeCodeCamp side by side. |
| [02-feed.png](02-feed.png) | Read one combined feed in light mode. |
| [03-search.png](03-search.png) | Search feeds and saved links without sending the query anywhere. |
| [04-sources.png](04-sources.png) | Choose individual publications or add your own feed. |
| [05-setup.png](05-setup.png) | Pick a focus and adjust sources and topics before you start. |

The [128 × 128 icon](../../public/logos/store128.png) is in both packages. Use the [440 × 280 promotional tile](promo-440x280.png) and [1400 × 560 marquee](marquee-1400x560.png) in Chrome's corresponding image fields.

## Chrome privacy fields

**Single purpose**

Replace the new tab with a customizable reading dashboard for developer news, projects and public feeds.

**Permission justifications**

| Access | What it enables |
| --- | --- |
| New tab override | Loads the packaged dashboard whenever the user opens a new tab. The toolbar button opens the same page. |
| Required website permissions | None. The General preset uses public APIs and feeds that accept anonymous requests across origins. |
| Optional `https://*/*` | Users can add public RSS or Atom feeds from HTTPS hosts they choose. Some built-in publishers also need cross-origin access. The extension requests only the chosen hosts when users finish setup, apply a preset, enable a source, add a feed or choose Allow access. Browsing presets alone makes no feed requests. |

**Remote code** No. Scripts, styles, parsers and the new tab page ship in the ZIP. Remote inputs consist of JSON, RSS and Atom data. Upstream displays text and links, ignores remote images and never executes publisher code.

**Data usage**

Review the live [Chrome privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) against the [published policy](https://github.com/sitapix/upstream/blob/main/PRIVACY.md). [Google includes local handling](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) in its disclosure requirements. Account for the following categories even when information stays on the device.

| Category | Scope |
| --- | --- |
| Website content | Public feed titles, excerpts, links and IDs, user-supplied feed addresses, cached results and saved links. Requests can include a chosen topic, language or time range. Hacker News receives public story IDs. An online calendar receives public event details only when chosen. |
| User activity | Opening stories or marking them read updates local read status. The tab remembers scroll positions in memory. Reviewing arrivals updates local lists of story hashes and result times for up to 64 source and filter combinations. |
| Web history | Limited to stories opened or marked read in Upstream. It processes the story link locally and keeps up to 5,000 encrypted hashes for read status. It has no access to the browser’s history database. |

Search text, bookmarks, read marks and the lists used to detect new stories stay local. Upstream has no analytics, advertising or developer-operated collection service. Review the Limited Use certifications and confirm these explanations match the current form before submitting.

## Firefox and reviewer notes

Submit for desktop Firefox 142 or newer. The manifest declares `websiteContent` for public content used in requests, including Hacker News story IDs and event information sent when opening an online calendar. This consent is separate from optional access to particular hosts. See [Firefox built-in consent](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) and [add-on policies](https://extensionworkshop.com/documentation/publish/add-on-policies/).

**Reviewer instructions**

No login or API key is needed. Open a new tab, choose Custom and check a feed. Reload the tab to verify the draft. Switch to General and choose Open dashboard. Switch between Columns and Feed. Save a link and press / to find it. Remove a source from its column menu and choose Undo. In Topics, try Select all, Clear all and search. Under Settings → Presets, preview a different selection and cancel the confirmation to keep the dashboard.

In Columns, choose Sources and search for Schneier on Security. Select it and decline access. The source stays off and the other feeds remain available. Select it again, allow access and choose Done. Open the column counter (Jump to source) and choose Schneier on Security to bring its column into view. To test a custom Atom feed, choose Sources → Add RSS feed and enter https://xkcd.com/atom.xml. Decline access and confirm the address stays in the form. Choose Request access again, allow access, then choose Done. Refresh the dashboard and check that the xkcd stories are still there.

The first successful load establishes a local list of story identifiers for each source and filter. Once a publisher adds new links, refresh the dashboard and choose Show new stories. Opening that list updates the comparison without marking the links as read.

Open a story and return to the dashboard. Choose Unread to hide it. Go to Settings → General settings → Clear read history and confirm. The story reappears and saved bookmarks remain. Read status stays local. When upgrading, the add-on converts older URL-based IDs to SHA-256 hashes. Local records use AES-256-GCM with a key derived from a non-exportable Web Crypto key in this profile’s IndexedDB. The browser can restore the same data across tabs and restarts.

The included source README explains how to reproduce the minified Vite build with Node.js 26.15.1 and pnpm 12.29.0. Run `pnpm install --frozen-lockfile`, then `pnpm build:firefox`. Compare `dist/firefox` with the uploaded package. See [Mozilla's source submission instructions](https://extensionworkshop.com/documentation/publish/source-code-submission/).

### Note for Firefox reviewers

Both `UNSAFE_VAR_ASSIGNMENT` warnings come from the unmodified React DOM 19.3.1 production renderer. In `react-dom/cjs/react-dom-client.production.js`, `setProp` handles standard elements and `setPropOnCustomElement` handles custom elements. Each assignment requires the component to supply `dangerouslySetInnerHTML`. Upstream never supplies this prop.

Upstream parses feed markup into data in `src/features/sources/parsers.ts`. React renders titles and excerpts as text. The extension policy requires Trusted Types and disallows policy creation in supporting browsers. The source check in `tests/feeds.test.ts` covers application code independently of browser support. The two HTML writes in `script/test-extension.mjs` are test probes against detached elements and are excluded from the extension package.

The review archive includes `package.json` and `pnpm-lock.yaml` for the original npm dependencies. The extension includes production dependency notices.
