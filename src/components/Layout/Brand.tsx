import { name as appName } from 'src/config'

export const Brand = ({ linked = true }: { linked?: boolean }) => {
  const wordmark = (
    <span className="brand">
      <img className="brand-tile" src="/logos/logoVector.svg" width="32" height="32" alt="" />
      <span>{appName}</span>
    </span>
  )

  return linked ? (
    <a href="#/" aria-label={`${appName} home`} className="inline-flex h-11 shrink-0 items-center">
      {wordmark}
    </a>
  ) : (
    wordmark
  )
}

// Move focus without changing the URL fragment used for navigation.
export const SkipLink = () => (
  <a
    className="skip-link"
    href="#content"
    onClick={(event) => {
      event.preventDefault()
      const target = document.getElementById('top') || document.getElementById('content')
      target?.focus()
    }}>
    Skip to content
  </a>
)
