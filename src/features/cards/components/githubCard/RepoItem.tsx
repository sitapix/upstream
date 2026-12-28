// Modified by the Upstream project from Hackertab (Apache-2.0).
import { memo } from 'react'
import { CardItemWithActions, CardLink } from 'src/components/Elements'
import { useCompactMode } from 'src/stores/preferences'
import type { Repository } from 'src/types'
import { PaceBadge } from '../PaceBadge'
import { ProjectDescription } from '../ProjectDescription'
import { repoDetails, RepoName, RepoStats } from './RepoStats'

function RepoItem({ item }: { item: Repository }): React.JSX.Element {
  const compact = useCompactMode()

  return (
    <CardItemWithActions
      item={item}
      details={repoDetails(item)}
      metadata={<RepoStats item={item} compact={compact} />}>
      <CardLink readId={item.id} link={item.url}>
        <RepoName title={item.title} />
      </CardLink>
      {item.pace && <PaceBadge pace={item.pace} unit="stars" />}
      {!compact && item.description && <ProjectDescription text={item.description} />}
    </CardItemWithActions>
  )
}

export default memo(RepoItem)
