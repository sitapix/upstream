import { lazy } from 'react'
import { FaDev, FaFreeCodeCamp, FaMediumM } from 'react-icons/fa'
import { HiSparkles, HiTicket } from 'react-icons/hi'
import { MdRocketLaunch } from 'react-icons/md'
import { RiOpenaiFill } from 'react-icons/ri'
import {
  SiAndroid,
  SiApple,
  SiCloudflare,
  SiDatadog,
  SiDocker,
  SiGithub,
  SiKickstarter,
  SiMeta,
  SiNetflix,
  SiProducthunt,
  SiReact,
  SiSentry,
  SiTerraform,
  SiYcombinator,
} from 'react-icons/si'
import HackernoonIcon from 'src/assets/icon_hackernoon.jpeg'
import HashNodeIcon from 'src/assets/icon_hashnode.png'
import LobstersIcon from 'src/assets/icon_lobsters.png'
import type { Layout, SelectedCard, SupportedCardType } from 'src/types'

const CombinedFeedCard = lazy(() => import('src/features/cards/components/CombinedFeedCard'))
const ConferencesCard = lazy(
  () => import('src/features/cards/components/conferencesCard/ConferencesCard')
)
const GithubCard = lazy(() => import('src/features/cards/components/githubCard/GithubCard'))
const HackernewsCard = lazy(
  () => import('src/features/cards/components/hackernewsCard/HackernewsCard')
)
const KickstarterCard = lazy(() => import('src/features/cards/components/KickstarterCard'))

export const SUPPORTED_CARDS: SupportedCardType[] = [
  {
    value: 'openai',
    category: 'company-blogs',
    label: 'OpenAI News',
    icon: <RiOpenaiFill className="text-source-icon" />,
    link: 'https://openai.com/news/',
    type: 'supported',
  },
  {
    value: 'docker',
    category: 'company-blogs',
    label: 'Docker Blog',
    icon: <SiDocker color="#2496ED" />,
    link: 'https://www.docker.com/blog/',
    type: 'supported',
  },
  {
    value: 'apple',
    category: 'company-blogs',
    label: 'Apple Developer News',
    icon: <SiApple className="text-source-icon" />,
    link: 'https://developer.apple.com/news/',
    type: 'supported',
  },
  {
    value: 'datadog',
    category: 'company-blogs',
    label: 'Datadog Blog',
    icon: <SiDatadog color="#632CA6" />,
    link: 'https://www.datadoghq.com/blog/',
    type: 'supported',
  },
  {
    value: 'meta',
    category: 'company-blogs',
    label: 'Meta Engineering',
    icon: <SiMeta color="#0866FF" />,
    link: 'https://engineering.fb.com/',
    type: 'supported',
  },
  {
    value: 'logrocket',
    category: 'company-blogs',
    label: 'LogRocket Blog',
    icon: <MdRocketLaunch className="text-source-icon" />,
    link: 'https://blog.logrocket.com/',
    type: 'supported',
  },
  {
    value: 'netflix',
    category: 'company-blogs',
    label: 'Netflix Tech Blog',
    icon: <SiNetflix color="#E50914" />,
    link: 'https://netflixtechblog.com/',
    type: 'supported',
  },
  {
    value: 'sentry',
    category: 'company-blogs',
    label: 'Sentry Blog',
    icon: <SiSentry className="text-source-icon" />,
    link: 'https://blog.sentry.io/',
    type: 'supported',
  },
  {
    value: 'androidweekly',
    category: 'newsletters',
    label: 'Android Weekly',
    icon: <SiAndroid color="#3DDC84" />,
    link: 'https://androidweekly.net/',
    type: 'supported',
  },
  {
    value: 'weeklytf',
    category: 'newsletters',
    label: 'weekly.tf',
    icon: <SiTerraform color="#0EB056" />,
    link: 'https://weekly.tf/',
    type: 'supported',
  },
  {
    value: 'thisweekinreact',
    category: 'newsletters',
    label: 'This Week In React',
    icon: <SiReact color="#61DAFB" />,
    link: 'https://thisweekinreact.com/',
    type: 'supported',
  },
  {
    value: 'cloudflare',
    category: 'company-blogs',
    label: 'Cloudflare Blog',
    icon: <SiCloudflare color="#F38020" />,
    link: 'https://blog.cloudflare.com/',
    type: 'supported',
  },
  {
    value: 'github',
    label: 'GitHub Projects',
    component: GithubCard,
    icon: <SiGithub className="text-source-icon" />,
    link: 'https://github.com/trending',
    type: 'supported',
  },
  {
    value: 'hackernews',
    icon: <SiYcombinator color="#FB6720" />,
    label: 'Hacker News',
    component: HackernewsCard,
    link: 'https://news.ycombinator.com/',
    type: 'supported',
  },
  {
    value: 'conferences',
    icon: <HiTicket color="#4EC8AF" />,
    label: 'Upcoming events',
    component: ConferencesCard,
    link: 'https://confs.tech/',
    type: 'supported',
  },
  {
    value: 'devto',
    icon: <FaDev className="text-source-icon" />,
    label: 'DevTo',
    link: 'https://dev.to/',
    type: 'supported',
  },
  {
    value: 'kickstarter',
    icon: <SiKickstarter color="#05b77a" />,
    label: 'Kickstarter Tech',
    component: KickstarterCard,
    link: 'https://www.kickstarter.com/discover/categories/technology?sort=popularity&state=live',
    type: 'supported',
  },
  {
    value: 'producthunt',
    icon: <SiProducthunt color="#D65736" />,
    label: 'Product Hunt',
    link: 'https://producthunt.com/',
    type: 'supported',
  },
  {
    value: 'lobsters',
    icon: <img alt="lobsters" src={LobstersIcon} />,
    label: 'Lobsters',
    link: 'https://lobste.rs/',
    type: 'supported',
  },
  {
    value: 'hashnode',
    icon: <img alt="hn" src={HashNodeIcon} />,
    label: 'Hashnode',
    link: 'https://hashnode.com/',
    type: 'supported',
  },
  {
    value: 'freecodecamp',
    icon: <FaFreeCodeCamp className="text-source-icon" />,
    label: 'FreeCodeCamp',
    link: 'https://www.freecodecamp.org/news/',
    type: 'supported',
  },
  {
    value: 'medium',
    icon: <FaMediumM className="text-source-icon" />,
    label: 'Medium',
    link: 'https://medium.com/',
    type: 'supported',
  },
  {
    value: 'ai',
    icon: <HiSparkles color="#F1D247" />,
    label: 'Combined feed',
    component: CombinedFeedCard,
    type: 'supported',
  },
  {
    value: 'hackernoon',
    label: 'Hackernoon',
    icon: <img alt="hackernoon" src={HackernoonIcon} />,
    link: 'https://hackernoon.com/',
    type: 'supported',
  },
]

export const cardsByName = new Map(SUPPORTED_CARDS.map((card) => [card.value, card]))

// Keep unknown sources in saved layouts across releases, but don't count or fetch them.
export function availableCards(cards: SelectedCard[], custom: SupportedCardType[], layout: Layout) {
  const feeds = new Map(custom.map((feed) => [feed.value, feed]))
  return cards.flatMap(({ name, type }) => {
    if (type === 'rss') return feeds.get(name) ?? []
    if (layout === 'grid' && name === 'ai') return []
    return cardsByName.get(name) ?? []
  })
}
