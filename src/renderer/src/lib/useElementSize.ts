import { useLayoutEffect, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'

/** An element's width and height on screen, kept up to date as it resizes. */
export function useElementSize(ref: RefObject<HTMLElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = (): void => {
      const { width, height } = el.getBoundingClientRect()
      setSize((s) => (s.width === width && s.height === height ? s : { width, height }))
    }
    measure()
    // Redrawn before the screen is, so a pane opening beside it (or the window resizing) never
    // shows a frame drawn for the old size.
    const observer = new ResizeObserver(() => flushSync(measure))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return size
}
