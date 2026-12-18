import { memo } from 'react'
import { FiClock, FiUsers } from 'react-icons/fi'
import {
  Card,
  CardItemWithActions,
  CardLink,
  CardMetaItem,
  ClickableItem,
} from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { useHiddenPostIds } from 'src/components/List/usePagedList'
import {
  backersPerDay,
  type Campaign,
  type CampaignView,
  campaignViews,
  day,
  recentGain,
} from 'src/features/sources/kickstarter'
import { useUserPreferences } from 'src/stores/preferences'
import type { CardPropsType } from 'src/types'
import { useGetKickstarter } from '../api/getKickstarter'
import { useLazyListLoad } from '../hooks/useLazyListLoad'
import { CardSettings } from './CardSettings'
import { SourceViews } from './SourceViews'

const labels = {
  trending: 'Trending',
  early: 'Early',
  funded: 'Funding',
  newest: 'Newest',
  ending: 'Ending',
}
const descriptions = {
  trending: 'Daily backer gains or, when unavailable, average per day since launch',
  early:
    'Growing campaigns in their first seven days with 1–500 backers, ranked by daily backer gains',
  funded: 'Most money pledged in US dollars',
  newest: 'Latest launches in these lists',
  ending: 'Soonest campaign deadlines',
}
const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const fullMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const launchDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const average = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })

type CampaignItemProps = { item: Campaign; now: number; view: CampaignView }

function BackerRate({ item, now }: { item: Campaign; now: number }): React.JSX.Element {
  const gain = recentGain(item, now)
  const pace = gain ?? backersPerDay(item, now)
  let rate: string
  let details: string
  if (gain === undefined) {
    rate = average.format(pace) + '/day avg'
    details = 'Average backers per day since launch, counting at least one day'
  } else {
    const change = (gain > 0 ? '+' : '') + gain.toLocaleString()
    rate = change + (item.reportedDay ? ' last day' : ' in 24h')
    details = item.reportedDay
      ? 'Net backers between daily reports through ' + item.reportedDay
      : 'Net backers in the 24 hours ending ' + new Date(item.snapshot!).toLocaleString()
  }
  return (
    <CardMetaItem noWrap title={details} className={pace > 0 ? 'font-medium !text-success' : ''}>
      {rate}
    </CardMetaItem>
  )
}

function fundingDetails(item: Campaign, now: number): string {
  const total = fullMoney.format(item.pledged) + ' pledged'
  if (item.fundingGain === undefined || recentGain(item, now) === undefined) return total
  const period = item.reportedDay ? 'since previous report' : 'in 24h'
  return `${total}. ${fullMoney.format(item.fundingGain)} change ${period}`
}

const CampaignItem = memo(function CampaignItem({ item, now, view }: CampaignItemProps) {
  const compact = useUserPreferences((s) => s.listingMode === 'compact')
  const left = item.deadline - now
  const remaining =
    left > day ? Math.ceil(left / day) + 'd' : Math.max(1, Math.ceil(left / 3600000)) + 'h'
  const launched = launchDate.format(item.published_at)
  const countsAsOf = new Date(item.measuredAt ?? item.seenAt).toLocaleString()
  const funding = fundingDetails(item, now)
  let metric = <BackerRate item={item} now={now} />
  if (view === 'newest') {
    metric = (
      <CardMetaItem noWrap title={new Date(item.published_at).toLocaleString()}>
        Launched {launched}
      </CardMetaItem>
    )
  } else if (view === 'funded' && compact) {
    metric = (
      <CardMetaItem noWrap title={funding}>
        {money.format(item.pledged)} pledged
      </CardMetaItem>
    )
  }
  return (
    <CardItemWithActions
      item={item}
      metadataClassName="mt-1 gap-y-1"
      metadata={
        <>
          {metric}
          <CardMetaItem
            noWrap
            icon={<FiUsers />}
            title={(item.measuredAt ? 'Reported ' : 'Last seen ') + countsAsOf}>
            {item.points_count.toLocaleString()} {item.points_count === 1 ? 'backer' : 'backers'}
          </CardMetaItem>
          <CardMetaItem noWrap icon={<FiClock />} title={new Date(item.deadline).toLocaleString()}>
            {remaining} left
          </CardMetaItem>
        </>
      }>
      <CardLink link={item.url} className="items-start gap-2.5">
        {!compact && item.image_url && (
          <img
            src={item.thumbnail || item.image_url}
            referrerPolicy="no-referrer"
            loading="lazy"
            alt=""
            onError={(e) => {
              e.currentTarget.hidden = true
            }}
            className="mt-0.5 h-12 w-[72px] shrink-0 rounded-md object-cover"
          />
        )}
        <span className="min-w-0 flex-1" title={item.description}>
          <span className="block wrap-anywhere">{item.title}</span>
          {!compact && (
            <span className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] font-normal text-text-secondary">
              <span>{view === 'early' ? 'Launched ' + launched : item.tags[0]}</span>
              <span title={funding}>{money.format(item.pledged)} pledged</span>
            </span>
          )}
        </span>
      </CardLink>
    </CardItemWithActions>
  )
})

export default function KickstarterCard(props: CardPropsType) {
  const { meta } = props
  const { ref, isVisible } = useLazyListLoad()
  const { data, view, isLoading, error, busy, progress, retry, more, loadMore } =
    useGetKickstarter(isVisible)
  const hidden = useHiddenPostIds()
  const count = hidden ? data.filter((item) => !hidden.has(item.id)).length : data.length
  const setCardSettings = useUserPreferences((s) => s.setCardSettings)
  const projects = count === 1 ? 'project' : 'projects'
  const countLabel = count + (hidden ? ' unread' : ' ' + projects)
  const loading = progress ? 'Loading ' + progress : 'Loading campaigns…'
  // New reports arrive independently. Refresh relative labels at minute precision
  // without rerendering every unchanged row for each incoming campaign.
  const now = Math.floor(Date.now() / 60000) * 60000
  return (
    <Card
      ref={ref}
      {...props}
      scrollKey={view}
      toolbar={
        <SourceViews
          label="Kickstarter technology campaigns"
          options={campaignViews}
          labels={labels}
          descriptions={descriptions}
          value={view}
          onSelect={(sortBy) => setCardSettings(meta.value, { sortBy })}>
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-2 px-1 pt-1 text-xs text-text-secondary">
            <span role="status" aria-busy={busy}>
              {busy ? loading : countLabel}
            </span>
            <div className="flex gap-3">
              <ClickableItem
                className="hover:text-accent hover:underline"
                link="https://www.pledgebox.com/tracker-list?category=technology">
                PledgeBox
              </ClickableItem>
              <ClickableItem
                className="hover:text-accent hover:underline"
                link="https://kicksonar.com/live-intel">
                Kicksonar
              </ClickableItem>
            </div>
          </div>
          {retry && !busy && (
            <p
              role="status"
              className="mt-1 text-center text-[13px] font-normal text-text-secondary">
              {count ? 'Refresh incomplete. Showing saved results.' : 'Refresh failed.'}{' '}
              <button type="button" className="cursor-pointer underline" onClick={retry}>
                Retry
              </button>
            </p>
          )}
        </SourceViews>
      }
      settingsComponent={<CardSettings url={meta.link} id={meta.value} />}>
      <ListComponent<Campaign>
        items={data}
        error={error}
        isLoading={isLoading}
        sourceLink={meta.link}
        limit={data.length}
        renderItem={(item) => <CampaignItem key={item.id} item={item} now={now} view={view} />}
      />
      {more && (data.length > 0 || !busy) && (
        <button
          className="pressable m-2 shrink-0 cursor-pointer snap-end rounded-md bg-button-bg p-2 text-sm font-medium enabled:hover:bg-button-bg-hover disabled:opacity-60"
          type="button"
          disabled={busy}
          onClick={loadMore}>
          {busy ? 'Loading campaigns…' : 'Load more campaigns'}
        </button>
      )}
    </Card>
  )
}
