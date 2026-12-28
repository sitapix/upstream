import assert from 'node:assert/strict'
import test from 'node:test'
import { newBookmarks } from '../src/features/bookmarks/importBookmarks'

const saved = {
  title: 'Existing',
  url: 'https://example.org',
  source: 'github',
  sourceType: 'supported',
} as const

test('import keeps existing titles and ignores repeat links, including URL variants', () => {
  const second = {
    title: 'Saved story',
    storyId: 'rss:123:saved',
    url: 'https://news.example/story',
    source: 'rss:123',
    sourceType: 'rss',
  } as const
  const data = [{ title: 'Changed', url: 'https://EXAMPLE.org/' }, second, second]
  const additions = newBookmarks(data, [saved])
  assert.deepEqual(additions, [second])
  assert.deepEqual(newBookmarks(data, [saved, ...additions]), [])
})

test('import validates the file structure and skips malformed or unusable entries', () => {
  assert.throws(() => newBookmarks({ bookmarks: [] }, []), TypeError)
  const additions = newBookmarks(
    [
      null,
      'text',
      { url: 'https://example.org' },
      { title: ' ', url: 'https://example.org' },
      { title: 'Skip this', url: 'javascript:void(0)' },
      {
        title: '  Story ',
        url: 'https://example.net',
        source: 1,
        sourceType: 'other',
        storyId: 34,
        extra: 123,
      },
    ],
    []
  )
  assert.deepEqual(additions, [
    { title: 'Story', url: 'https://example.net/', source: '', sourceType: 'supported' },
  ])
})
