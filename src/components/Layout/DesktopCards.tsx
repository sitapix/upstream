import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { clsx } from 'clsx'
import { MdOutlineDragIndicator } from 'react-icons/md'
import { ArticleCard } from 'src/features/cards/components/ArticleCard'
import { useUserPreferences } from 'src/stores/preferences'
import type { SupportedCardType } from 'src/types'

const SortableItem = ({ card }: { card: SupportedCardType }) => {
  const { attributes, listeners, setNodeRef, isDragging, transform, transition } = useSortable({
    id: card.value,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const Component = card.component || ArticleCard

  return (
    <div ref={setNodeRef} style={style} data-card-wrapper>
      <Component
        meta={card}
        className={clsx(isDragging && 'opacity-60')}
        knob={
          <button
            className="drag-handle icon-control !min-w-6 shrink-0 !cursor-grab touch-none active:!cursor-grabbing"
            {...attributes}
            {...listeners}
            aria-label={`Move ${card.label}`}
            title="Drag to reorder sources">
            <MdOutlineDragIndicator />
          </button>
        }
      />
    </div>
  )
}

export default function DesktopCards({
  sources,
  container,
}: {
  sources: SupportedCardType[]
  container: HTMLDivElement | null
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    // Saved layouts may also contain sources unavailable in this version.
    const { cards, updateCardOrder } = useUserPreferences.getState()
    updateCardOrder(
      cards.findIndex((card) => card.name === active.id),
      cards.findIndex((card) => card.name === over.id)
    )
  }

  return (
    <DndContext
      sensors={sensors}
      autoScroll={{
        canScroll: (element) => element === container,
        threshold: { x: 0.15, y: 0 },
      }}
      onDragEnd={handleDragEnd}>
      <SortableContext
        items={sources.map((card) => card.value)}
        strategy={horizontalListSortingStrategy}>
        {sources.map((card) => (
          <SortableItem key={card.value} card={card} />
        ))}
      </SortableContext>
    </DndContext>
  )
}
