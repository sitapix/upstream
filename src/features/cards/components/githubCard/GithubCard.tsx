// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuHeader } from '@szhsin/react-menu'
import { VscRepoForked, VscStarFull } from 'react-icons/vsc'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { githubLabels, githubViews, type GithubView } from 'src/features/sources/github'
import { useUserPreferences } from 'src/stores/preferences'
import type { CardPropsType, Repository } from 'src/types'
import { useDashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { GLOBAL_TAG } from '../../api/getGithubRepos'
import { useLazyListLoad } from '../../hooks/useLazyListLoad'
import { CardSettings } from '../CardSettings'
import { SourceMenu, RisingFilter } from '../SourceViews'
import RepoItem from './RepoItem'

const ranking = { label: 'Default order', short: 'Sort', value: 'ranking' }
const stars = { label: 'Total stars', short: 'Stars', value: 'stars_count', icon: <VscStarFull /> }
const forks = { label: 'Forks', value: 'forks_count', icon: <VscRepoForked /> }
const sortOptions = [ranking, stars, forks]

const descriptions: Record<GithubView, string> = {
  discover: 'Popular repositories created in the last 7 and 30 days',
  rising: 'New projects from the past day and week, ranked by stars per hour',
  daily: 'Most starred repositories created in the last 24 hours',
  weekly: 'Most starred repositories created in the last 7 days',
  monthly: 'Most starred repositories created in the last 30 days',
}

const views = githubViews.map((value) => ({
  value,
  label: githubLabels[value],
  description: descriptions[value],
}))

const renderItem = (item: Repository) => <RepoItem item={item} key={item.id} />

export default function GithubCard(props: CardPropsType) {
  const { meta } = props
  const { ref, isVisible } = useLazyListLoad()
  const setCardSettings = useUserPreferences((state) => state.setCardSettings)
  const { github, sources } = useDashboardFeed()
  const { error, isLoading, unavailable, selectedTag, view, sortBy, under1k } = github
  const data = sources.get('github')!.data as Repository[]

  return (
    <Card
      {...props}
      scrollKey={view + selectedTag.value + sortBy + under1k}
      ref={ref}
      titleComponent="GitHub"
      view={
        <>
          <SourceMenu
            kind="view"
            source="GitHub"
            options={views}
            value={view}
            onSelect={(dateRange) => setCardSettings(meta.value, { dateRange })}
          />
          {view !== 'rising' && (
            <SourceMenu
              kind="sort"
              source="GitHub"
              options={view === 'discover' ? sortOptions : [stars, forks]}
              value={view !== 'discover' && sortBy === 'ranking' ? 'stars_count' : sortBy}
              onSelect={(sortBy) => setCardSettings(meta.value, { sortBy })}
            />
          )}
        </>
      }
      toolbar={
        <div className="px-4">
          {view === 'rising' && (
            <RisingFilter
              unit="Stars"
              label="Under 1,000 stars"
              checked={under1k}
              onChange={(under1k) => setCardSettings(meta.value, { under1k })}
            />
          )}
          {(view === 'discover' || view === 'rising') && !!unavailable.length && !error && (
            <p role="status" className="mt-2 text-center text-xs text-text-secondary">
              Couldn’t refresh {unavailable.map((list) => githubLabels[list]).join(', ')}
            </p>
          )}
        </div>
      }
      settingsComponent={
        <CardSettings meta={meta} globalTag={GLOBAL_TAG} language={selectedTag.value}>
          {!!data.length && (
            <MenuHeader>
              {data.length} repositories · {selectedTag.label}
            </MenuHeader>
          )}
        </CardSettings>
      }>
      <ListComponent<Repository>
        items={data}
        limit={data.length}
        error={error}
        source={meta.value}
        sourceLink={meta.link}
        isLoading={!isVisible || isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
