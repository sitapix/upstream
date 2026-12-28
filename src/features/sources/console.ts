import type { Article } from 'src/types'
import { feeds } from './endpoints'
import { parseSyndication } from './parsers'

export function parseConsole(xml: string): Article[] {
  // The update feed can include edits to old reviews. Link to the newest review per tool.
  const { items } = parseSyndication(xml, feeds.console, 'console')
  const tools = new Set<string>()
  return items
    .sort((a, b) => b.published_at - a.published_at)
    .flatMap((item) => {
      const path = item.url.split(/[?#]/)[0]
      if (!/^https:\/\/console\.dev\/tools\/[\w.-]+\/?$/.test(path) || tools.has(path)) return []
      if (/^(sponsor|ad):/i.test(item.title)) return []
      tools.add(path)
      return {
        ...item,
        title: item.title.replace(/ — reviewed \d{4}-\d\d-\d\d$/, ''),
        // Only the short tool label precedes the review. Leave the assessment on Console.
        description: item.description?.match(/^(.{1,120}?) What we like\b/)?.[1],
      }
    })
}
