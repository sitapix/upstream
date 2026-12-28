import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { unzipSync } from 'fflate'
import pkg from '../package.json' with { type: 'json' }

function readZip(path) {
  const files = unzipSync(readFileSync(path))
  for (const name of Object.keys(files)) {
    assert.doesNotMatch(
      name,
      /(^|\/)(\.\.|\.env[^/]*|node_modules|\.git|\.DS_Store)(\/|$)|\.map$|^\/|\\/
    )
  }
  return (file) => {
    assert.ok(files[file]?.length, path + ' missing ' + file)
    return Buffer.from(files[file])
  }
}

function checkIcon(bytes, size) {
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
  assert.equal(bytes.readUInt32BE(16), size)
  assert.equal(bytes.readUInt32BE(20), size)
}

const source = readZip('source_code.zip')
for (const path of [
  '.nvmrc',
  'README.md',
  'LICENSE',
  'NOTICE',
  'PRIVACY.md',
  'package.json',
  'pnpm-lock.yaml',
  'index.html',
  'vite.config.mjs',
  'tsconfig.json',
  'script/build-extension.mjs',
  'public/base.manifest.json',
  'public/firefox.manifest.json',
  'src/index.tsx',
  'src/utils/profileStorage.ts',
  'src/stores/readPosts.ts',
]) {
  assert.deepEqual(source(path), readFileSync(path), 'Outdated review source file ' + path)
}

const base = JSON.parse(source('public/base.manifest.json').toString())
assert.equal(base.name, JSON.parse(source('public/web_manifest.json').toString()).name)
assert.ok(base.name.length <= 45)
for (const platform of ['chrome', 'firefox']) {
  const read = readZip(platform + '_extension.zip')
  const manifest = JSON.parse(read('manifest.json').toString())
  assert.equal(manifest.manifest_version, 3)
  assert.equal(manifest.name, base.name)
  assert.equal(manifest.description, base.description)
  assert.equal(manifest._comment, undefined)
  assert.equal(manifest.version, pkg.version)
  assert.ok(manifest.description.length <= 132)
  assert.deepEqual(manifest.chrome_url_overrides, { newtab: 'index.html' })
  assert.deepEqual(manifest.permissions ?? [], [])
  assert.deepEqual(manifest.optional_host_permissions, ['https://*/*'])
  assert.deepEqual(manifest.host_permissions ?? [], [])
  const directives = manifest.content_security_policy.extension_pages.split(/;\s*/)
  for (const directive of [
    "script-src 'self'",
    "img-src 'self' data:",
    "require-trusted-types-for 'script'",
    "trusted-types 'none'",
  ]) {
    assert.ok(directives.includes(directive), platform + ' is missing ' + directive)
  }
  for (const size of [16, 32, 48, 128]) checkIcon(read(manifest.icons[size]), size)
  const html = read('index.html').toString()
  assert.ok(html.includes('<title>New Tab</title>'))
  assert.match(html, /<script type="module"/)
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.match(url, /^\/(?!\/)/)
    read(url.slice(1))
  }
  assert.deepEqual(read('LICENSE.txt'), source('LICENSE'))
  assert.deepEqual(read('NOTICE.txt'), source('NOTICE'))
  const licenses = read('THIRD-PARTY-LICENSES.txt').toString()
  assert.ok(licenses.includes('@noble/ciphers') && licenses.includes('@noble/hashes'))
  assert.deepEqual(read('background.js'), source('public/background.js'))
  const gecko = manifest.browser_specific_settings?.gecko
  if (platform === 'firefox') {
    assert.deepEqual(manifest.background, { scripts: ['background.js'] })
    assert.ok(gecko.id)
    assert.deepEqual(gecko.data_collection_permissions.required, ['websiteContent'])
  } else {
    assert.deepEqual(manifest.background, { service_worker: 'background.js' })
    assert.equal(gecko, undefined)
  }
  console.log('Verified ' + platform + ' ' + manifest.version)
}
console.log('Verified review source archive')

if (existsSync('docs/store/README.md')) {
  const assets = readZip('store_assets.zip')
  const listing = assets('docs/store/README.md').toString()
  assert.ok(listing.includes(base.name))
  assert.deepEqual(assets('NOTICE'), source('NOTICE'))
  assert.equal(listing, readFileSync('docs/store/README.md', 'utf8'))
  assert.ok(
    listing.includes(base.description) && listing.includes('Release notes for ' + pkg.version)
  )
  assert.deepEqual(assets('PRIVACY.md'), source('PRIVACY.md'))
  assert.ok(assets('PRIVACY.md').toString().includes(pkg.version))
  checkIcon(assets('public/logos/store128.png'), 128)
  for (const name of ['01-dashboard', '02-feed', '03-search', '04-sources', '05-setup']) {
    const path = 'docs/store/' + name + '.png'
    const screenshot = assets(path)
    assert.deepEqual(screenshot, readFileSync(path))
    assert.equal(screenshot.readUInt32BE(16), 1280)
    assert.equal(screenshot.readUInt32BE(20), 800)
  }
  console.log('Verified listing copy, policy and screenshots')
}
