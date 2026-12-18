import { memo } from 'react'
import { CardItemWithActions, CardLink } from 'src/components/Elements'
import { useCompactMode } from 'src/stores/preferences'
import type { Repository } from 'src/types'
import { PaceBadge } from '../PaceBadge'
import { ProjectDescription } from '../ProjectDescription'
import { RepoStats } from './RepoStats'

function RepoItem({ item }: { item: Repository }): React.JSX.Element {
  const compact = useCompactMode()

  return (
    <CardItemWithActions item={item} metadata={!compact && <RepoStats item={item} />}>
      <CardLink link={item.url}>{item.title}</CardLink>
      {item.pace && <PaceBadge pace={item.pace} unit="stars" />}
      {!compact && item.description && <ProjectDescription text={item.description} />}
    </CardItemWithActions>
  )
}

export default memo(RepoItem)
