# Upstream

Turn a new tab into a reading list for developer news, releases and projects. Upstream runs in Chrome, Firefox or a standalone web app. It has no ads, usage analytics, accounts or API keys.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png">
  <img src="docs/dashboard-light.png" alt="Upstream dashboard with Hacker News stories, rising GitHub projects and freeCodeCamp tutorials in three columns">
</picture>

## Reading

- Start with **General**, pick a developer focus or choose **Custom** to build your own list. **Everything** selects every built-in source and topic. Setup remembers your choices if you leave and come back.
- Choose **Settings → Presets** to preview another starting point. Applying one replaces your built-in sources and topic filters. Your custom feeds, bookmarks and read history stay saved.
- Change individual feeds in **Sources** or add a public HTTPS RSS or Atom feed. Use **Undo** to put a removed source back in its original position, or find it again under **All sources**. Some publishers need site access. You can decline and keep reading other feeds.
- Open **Topics** to add or remove filters. **Select all** and **Clear all** work across the catalog. The buttons show how many topics will change. Use **Undo** to restore removed topics and their filters.
- Choose **Columns** for separate feeds or **Feed** to mix sources and skip duplicate links. Use the column counter to jump to a source, or use the left and right arrow keys to move one column at a time.
- Drag a column by its source icon, or focus the icon, press **Space**, move with **←** and **→**, then press **Space** again. The tab remembers where you were reading when you switch layouts or visit Settings.
- Use the view dropdown in a GitHub or Hacker News header to choose a list. Use the sort dropdown to reorder its stories. Rising always ranks by the hourly rate. Remove a filter with the × beside its name in either layout.
- Choose **Show new stories** to review arrivals since your last visit. The count combines matching links across sources. Opening the list keeps each story’s read status intact.
- Press **/** on the dashboard to find stories and bookmarks. **Include default feeds** adds the default lists to your current results and leaves your dashboard unchanged. Use **↑** and **↓** to select a result, **Enter** to open it and **Esc** to close search. The query stays in your browser.
- Opening a story marks it read. Choose **Unread** to hide read stories. Use **Settings → General settings → Clear read history** to show them all again. Bookmark a link to keep it. You can undo a removal or export bookmarks as JSON in Settings.
- The refresh button checks active feeds. Cached results stay available during outages for up to 24 hours. Opening the original article still needs an internet connection.

The default selection needs no website permissions. Upstream loads public APIs and RSS or Atom feeds from the sources you choose. It keeps searches local and displays stories without remote images. Upstream encrypts your settings, saved links, read marks, story lists for change detection and offline cache in this browser profile. The read list holds up to 5,000 story hashes.

Read [how feeds and rankings work](docs/feeds.md) and the [privacy policy](PRIVACY.md) for details about local storage, publishers and network requests.

## Run from source

Use [Node.js 26.15.1](https://nodejs.org/dist/v26.15.1/) and [pnpm 12.29.0](https://pnpm.io/installation). If you use nvm, run `nvm use`. For an extension build, skip `pnpm dev`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the localhost URL Vite prints. For a hosted web app, use HTTPS so Web Crypto can unlock local storage. The dev and preview servers relay selected built-in feeds. When opened on localhost, they can also read custom HTTPS feeds from public publishers that block cross-origin browser requests. A static website needs the publisher to allow browser requests. Extensions fetch directly from publishers.

## Build and test

| Command | Output |
| --- | --- |
| `pnpm check` | Type checking, linting and offline tests |
| `pnpm test:live` | Build the website and test every built-in feed against live publishers in isolated Chromium |
| `pnpm test:rss` | Test custom feeds from real publishers in the local web app using Chromium and Firefox |
| `pnpm test:chrome:rss` | Build the Chrome extension and test live feeds with native permission prompts in a fresh profile |
| `pnpm build:web` | `dist/web`, served locally with `pnpm preview` |
| `pnpm build:chrome` | `dist/chrome` and `chrome_extension.zip` |
| `pnpm build:firefox` | `dist/firefox`, `firefox_extension.zip` and `source_code.zip` |
| `pnpm package:stores` | Run checks, build both extensions, prepare `store_assets.zip` and verify the packages locally |
| `pnpm verify:release` | Inspect the existing ZIPs, manifests, icons and bundled files |

- In Chrome 123 or later, open `chrome://extensions`, enable Developer mode, click **Load unpacked** and select `dist/chrome`. Click Reload after rebuilding.
- In Firefox 142 or later, open `about:debugging#/runtime/this-firefox`. Click **Load Temporary Add-on** and select `dist/firefox/manifest.json`. Repeat after restarting Firefox.

Open a new tab. If another extension controls new tabs, disable it in the test profile first. The Upstream toolbar button also opens the dashboard.

To test the built Chrome extension in an isolated Chromium profile, run `pnpm exec playwright install --no-shell chromium` once, then `pnpm test:chrome`. Set `CHROMIUM_PATH` to use an existing Playwright Chromium executable. The smoke test covers setup drafts, preset changes, topic selection, source removal and undo, publisher requests, optional permissions, error recovery, encrypted storage, read-history migration, clearing read marks across tabs, offline reading, search, bookmarks, new stories, column order and scroll restoration with fixture responses. It also verifies that a headline containing HTML appears as literal text and that the extension blocks raw HTML assignments to standard and custom elements.

Use `pnpm test:live` for a separate online check with the same Chromium installation. It runs the Everything preset against real publishers, checks that each column renders links, and exercises the combined feed and mobile menus. A publisher outage or rate limit can cause this check to fail. It runs only when requested.

Install both browsers with `pnpm exec playwright install --no-shell chromium firefox` for `pnpm test:rss`. This separate live test adds RSS and Atom feeds, checks validation and redirects, disables and enables a subscription, reloads, refreshes and deletes a feed in disposable profiles. Publisher outages and rate limits can affect the result.

Run `pnpm test:chrome:rss` with the same Chromium installation to exercise the extension with no host permissions granted. The test opens a visible browser in a disposable profile. Follow the terminal prompts to choose **Deny**, then **Allow** on retry for each publisher. The test verifies that denial leaves the address editable and the publisher untouched, that only the requested site is granted and that the feed renders after reload and refresh. It also exercises keyboard retry.

For Firefox, load the temporary add-on described above, choose **Sources → Add RSS feed** and paste `https://xkcd.com/atom.xml`. Decline access, choose **Request access again** and allow it. Check that the stories survive a new tab and refresh.

See the [submission guide](docs/store/README.md) for listing copy, screenshots, permissions and reviewer notes.

## Reproduce the Firefox package

The release build uses macOS 27.4 on Apple silicon, Node.js 26.15.1 and pnpm 12.29.0. Install the Node.js version linked above and run `npm install --global pnpm@12.29.0` if needed. Extract `source_code.zip` into an empty directory. From the directory containing `package.json`, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm build:firefox
```

The install needs access to the npm registry. The build needs no environment variables, keys, browser binaries or running server. It type-checks TypeScript, compiles React and Tailwind with Vite, combines the base and Firefox manifests with the package version, then archives `dist/firefox` as `firefox_extension.zip`. Compare its contents with the uploaded extension before signing. The source archive includes all build inputs. Store artwork is maintained separately.

## Credits and license

Upstream is a modified version of [Hackertab](https://github.com/medyo/hackertab.dev) by Mehdi Sakout and contributors. Both extension packages include the [Apache License, Version 2.0](LICENSE), a [notice of changes](NOTICE) and the bundled dependency licenses.
