import { IconType } from 'react-icons/lib'

export type Occupation = {
  title: string
  value: string
  icon: IconType
  sources: string[] | 'all'
  tags: string[] | 'all'
}
