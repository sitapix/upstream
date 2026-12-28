import { Privacy } from 'src/components/Elements/Privacy'
import { name } from 'src/config'
import { version } from '../../../package.json'

export const Footer = () => (
  <footer className="mt-6 text-center text-xs text-text-secondary">
    {name} v{version} · <Privacy />
  </footer>
)
