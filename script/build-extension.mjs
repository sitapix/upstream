import { existsSync, globSync, lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import { zipSync } from 'fflate'
import { build } from 'vite'

const browser = process.argv[2]
if (!['chrome', 'firefox'].includes(browser)) throw new Error('Expected chrome or firefox')

process.env.VITE_BUILD_TARGET = 'extension'
process.env.VITE_BUILD_PLATFORM = browser
await build()

function archive(output, cwd, patterns) {
  const files = {}
  for (const path of globSync(patterns, { cwd }).sort()) {
    const file = join(cwd, path)
    if (lstatSync(file).isFile()) files[path.split(sep).join('/')] = readFileSync(file)
  }
  // A fixed timestamp keeps identical builds reproducible.
  writeFileSync(output, zipSync(files, { level: 9, mtime: new Date(1980, 0, 1) }))
  console.log(`Created ${output}`)
}

archive(`${browser}_extension.zip`, `dist/${browser}`, ['**/*'])
if (browser === 'firefox') {
  archive('source_code.zip', '.', [
    'src/**/*',
    'script/**/*',
    'tests/**/*',
    'public/*.manifest.json',
    'public/{background.js,startup.js,robots.txt,favicon.ico,web_manifest.json}',
    'public/{logos,screenshots}/**/*',
    'index.html',
    'LICENSE',
    'NOTICE',
    'PRIVACY.md',
    'docs/feeds.md',
    'docs/dashboard-*.png',
    'README.md',
    '.nvmrc',
    '.prettierrc',
    'package.json',
    'pnpm-lock.yaml',
    'tsconfig.json',
    'vite.config.mjs',
  ])

  // Reviewer source archives omit the store artwork and can still rebuild both extensions.
  if (existsSync('docs/store/README.md')) {
    archive('store_assets.zip', '.', [
      'README.md',
      'PRIVACY.md',
      'LICENSE',
      'NOTICE',
      'docs/feeds.md',
      'docs/dashboard-*.png',
      'public/logos/store128.png',
      'docs/store/README.md',
      'docs/store/*.png',
    ])
  }
}
