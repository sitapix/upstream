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
  basis: 'sample' | 'age' | TrendingPeriod
}

export type BaseEntry = {
  id: string
  source: string
  url: string
  title: string
  tags: Array<string>
  comments_count: number
  points_count: number
  image_url: string
  published_at: number
  sample?: Gain
  pace?: Pace
  description?: string
}

export type Article = BaseEntry & {
  canonical_url?: string
  creator?: string
}

export type FeedItemData = (Article | Repository) & { rssLabel?: string }

export type TrendingPeriod = 'daily' | 'weekly' | 'monthly'

export type Repository = BaseEntry & {
  technology: string
  stars_count: number
  description: string
  forks_count: number
  stars_in_range?: number
  period?: TrendingPeriod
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
  category?: 'platforms' | 'builds' | 'company-blogs' | 'newsletters'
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
  mobileNavigation?: React.ReactNode
  knob?: React.ReactNode
}

export type CardSettingsType = {
  language?: string
  sortBy?: string
  dateRange?: string
  under1k?: boolean
  hnView?: string
  projectsOnly?: boolean
}

export type Option = {
  label: string
  value: string
  icon?: React.ReactNode
}
