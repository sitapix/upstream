import { createContext } from 'react'

export type ColumnDrag = { pointer: PointerEvent; closeMenu?: () => void; onTap?: () => void }

export const ColumnMoveContext = createContext<{
  instructions: string
  sources: readonly { value: string }[]
  start: (index: number, restoreFocus: () => void, drag?: ColumnDrag) => void
} | null>(null)
