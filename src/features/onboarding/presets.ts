// Modified by the Upstream project from Hackertab (Apache-2.0).
import {
  FiCloud,
  FiCpu,
  FiDatabase,
  FiGrid,
  FiLayers,
  FiLayout,
  FiServer,
  FiShield,
  FiSliders,
  FiSmartphone,
} from 'react-icons/fi'
import { topics } from 'src/config/topics'
import type { SupportedCardType } from 'src/types'
import type { Occupation } from './types'

const generalSources = ['hackernews', 'github', 'freecodecamp', 'devto', 'sentry']

const OCCUPATIONS: Occupation[] = [
  {
    title: 'General',
    value: 'other',
    icon: FiGrid,
    sources: generalSources,
    tags: ['javascript', 'python', 'go', 'rust', 'webdev', 'mobile'],
  },
  {
    title: 'Frontend',
    value: 'frontend',
    icon: FiLayout,
    sources: ['devto', 'thisweekinreact', 'github', 'freecodecamp', 'sentry'],
    tags: ['frontend', 'javascript', 'typescript', 'css', 'react', 'vue.js'],
  },
  {
    title: 'Backend',
    value: 'backend',
    icon: FiServer,
    sources: ['devto', 'github', 'cloudflare', 'freecodecamp', 'sentry'],
    tags: ['backend', 'python', 'go', 'java', 'rust', 'postgresql'],
  },
  {
    title: 'Mobile',
    value: 'mobile',
    icon: FiSmartphone,
    sources: ['devto', 'apple', 'androidweekly', 'github', 'freecodecamp'],
    tags: ['mobile', 'android', 'kotlin', 'ios', 'swift', 'react native', 'flutter'],
  },
  {
    title: 'DevOps',
    value: 'devops',
    icon: FiCloud,
    sources: ['devto', 'docker', 'sentry', 'weeklytf', 'github'],
    tags: ['devops', 'kubernetes', 'docker', 'terraform', 'ci/cd', 'bash'],
  },
  {
    title: 'Data',
    value: 'data',
    icon: FiDatabase,
    sources: ['duckdb', 'devto', 'github', 'freecodecamp', 'hackernews'],
    tags: ['data science', 'sql', 'python', 'r', 'data engineering', 'postgresql'],
  },
  {
    title: 'Security',
    value: 'security',
    icon: FiShield,
    sources: ['devto', 'schneier', 'github', 'cloudflare', 'freecodecamp'],
    tags: ['security', 'privacy', 'appsec', 'xss'],
  },
  {
    title: 'AI & ML',
    value: 'ai',
    icon: FiCpu,
    sources: ['devto', 'openai', 'github', 'hackernews', 'freecodecamp'],
    tags: ['artificial intelligence', 'machine learning', 'python', 'tensorflow'],
  },
  {
    title: 'Custom',
    value: 'custom',
    icon: FiSliders,
    sources: 'all',
    tags: [],
  },
  {
    title: 'Everything',
    icon: FiLayers,
    value: 'fullstack',
    sources: 'all',
    tags: 'all',
  },
]

export function createPresets(catalog: SupportedCardType[]) {
  const byName = new Map(catalog.map((source) => [source.value, source]))
  const byTopic = new Map(topics.map((topic) => [topic.value, topic]))
  return OCCUPATIONS.map(({ sources, tags, ...role }) => {
    const names = sources === 'all' ? generalSources : sources
    const ordered = new Set(names)
    if (sources === 'all') {
      for (const name of byName.keys()) ordered.add(name)
    }

    const selectedTags = tags === 'all' ? topics : tags.flatMap((value) => byTopic.get(value) ?? [])

    return {
      ...role,
      sources: [...ordered].flatMap((name) => byName.get(name) ?? []),
      tags: selectedTags,
      language: tags === 'all' || role.value === 'other' ? undefined : tags[0],
    }
  })
}

type Preset = ReturnType<typeof createPresets>[number]

export function presetChoices(preset: Preset) {
  return {
    sources: preset.value === 'custom' ? [] : preset.sources.map((source) => source.value),
    topics: preset.tags.map((tag) => tag.value),
  }
}

export function selectedOptions<T extends { value: string }>(options: T[], values: string[]) {
  const byValue = new Map(options.map((item) => [item.value, item]))
  return [...new Set(values)].flatMap((value) => byValue.get(value) ?? [])
}
