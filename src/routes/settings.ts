import { lazy } from 'react'
import { FiBookmark, FiHash, FiLayers, FiSettings, FiGrid } from 'react-icons/fi'

export const settingsPages = [
  {
    name: 'Topics',
    path: '/settings/topics',
    icon: FiHash,
    Page: lazy(() => import('src/features/settings/components/TopicSettings')),
  },
  {
    name: 'Sources',
    path: '/settings/sources',
    icon: FiLayers,
    Page: lazy(() => import('src/features/settings/components/SourceSettings')),
  },
  {
    name: 'Presets',
    path: '/settings/presets',
    icon: FiGrid,
    Page: lazy(() => import('src/features/onboarding/components/PresetSettings')),
  },
  {
    name: 'Bookmarks',
    path: '/settings/bookmarks',
    icon: FiBookmark,
    Page: lazy(() => import('src/features/settings/components/BookmarkSettings/BookmarkSettings')),
  },
  {
    name: 'General settings',
    path: '/settings/general',
    icon: FiSettings,
    Page: lazy(() => import('src/features/settings/components/GeneralSettings/GeneralSettings')),
  },
]
