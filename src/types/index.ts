// Modified by the Upstream project from Hackertab (Apache-2.0).
export type SelectedCard = {
  id: number
  name: string
  type: 'rss' | 'supported'
}

export type Layout = 'grid' | 'cards'
export type Theme = 'dark' | 'light' | 'system'
export type ListingMode = 'normal' | 'compact'

type Gain = { amount: number; hours: number }
export type Pace = Gain & {
  perHour: number
  basis: 'sample' | 'age'
}

export type BaseEntry = {
  id: string
  source: string
  url: string
  title: string
  tags: Array<string>
  comments_count: number
  points_count: number
  published_at: number
  // Presentation metadata is attached to dashboard rows only, never to the query cache.
  relatedIds?: string[]
  topicMatch?: boolean
  sample?: Gain
  pace?: Pace
  description?: string
}

export type Article = BaseEntry & {
  canonical_url?: string
}

export type FeedItemData = (Article | Repository | Conference) & { rssLabel?: string }

export type Repository = BaseEntry & {
  technology: string
  stars_count: number
  description: string
  forks_count: number
}

export type Conference = BaseEntry & {
  start_date: number
  end_date: number
  online: boolean
  city?: string
  country?: string
}

export type SupportedCardType = {
  value: string
  category?: 'platforms' | 'company-blogs' | 'newsletters'
  subtitle?: string
  label: string
  link?: string
  type: 'rss' | 'supported'
  component?: React.FunctionComponent<CardPropsType>
  feedUrl?: string
  icon?: React.ReactNode
}

export type CardPropsType = {
  meta: Omit<SupportedCardType, 'component'>
}

export type CardSettingsType = {
  language?: string
  languageForTopic?: string
  sortBy?: string
  dateRange?: string
  under1k?: boolean
  hnView?: string
  projectsOnly?: boolean
}

export type Option = {
  feedUrl?: string
  label: string
  value: string
  icon?: React.ReactNode
}
