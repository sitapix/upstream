// Modified by the Upstream project from Hackertab (Apache-2.0).
import { Component, type ReactNode } from 'react'
import { AiFillBug } from 'react-icons/ai'
import { WiRefresh } from 'react-icons/wi'
import { isChunkLoadError, reloadApp } from 'src/utils/chunkLoadRecovery'

export class AppErrorBoundary extends Component<{ children: ReactNode }> {
  state: { recovery: 'reload' | 'retry' | null } = { recovery: null }

  static getDerivedStateFromError(error: unknown) {
    return { recovery: isChunkLoadError(error) ? 'reload' : 'retry' }
  }

  render() {
    if (!this.state.recovery) return this.props.children
    const needsReload = this.state.recovery === 'reload'
    return (
      <div className="mx-auto flex h-screen max-w-4xl flex-col items-center justify-center text-text-primary">
        <AiFillBug size={64} />
        <p>
          {needsReload
            ? 'This page needs a refresh.'
            : 'Sorry there was a problem loading this page.'}
        </p>
        <p>
          {needsReload
            ? 'A new version may be available. Reload to continue.'
            : 'Please try again. If the problem continues, reload the page.'}
        </p>
        <button
          className="inline-flex cursor-pointer items-center rounded-2xl border border-card-border bg-card-bg px-4 py-2 text-text-primary"
          onClick={needsReload ? reloadApp : () => this.setState({ recovery: null })}>
          <WiRefresh size={32} className="align-middle" />{' '}
          {needsReload ? 'Reload app' : 'Try again'}
        </button>
      </div>
    )
  }
}
