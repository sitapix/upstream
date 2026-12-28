// Modified by the Upstream project from Hackertab (Apache-2.0).
import { topics } from 'src/config/topics'

const LANGUAGE_COLORS: Record<string, string> = {
  python: '#eac364',
  shell: '#8fca79',
  rust: '#e2a384',
  javascript: '#f1e05a',
  cplusplus: '#f34b7d',
  java: '#b07219',
  swift: '#ffac45',
  go: '#00add8',
  kotlin: '#f18e33',
  ruby: '#701516',
  php: '#4f5e95',
  typescript: '#61ade8',
  'objective-c': '#438eff',
  django: '#0c4b33',
  'ruby-on-rails': '#cc0000',
  android: '#30d880',
  flutter: '#67b1f1',
  dart: '#045797',
}

const languageContainsColors: Array<{ match: string; color: string }> = [
  { match: 'node', color: '#5b9853' },
  { match: 'angular', color: '#de0032' },
  { match: 'react', color: '#61dbfb' },
  { match: 'postgres', color: '#346792' },
  { match: 'mongodb', color: '#14aa52' },
  { match: 'vue', color: '#41b884' },
]

const normalizeLanguage = (language: string) =>
  language.toLowerCase().trim().replace(/\+\+/g, 'plusplus').replace(/\s+/g, '-')

const getLanguageColor = (language: string) => {
  const normalized = normalizeLanguage(language)
  return (
    LANGUAGE_COLORS[normalized] ||
    languageContainsColors.find(({ match }) => normalized.includes(match))?.color
  )
}

export function ColoredLanguageItem({ language }: { language: string }) {
  const color = getLanguageColor(language)
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      {color && (
        <span aria-hidden="true" className="size-2 rounded-full" style={{ background: color }} />
      )}
      {language}
    </span>
  )
}

const labels = new Map(topics.map(({ value, label }) => [value, label]))
labels.set('webdev', 'Web dev')
labels.set('artificial intelligence', 'AI')
labels.set('ai', 'AI')

export function tagLabel(tag: string) {
  const name = tag.replaceAll('-', ' ')
  return labels.get(name.toLowerCase()) ?? name.charAt(0).toUpperCase() + name.slice(1)
}
