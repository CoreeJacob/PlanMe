// Which of bold, italic, underline and strikethrough are on where the caret is, while typing (so
// the B, I, U and S buttons can look pressed).

import { useCallback, useEffect, useState } from 'react'
import type { TextStyle } from '@/board/richtext'

/** Bold, italic, underline and strikethrough: their buttons, the browser's command for each, and their keys. */
export const TEXT_STYLES: ReadonlyArray<{ style: TextStyle; name: string; command: string; key: string }> = [
  { style: 'b', name: 'Bold', command: 'bold', key: '⌘B' },
  { style: 'i', name: 'Italic', command: 'italic', key: '⌘I' },
  { style: 'u', name: 'Underline', command: 'underline', key: '⌘U' },
  { style: 's', name: 'Strikethrough', command: 'strikeThrough', key: '⇧⌘X' }
]

const NO_STYLES: Record<TextStyle, boolean> = { b: false, i: false, u: false, s: false }

/** While typing: which styles are on where the caret is (and a way to look again). */
export function useCaretStyles(editing: boolean): [Record<TextStyle, boolean>, () => void] {
  const [styles, setStyles] = useState(NO_STYLES)
  const read = useCallback(() => {
    const next = { ...NO_STYLES }
    for (const { style, command } of TEXT_STYLES) next[style] = document.queryCommandState(command)
    setStyles((s) => (TEXT_STYLES.every(({ style }) => s[style] === next[style]) ? s : next))
  }, [])
  useEffect(() => {
    if (!editing) return
    read()
    // The caret moving, or typing (⌘B with nothing picked changes what comes next, not the selection).
    for (const type of ['selectionchange', 'keyup', 'input']) document.addEventListener(type, read)
    return () => {
      for (const type of ['selectionchange', 'keyup', 'input']) document.removeEventListener(type, read)
    }
  }, [editing, read])
  return [styles, read]
}

