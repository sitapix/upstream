import { memo } from 'react'
import { ProjectDescription } from '../ProjectDescription'
import { PaceBadge } from 'src/features/cards/components/PaceBadge'
import { CardItemWithActions, CardLink } from 'src/components/Elements'

import { RepoStats } from './RepoStats'
import { useUserPreferences } from 'src/stores/preferences'
import { Repository } from 'src/types'

const RepoItem = ({ item }: { item: Repository }) => {
  const compact = useUserPreferences((state) => state.listingMode === 'compact')

  return (
    <CardItemWithActions item={item} metadata={!compact && <RepoStats item={item} />}>
      <CardLink link={item.url}>{item.title}</CardLink>
      {item.pace && <PaceBadge pace={item.pace} unit="stars" />}
      {!compact && item.description && <ProjectDescription text={item.description} />}
    </CardItemWithActions>
  )
}

export default memo(RepoItem)
