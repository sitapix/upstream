// Modified by the Upstream project from Hackertab (Apache-2.0).
import { lazy } from 'react'
import { FaDev, FaFreeCodeCamp, FaMediumM } from 'react-icons/fa'
import { FiCheckSquare, FiLock } from 'react-icons/fi'
import { HiSparkles, HiTicket } from 'react-icons/hi'
import { RiOpenaiFill } from 'react-icons/ri'
import {
  SiAndroid,
  SiApple,
  SiCloudflare,
  SiDocker,
  SiDuckdb,
  SiGithub,
  SiMeta,
  SiNetflix,
  SiProducthunt,
  SiReact,
  SiSentry,
  SiTerraform,
  SiYcombinator,
} from 'react-icons/si'
import HackernoonIcon from 'src/assets/icon_hackernoon.jpeg'
import type { Layout, SelectedCard, SupportedCardType } from 'src/types'

const CombinedFeedCard = lazy(() => import('src/features/cards/components/CombinedFeedCard'))
const ConferencesCard = lazy(
  () => import('src/features/cards/components/conferencesCard/ConferencesCard')
)
const GithubCard = lazy(() => import('src/features/cards/components/githubCard/GithubCard'))
const HackernewsCard = lazy(
  () => import('src/features/cards/components/hackernewsCard/HackernewsCard')
)
const sources: Omit<SupportedCardType, 'type'>[] = [
  {
    value: 'duckdb',
    category: 'company-blogs',
    label: 'DuckDB Blog',
    subtitle: 'SQL and data analysis',
    icon: <SiDuckdb className="text-source-icon" />,
    link: 'https://duckdb.org/news/',
  },
  {
    value: 'schneier',
    category: 'company-blogs',
    label: 'Schneier on Security',
    subtitle: 'Security and privacy analysis',
    icon: <FiLock color="#15A284" />,
    link: 'https://www.schneier.com/',
  },
  {
    value: 'openai',
    category: 'company-blogs',
    label: 'OpenAI News',
    icon: <RiOpenaiFill className="text-source-icon" />,
    link: 'https://openai.com/news/',
  },
  {
    value: 'docker',
    category: 'company-blogs',
    label: 'Docker Blog',
    icon: <SiDocker color="#2496ED" />,
    link: 'https://www.docker.com/blog/',
  },
  {
    value: 'apple',
    category: 'company-blogs',
    label: 'Apple Developer News',
    icon: <SiApple className="text-source-icon" />,
    link: 'https://developer.apple.com/news/',
  },
  {
    value: 'meta',
    category: 'company-blogs',
    label: 'Meta Engineering',
    icon: <SiMeta color="#0866FF" />,
    link: 'https://engineering.fb.com/',
  },
  {
    value: 'netflix',
    category: 'company-blogs',
    label: 'Netflix Tech Blog',
    icon: <SiNetflix color="#E50914" />,
    link: 'https://netflixtechblog.com/',
  },
  {
    value: 'sentry',
    category: 'company-blogs',
    label: 'Sentry Blog',
    icon: <SiSentry className="text-source-icon" />,
    link: 'https://blog.sentry.io/',
  },
  {
    value: 'console',
    category: 'newsletters',
    label: 'Console',
    subtitle: 'Developer tool reviews',
    icon: <FiCheckSquare color="#7299f4" />,
    link: 'https://console.dev/tools',
  },
  {
    value: 'androidweekly',
    category: 'newsletters',
    label: 'Android Weekly',
    icon: <SiAndroid color="#3DDC84" />,
    link: 'https://androidweekly.net/',
  },
  {
    value: 'weeklytf',
    category: 'newsletters',
    label: 'weekly.tf',
    icon: <SiTerraform color="#0EB056" />,
    link: 'https://weekly.tf/',
  },
  {
    value: 'thisweekinreact',
    category: 'newsletters',
    label: 'This Week in React',
    icon: <SiReact color="#61DAFB" />,
    link: 'https://thisweekinreact.com/',
  },
  {
    value: 'cloudflare',
    category: 'company-blogs',
    label: 'Cloudflare Blog',
    icon: <SiCloudflare color="#F38020" />,
    link: 'https://blog.cloudflare.com/',
  },
  {
    value: 'github',
    label: 'GitHub Projects',
    component: GithubCard,
    icon: <SiGithub className="text-source-icon" />,
    link: 'https://github.com/explore',
  },
  {
    value: 'hackernews',
    icon: <SiYcombinator color="#FB6720" />,
    label: 'Hacker News',
    component: HackernewsCard,
    link: 'https://news.ycombinator.com/',
  },
  {
    value: 'conferences',
    icon: <HiTicket color="#4EC8AF" />,
    label: 'Upcoming events',
    component: ConferencesCard,
    link: 'https://confs.tech/',
  },
  {
    value: 'devto',
    icon: <FaDev className="text-source-icon" />,
    label: 'DEV.to',
    link: 'https://dev.to/',
  },
  {
    value: 'producthunt',
    icon: <SiProducthunt color="#D65736" />,
    label: 'Product Hunt',
    link: 'https://producthunt.com/',
  },
  {
    value: 'freecodecamp',
    icon: <FaFreeCodeCamp className="text-source-icon" />,
    label: 'freeCodeCamp',
    link: 'https://www.freecodecamp.org/news/',
  },
  {
    value: 'medium',
    icon: <FaMediumM className="text-source-icon" />,
    label: 'Medium',
    link: 'https://medium.com/',
  },
  {
    value: 'ai',
    icon: <HiSparkles color="#F1D247" />,
    label: 'Combined feed',
    component: CombinedFeedCard,
  },
  {
    value: 'hackernoon',
    label: 'HackerNoon',
    icon: <img alt="hackernoon" src={HackernoonIcon} />,
    link: 'https://hackernoon.com/',
  },
]

const allCards: SupportedCardType[] = sources.map((source) => ({
  ...source,
  type: 'supported',
}))

// 'ai' is the legacy position key for a mixed column, never a publisher.
export const SUPPORTED_CARDS = allCards.filter((card) => card.value !== 'ai')
export const cardsByName = new Map(allCards.map((card) => [card.value, card]))

// Keep unknown sources in saved layouts across releases, but don't count or fetch them.
export function availableCards(
  cards: SelectedCard[],
  custom: SupportedCardType[],
  layout: Layout
): SupportedCardType[] {
  const customByName = new Map(custom.map((feed) => [feed.value, feed]))
  const visible = cards.flatMap(({ name, type }) => {
    if (type === 'rss') return customByName.get(name) ?? []
    if (layout === 'grid' && name === 'ai') return []
    return cardsByName.get(name) ?? []
  })
  return visible.some((card) => card.type === 'rss' || card.value !== 'ai') ? visible : []
}
