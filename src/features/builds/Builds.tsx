import { useState, type ReactNode } from 'react'
import { FiCheck, FiPlus } from 'react-icons/fi'
import { Button, showToast } from 'src/components/Elements'
import { MobileSourceNavigation } from 'src/components/Elements/MobileSourceNavigation'
import { CardTrack } from 'src/components/Layout/CardsLayout'
import { BUILD_CARDS } from 'src/config/supportedCards'
import { selectedSites } from 'src/features/sources/access'
import { requestSites } from 'src/features/sources/permissions'
import { useIsMobile } from 'src/providers/useIsMobile'
import { useUserPreferences } from 'src/stores/preferences'
import BuildCard from './BuildCard'

function BuildsHeader({ controls }: { controls?: ReactNode }) {
  const cards = useUserPreferences((state) => state.cards)
  const missing = BUILD_CARDS.filter((source) => !cards.some((card) => card.name === source.value))
  const added = !missing.length
  return (
    <div className="flex shrink-0 items-center gap-3 py-3 max-md:px-[var(--page-gutter)]">
      <h1 className="page-title mr-auto">Builds</h1>
      <Button
        className="!rounded-full disabled:!cursor-default disabled:text-text-secondary"
        disabled={added}
        onClick={async () => {
          try {
            await requestSites(selectedSites(missing))
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : 'Could not add these sources.',
              'error'
            )
            return
          }
          const { addCard } = useUserPreferences.getState()
          for (const { value } of missing) addCard(value, 'supported')
          showToast('All five sources are on your dashboard')
        }}>
        {added ? <FiCheck /> : <FiPlus />}
        {added ? 'Added to dashboard' : 'Add all to dashboard'}
      </Button>
      {controls}
    </div>
  )
}

const header = (controls: ReactNode) => <BuildsHeader controls={controls} />

export default function Builds() {
  const mobile = useIsMobile()
  const [selected, setSelected] = useState(BUILD_CARDS[0].value)
  const active = BUILD_CARDS.find((source) => source.value === selected) ?? BUILD_CARDS[0]
  return (
    <main className="flex h-full min-h-0 flex-col md:mx-[var(--page-gutter)]">
      {mobile ? (
        <>
          <BuildsHeader />
          <div className="min-h-0 flex-1">
            <BuildCard
              key={active.value}
              meta={active}
              preview
              mobileNavigation={
                <MobileSourceNavigation
                  sources={BUILD_CARDS}
                  selected={selected}
                  onSelect={setSelected}
                />
              }
            />
          </div>
        </>
      ) : (
        <CardTrack sources={BUILD_CARDS} header={header}>
          {() =>
            BUILD_CARDS.map((card) => (
              <div key={card.value} data-card-wrapper>
                <BuildCard meta={card} preview />
              </div>
            ))
          }
        </CardTrack>
      )}
    </main>
  )
}
