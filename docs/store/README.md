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

**Name** Upstream

**Summary**

Read Hacker News, discover new GitHub projects and follow developer blogs and RSS feeds in your new tab.

**Description**

Upstream replaces your new tab with a reading dashboard for developers. Pick a few sources, read them side by side or mix them in a single feed that skips duplicate links.

- Read Hacker News discussions, browse Show HN and find projects on GitHub by language and age.
- Follow developer publications, company blogs and newsletters. Add your own public HTTPS RSS or Atom feeds.
- Press / to search your feeds and bookmarks by title, topic or domain. Use the arrow keys to pick a result and Enter to open it.
- Save links for later, hide stories you’ve read and export your bookmarks. Recent feed results stay available during outages.
- Reorder columns, adjust reading density and switch between light, dark and system themes.

No sign-in, ads or analytics. Your address bar and default search engine stay the same.

Search runs locally. Your settings, saved links and read status stay in this browser. Upstream requests public feeds from your selected publishers and APIs, including topic or language filters and public story IDs when needed. Some sources and custom feeds ask for optional site access. You can decline and keep reading other feeds. Choosing an online calendar sends the public event details to that service.

Upstream is an independent open-source project based on Hackertab. It is unaffiliated with the publishers it displays.

**Suggested categories** Developer Tools on Chrome and News, RSS & Blogs on Firefox. Use English for this release.

**Release notes for 2.2.0**

The default dashboard now works without website permission prompts. Hacker News and GitHub Projects use their public APIs. Browse new repositories by age, jump to a column or open Sources and Topics from the dashboard. We retired several discovery feeds, stopped loading remote thumbnails and kept your bookmarks and custom subscriptions.

## Listing artwork

Use the numbered screenshots in order. Each is an unedited 1280 × 800 capture of the extension in a fresh profile. Live headlines will change. See [Chrome image specifications](https://developer.chrome.com/docs/webstore/images) and [Mozilla listing guidance](https://extensionworkshop.com/documentation/develop/create-an-appealing-listing/).

| File | Suggested caption |
| --- | --- |
| [01-dashboard.png](01-dashboard.png) | Read Hacker News, GitHub and freeCodeCamp side by side. |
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
| Required website permissions | None. The General preset uses public APIs and feeds that accept anonymous requests across origins. |
| Optional `https://*/*` | Users can add public RSS or Atom feeds from HTTPS hosts they choose. Some built-in publishers also need cross-origin access. The extension requests only the chosen hosts when users open their selected preset, enable a source, add a feed or choose Allow access. |

**Remote code** No. Scripts, styles, parsers and the new tab page ship in the ZIP. Remote inputs consist of JSON, RSS and Atom data. Upstream displays text and links, ignores remote images and never executes publisher code.

**Data usage** Review the [Chrome privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) against the [policy](https://github.com/sitapix/upstream/blob/main/PRIVACY.md). Disclose website content, including public headlines, identifiers and links. The extension passes public story IDs back to the Hacker News API. Requests for selected feeds may include topics, programming languages, time ranges and user-supplied feed addresses. Online calendar links pass public event details to the chosen provider. The extension does not transmit local search text, reading history or saved links. It has no analytics or advertising service. Review the Limited Use certifications in the live form.

## Firefox and reviewer notes

Submit for desktop Firefox 142 or newer. The manifest declares `websiteContent` for public content used in requests, including Hacker News story IDs and event information sent when opening an online calendar. This consent is separate from optional access to particular hosts. See [Firefox built-in consent](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) and [add-on policies](https://extensionworkshop.com/documentation/publish/add-on-policies/).

**Reviewer instructions**

No login or API key is needed. Open a new tab, keep General selected and choose Open dashboard. Switch between Columns and Feed. Save a link and press / to find it. Choose Sources, search for Lobsters and select it. Decline access to verify other feeds still work. Select it again, allow access and choose Done to read it. Adding a custom RSS or Atom feed requests access to its host and validates the address.

The included source README explains how to reproduce the minified Vite build with Node.js 26.15.1 and pnpm 12.29.0. Run `pnpm install --frozen-lockfile`, then `pnpm build:firefox`. Compare `dist/firefox` with the uploaded package. See [Mozilla's source submission instructions](https://extensionworkshop.com/documentation/publish/source-code-submission/).

### Note for Firefox reviewers

Both `UNSAFE_VAR_ASSIGNMENT` warnings come from the unmodified React DOM 19.3.1 production renderer. In `react-dom/cjs/react-dom-client.production.js`, `setProp` handles standard elements and `setPropOnCustomElement` handles custom elements. Each assignment requires the component to supply `dangerouslySetInnerHTML`. Upstream never supplies this prop.

Upstream parses feed markup into data in `src/features/sources/parsers.ts`. React renders titles and excerpts as text. The extension policy requires Trusted Types and disallows policy creation in supporting browsers. The source check in `tests/feeds.test.ts` covers application code independently of browser support. The two HTML writes in `script/test-extension.mjs` are test probes against detached elements and are excluded from the extension package.

The review archive includes `package.json` and `pnpm-lock.yaml` for the original npm dependencies. The extension includes production dependency notices.
