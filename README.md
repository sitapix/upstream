# Upstream

Read Hacker News and GitHub Trending alongside your RSS feeds. Upstream runs as an ad-free new tab page in Chrome and Firefox or as a standalone web app.

![Upstream showing DEV.to, GitHub, Kickstarter, and Medium in four columns](docs/upstream.png)

Choose your feeds in **Settings → Sources**. Read them in separate columns or combine them in a single list. [How feeds and rankings work](docs/feeds.md)

You don't need an account or API key. Your bookmarks, settings and cached feeds stay in your browser. Upstream doesn't track usage or record sessions.

## Run from source

Use [Node.js 26](.nvmrc) and [pnpm 12.29.0](package.json). If you use nvm, run `nvm use`. For an extension build, skip `pnpm dev`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints. Run `pnpm check` for type checking, linting and offline tests.

## Build and install

| Command | Output |
| --- | --- |
| `pnpm build:web` | `dist/web`, served locally with `pnpm preview` |
| `pnpm build:chrome` | `dist/chrome` and `chrome_extension.zip` |
| `pnpm build:firefox` | `dist/firefox`, `firefox_extension.zip` and `source_code.zip` |

- For the web app, use Vite's dev or preview server. Some feeds won't load if you serve `dist/web` as static files.
- In Chrome, open `chrome://extensions` and enable Developer mode. Click **Load unpacked** and select `dist/chrome`. Click Reload after rebuilding.
- In Firefox, open `about:debugging#/runtime/this-firefox`. Click **Load Temporary Add-on** and select `dist/firefox/manifest.json`. Repeat after restarting Firefox.

If another extension controls new tabs, disable it before testing Upstream.

To reproduce the Firefox build, extract `source_code.zip` into an empty directory. From that directory, run `pnpm install --frozen-lockfile` and `pnpm build:firefox`.

## Credits and license

Upstream builds on [Hackertab](https://github.com/medyo/hackertab.dev) by Mehdi Sakout and contributors. See the [Apache License, Version 2.0](LICENSE).
