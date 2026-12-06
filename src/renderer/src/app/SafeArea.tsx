// A safety net: if something inside can't be drawn, that part shows a message (with a way out)
// instead of taking the whole window down with it and leaving it blank.

import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  /** What this part of the window is, for the message ("“Overview”", "This panel"). */
  what: string
  /** The bigger message, for the board area or the whole window; else a small one, for a panel. */
  big?: boolean
  /** A class for the message's box, so it takes the place of what it stands in for (a panel's width, say). */
  className?: string
  /** Things to offer besides Try Again, like going back to the Boards screen. */
  actions?: Array<{ label: string; run: () => void }>
  /** Trying again by itself when this changes (another tab, another board). */
  resetKey?: unknown
  /** Told when something goes wrong, after it's caught. */
  onTrouble?: (error: Error) => void
  children: ReactNode
}

interface State {
  error: Error | null
}

export class SafeArea extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`${this.props.what} couldn’t be shown`, error, info.componentStack)
    this.props.onTrouble?.(error)
  }

  componentDidUpdate(before: Props): void {
    if (this.state.error && before.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  private retry = (): void => this.setState({ error: null })

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children
    const { what, big, actions = [], className = '' } = this.props
    return (
      <div className={`safe-area ${big ? 'big' : ''} ${className}`} role="alert" data-safe-area>
        <div className="safe-area-title">{big ? `Something in ${what} couldn’t be shown` : `${what} couldn’t be shown`}</div>
        {big && <p className="safe-area-text">Nothing has been lost: your work is still saved as it was. Try again, or go somewhere else and come back.</p>}
        <p className="safe-area-detail" title="What went wrong, for whoever looks after PlanMe">
          {error.message}
        </p>
        <div className="safe-area-actions">
          {actions.map((a) => (
            <button key={a.label} className="btn" onClick={a.run}>
              {a.label}
            </button>
          ))}
          <button className="btn primary" onClick={this.retry}>
            Try Again
          </button>
        </div>
      </div>
    )
  }
}
