import {
  FiCloud,
  FiCpu,
  FiDatabase,
  FiGrid,
  FiLayers,
  FiLayout,
  FiServer,
  FiShield,
  FiSmartphone,
} from 'react-icons/fi'
import { topics } from 'src/config/topics'
import { withKickstarter } from 'src/stores/upgradeSources'
import type { SupportedCardType } from 'src/types'
import type { Occupation } from './types'

const webSources = ['devto', 'github', 'medium', 'hashnode']

const OCCUPATIONS: Occupation[] = [
  {
    title: 'General',
    value: 'other',
    icon: FiGrid,
    sources: ['hackernews', 'github', 'producthunt', 'devto'],
    tags: ['webdev', 'mobile'],
  },
  {
    title: 'Frontend',
    value: 'frontend',
    icon: FiLayout,
    sources: webSources,
    tags: ['frontend', 'javascript', 'typescript', 'css', 'react', 'vue.js', 'angularjs'],
  },
  {
    title: 'Backend',
    value: 'backend',
    icon: FiServer,
    sources: webSources,
    tags: ['backend', 'go', 'php', 'ruby', 'rust', 'r'],
  },
  {
    title: 'Everything',
    icon: FiLayers,
    value: 'fullstack',
    sources: 'all',
    tags: 'all',
  },
  {
    title: 'Mobile',
    value: 'mobile',
    icon: FiSmartphone,
    sources: webSources,
    tags: [
      'mobile',
      'android',
      'kotlin',
      'java',
      'ios',
      'swift',
      'objectivec',
      'react native',
      'flutter',
    ],
  },
  {
    title: 'DevOps',
    value: 'devops',
    icon: FiCloud,
    sources: ['hackernoon', 'github', 'lobsters', 'hackernews'],
    tags: ['devops', 'kubernetes', 'docker', 'bash'],
  },
  {
    title: 'Data',
    value: 'data',
    icon: FiDatabase,
    sources: ['hackernoon', 'github', 'lobsters', 'devto'],
    tags: ['data science', 'python', 'artificial intelligence', 'machine learning'],
  },
  {
    title: 'Security',
    value: 'security',
    icon: FiShield,
    sources: ['hackernoon', 'github', 'lobsters', 'devto'],
    tags: ['security', 'c++', 'bash', 'python'],
  },
  {
    title: 'AI & ML',
    value: 'ai',
    icon: FiCpu,
    sources: ['github', 'hackernoon', 'hackernews', 'devto'],
    tags: ['artificial intelligence', 'machine learning', 'python'],
  },
]

export function createPresets(catalog: SupportedCardType[]) {
  const byName = new Map(catalog.map((source) => [source.value, source]))
  const byTopic = new Map(topics.map((topic) => [topic.value, topic]))
  return OCCUPATIONS.map(({ sources, tags, ...role }) => {
    // Keep the familiar first five columns when expanding to the full catalog.
    const names = sources === 'all' ? webSources : sources
    const defaults = withKickstarter(names.map((name, id) => ({ name, id, type: 'supported' })))
    const ordered = new Set(defaults.map((card) => card.name))
    if (sources === 'all') {
      for (const name of byName.keys()) ordered.add(name)
    }

    const selectedTags = tags === 'all' ? topics : tags.flatMap((value) => byTopic.get(value) ?? [])

    return {
      ...role,
      sources: [...ordered].flatMap((name) => byName.get(name) ?? []),
      tags: selectedTags,
      language: tags === 'all' ? undefined : tags[0],
      summary:
        tags === 'all'
          ? `All ${topics.length} topics`
          : selectedTags.map((tag) => tag.label).join(', '),
    }
  })
}
