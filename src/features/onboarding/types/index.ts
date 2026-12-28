// Modified by the Upstream project from Hackertab (Apache-2.0).
import { IconType } from 'react-icons/lib'

export type Occupation = {
  title: string
  value: string
  icon: IconType
  sources: string[] | 'all'
  tags: string[] | 'all'
}

export type PresetChoices = { sources: string[]; topics: string[] }
export type SetupDraft = { focus: string; picks: Record<string, PresetChoices> }
