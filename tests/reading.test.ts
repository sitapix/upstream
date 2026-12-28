import assert from 'node:assert/strict'
import test from 'node:test'
import { searchFeeds } from '../src/features/search/matches'
import { article } from '../src/features/sources/parsers'
import { useBookmarks, removeBookmark } from '../src/stores/bookmarks'
import { useUiStore } from '../src/stores/ui'
import { getSafeHttpUrl } from '../src/utils/UrlUtils'

const bookmark = {
  url: 'https://example.com/post',
  title: 'A saved title',
  source: 'github',
  sourceType: 'supported',
} as const
const post = {
  ...article('github', bookmark.url, 'New project'),
  description: 'An editor for developers',
  tags: ['C++'],
}
const sourceLabel = (value: string) => (value === 'github' ? 'GitHub Projects' : value)

test('search combines terms across sources, metadata and saved titles without duplicate URLs', () => {
  const posts = [post, { ...post, url: 'https://example.org/', rssLabel: 'Independent' }]
  const results = searchFeeds('  github  c++ EDITOR  ', posts, [bookmark], sourceLabel)
  assert.equal(results.length, 1)
  assert.equal(results[0].saved, true)
  assert.equal(results[0].id, post.id)
  assert.equal(searchFeeds('saved', posts, [bookmark], sourceLabel)[0].id, post.id)
  assert.equal(searchFeeds('Independent', posts, [], sourceLabel)[0].source, 'Independent')
  assert.equal(searchFeeds('example.com', [], [bookmark], sourceLabel)[0].url, bookmark.url)
  assert.deepEqual(searchFeeds('no results', posts, [bookmark], sourceLabel), [])
})

test('undo restores the original saved title and position, without overwriting a later addition', (t) => {
  t.after(() => {
    useBookmarks.setState(useBookmarks.initialState)
    useUiStore.setState({ notice: null })
  })
  const first = { ...bookmark, url: 'https://example.org/first' }
  const last = { ...bookmark, url: 'https://example.org/last' }
  const latest = { ...bookmark, url: 'https://example.org/latest' }
  useBookmarks.getState().importBookmarks([first, bookmark, last])
  removeBookmark({ ...bookmark, title: 'New title' })
  const undo = useUiStore.getState().notice?.undo
  assert.ok(undo)
  assert.deepEqual(useBookmarks.getState().userBookmarks, [first, last])
  useBookmarks.getState().bookmarkPost(latest)
  undo()
  undo()
  assert.deepEqual(useBookmarks.getState().userBookmarks, [latest, first, bookmark, last])
})

test('links and bookmark imports reject embedded credentials', () => {
  assert.equal(getSafeHttpUrl('https://user:password@example.org/'), null)
  assert.equal(getSafeHttpUrl('https://user@example.org/'), null)
  assert.equal(getSafeHttpUrl('https://example.org'), 'https://example.org/')
})
