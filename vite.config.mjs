// Modified by the Upstream project from Hackertab (Apache-2.0).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { feedServer } from './script/feedServer.mjs'
import pkg from './package.json' with { type: 'json' }

function readPublic(file) {
  return readFileSync(resolve(import.meta.dirname, 'public', file))
}

function readManifest(file) {
  const manifest = JSON.parse(readPublic(file))
  // Keep modification notices in the source and NOTICE.txt, outside browser manifest schemas.
  delete manifest._comment
  return manifest
}

// Emit each platform's assets directly into its output. Parallel builds never share a manifest.
function appAssets(platform) {
  const web = platform === 'web'
  return {
    name: 'upstream-assets',
    transformIndexHtml() {
      if (!web) return [{ tag: 'title', children: 'New Tab' }]
      const description = 'Follow developer news and new projects from your favorite sources.'
      return [
        { tag: 'title', children: readManifest('web_manifest.json').name },
        {
          tag: 'link',
          attrs: {
            rel: 'icon',
            type: 'image/svg+xml',
            sizes: 'any',
            href: '/logos/logoVector.svg',
          },
        },
        { tag: 'link', attrs: { rel: 'manifest', href: '/web_manifest.json' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/logos/logo192.png' } },
        { tag: 'meta', attrs: { name: 'description', content: description } },
        { tag: 'meta', attrs: { property: 'og:title', content: 'Upstream' } },
        { tag: 'meta', attrs: { property: 'og:description', content: description } },
        { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
        { tag: 'meta', attrs: { property: 'og:image', content: '/logos/logo512.png' } },
      ]
    },
    generateBundle() {
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source })
      const files = ['startup.js', 'logos/logoVector.svg']
      if (web) {
        const manifest = readManifest('web_manifest.json')
        emit('web_manifest.json', JSON.stringify(manifest, null, 2))
        files.push(
          'favicon.ico',
          'logos/logo192.png',
          'logos/logo512.png',
          'robots.txt',
          ...manifest.screenshots.map(({ src }) => src.slice(1))
        )
      } else {
        const manifest = {
          ...readManifest('base.manifest.json'),
          ...readManifest(`${platform}.manifest.json`),
          version: pkg.version,
        }
        files.push('background.js', ...Object.values(manifest.icons))
        emit('manifest.json', JSON.stringify(manifest, null, 2))
        emit('NOTICE.txt', readFileSync(resolve(import.meta.dirname, 'NOTICE')))
        emit('LICENSE.txt', readFileSync(resolve(import.meta.dirname, 'LICENSE')))
      }
      for (const name of files) emit(name, readPublic(name))
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  const extension = env.VITE_BUILD_TARGET === 'extension'
  const platform = extension ? env.VITE_BUILD_PLATFORM : 'web'
  if (extension && !['chrome', 'firefox'].includes(platform)) {
    throw new Error('Set VITE_BUILD_PLATFORM to chrome or firefox')
  }

  return {
    plugins: [feedServer, appAssets(platform), tailwindcss(), react()],
    resolve: { tsconfigPaths: true },
    build: {
      outDir: `dist/${platform}`,
      target: ['chrome123', 'firefox140', 'safari17.4'],
      copyPublicDir: false,
      license: { fileName: 'THIRD-PARTY-LICENSES.txt' },
      sourcemap: mode === 'development',
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
              // Load the common feed cards together instead of a separate module per control.
              {
                name: 'cards',
                includeDependenciesRecursively: false,
                test: /src[\\/]features[\\/]cards[\\/](?!components[\\/](?:conferencesCard|CombinedFeedCard))/,
              },
            ],
          },
        },
      },
    },
    server: { open: true },
  }
})
