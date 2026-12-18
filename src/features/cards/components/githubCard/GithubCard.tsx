import { VscRepoForked, VscStarFull } from 'react-icons/vsc'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { githubLabels, githubViews, type GithubView } from 'src/features/sources/github'
import { useUserPreferences } from 'src/stores/preferences'
import type { CardPropsType, Option, Repository } from 'src/types'
import { GLOBAL_TAG, useGetGithubRepos } from '../../api/getGithubRepos'
import { useLazyListLoad } from '../../hooks/useLazyListLoad'
import { CardLanguagePill } from '../CardLanguagePill'
import { CardSettings } from '../CardSettings'
import { SourceViews, RisingFilter } from '../SourceViews'
import RepoItem from './RepoItem'

const ranking = { label: 'Default order', value: 'ranking' }
const stars = { label: 'Total stars', value: 'stars_count', icon: <VscStarFull /> }
const gained = { label: 'Stars gained', value: 'stars_in_range', icon: <VscStarFull /> }
const forks = { label: 'Forks', value: 'forks_count', icon: <VscRepoForked /> }
const sortOptions: Option[] = [ranking, stars, forks]
const trendingOptions: Option[] = [ranking, stars, gained, forks]

const descriptions: Record<GithubView, string> = {
  discover: 'Mix daily, weekly and monthly trends with popular new projects',
  rising: 'Fastest star gains, including projects launched in the last 6 and 48 hours',
  daily: 'Trending today',
  weekly: 'Trending this week',
  monthly: 'Trending this month',
  new: 'Repositories created in the past 30 days with at least 100 stars',
}

const renderItem = (item: Repository) => <RepoItem item={item} key={item.id} />

export default function GithubCard(props: CardPropsType) {
  const { meta } = props
  const { ref, isVisible } = useLazyListLoad()
  const setCardSettings = useUserPreferences((state) => state.setCardSettings)
  const { data, error, isLoading, unavailable, selectedTag, view, sortBy, isTrending, under1k } =
    useGetGithubRepos(isVisible)
  const options = isTrending ? trendingOptions : sortOptions

  return (
    <Card
      {...props}
      scrollKey={view + selectedTag.value + sortBy + under1k}
      ref={ref}
      titleComponent={
        <>
          GitHub{' '}
          <CardLanguagePill
            source={meta.value}
            fallbackTag={GLOBAL_TAG}
            selectedTag={selectedTag}
          />
          {!!data.length && (
            <span className="text-[13px] font-normal tabular-nums text-text-secondary">
              {data.length} repos
            </span>
          )}
        </>
      }
      toolbar={
        <SourceViews
          label="GitHub projects"
          options={githubViews}
          labels={githubLabels}
          descriptions={descriptions}
          value={view}
          onSelect={(dateRange) => setCardSettings(meta.value, { dateRange })}>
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
              Couldn’t refresh{' '}
              {unavailable
                .map((list) => (list === '6h' || list === '48h' ? list : githubLabels[list]))
                .join(', ')}
            </p>
          )}
        </SourceViews>
      }
      settingsComponent={
        <CardSettings
          url={meta.link}
          id={meta.value}
          globalTag={GLOBAL_TAG}
          sortBy={sortBy}
          language={selectedTag.value}
          sortOptions={view === 'rising' ? undefined : options}
        />
      }>
      <ListComponent<Repository>
        items={data}
        limit={data.length}
        error={error}
        sourceLink={meta.link}
        isLoading={isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
