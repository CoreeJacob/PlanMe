import { check, toolbarButton, test } from './support/app'

/** Picks these words in the item being typed in. */
const pick = (words: string): string => `(() => { const walker = document.createTreeWalker(document.activeElement, NodeFilter.SHOW_TEXT); let n
  while ((n = walker.nextNode())) { const k = n.data.indexOf(${JSON.stringify(words)}); if (k >= 0) { getSelection().setBaseAndExtent(n, k, n, k + ${words.length}); return 1 } } return 0 })()`

test('cross an idea out instead of deleting it: it fades back, is saved, and can be uncrossed', async ({ app }) => {
  await app.newBoard('Ideas')
  const a = await app.noteAt(0, 0, 'Double jump')
  const b = await app.noteAt(300, 0, 'Wall run')
  const faded = (id: string): Promise<boolean> => app.js(`getComputedStyle(document.querySelector('.item[data-item-id="${id}"]')).opacity === '0.55'`)

  // With the note selected (not typing), ⇧⌘X crosses out all its words, and it fades back.
  await app.clickAt(...(await app.itemCentre(a)))
  await app.menuCommand('strikethrough')
  let info = await app.item(a)
  await check('⇧⌘X crosses out all the words', info.html === '<s>Double jump</s>', info)
  await check('…and the note fades back', info.classes.includes('is-struck') && (await app.until(() => faded(a))), info)
  await check('…the S button shows as on', await app.js(`${toolbarButton('Strikethrough')}.classList.contains('active')`))
  await check('the other note is untouched', !(await app.item(b)).classes.includes('is-struck') && !(await faded(b)), await app.item(b))
  const saved = await app.savedItems('Ideas', 0, 2, (items) => items.some((i) => i.text === '<s>Double jump</s>'))
  await check('the crossed-out words are saved', !!saved, saved)

  // The S button takes the line off again; undo puts it back.
  await app.click(toolbarButton('Strikethrough'))
  info = await app.item(a)
  await check('S takes the line off', info.html === 'Double jump' && !info.classes.includes('is-struck'), info)
  await app.undo()
  await check('undo puts it back', (await app.item(a)).html === '<s>Double jump</s>', await app.item(a))

  // While typing, it crosses out just the words picked, and the note doesn't fade.
  await app.doubleClickAt(await app.itemCentre(b))
  await app.untilEditing()
  await check('the word is picked', (await app.js<number>(pick('run'))) === 1)
  await app.menuCommand('strikethrough')
  await app.key('Escape', 'Escape')
  info = await app.item(b)
  await check('⇧⌘X while typing crosses out just the words picked', info.html === 'Wall <s>run</s>', info)
  await check('…and the note doesn’t fade', !info.classes.includes('is-struck'), info)

  // Crossing out the rest while typing (from the toolbar) fades it.
  await app.doubleClickAt(await app.itemCentre(b))
  await app.untilEditing()
  await app.js(`document.execCommand('selectAll')`)
  await app.js(`${toolbarButton('Strikethrough')}.click()`)
  await check('…S shows as on for the words picked', await app.js(`${toolbarButton('Strikethrough')}.classList.contains('active')`))
  await app.key('Escape', 'Escape')
  info = await app.item(b)
  await check('all the words crossed out while typing fades it too', info.classes.includes('is-struck') && (await app.until(() => faded(b))), info)
})
