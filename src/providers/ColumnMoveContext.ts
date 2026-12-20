import { createContext } from 'react'

export type ColumnDrag = { pointer: PointerEvent; closeMenu: () => void }

export const ColumnMoveContext = createContext<{
  instructions: string
  start: (index: number, restoreFocus: () => void, drag?: ColumnDrag) => void
} | null>(null)
