// "Open on click": clicking one thing opens the Details pane by itself, without the board jumping.

import { check, test, type App } from './support/app'

const paneOpen = (app: App): Promise<boolean> => app.js(`!!document.querySelector('.details-pane')`)
/** Where an item is on screen. */
const rectOf = (app: App, id: string): Promise<{ left: number; right: number; top: number }> =>
  app.js(
    `(() => { const r = document.querySelector('[data-item-id="${id}"]').getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top } })()`
  )
const same = (a: { left: number; top: number }, b: { left: number; top: number }): boolean => Math.abs(a.left - b.left) < 1.5 && Math.abs(a.top - b.top) < 1.5

test('clicking one thing opens its details, without the board jumping; clicking empty board closes them', async ({ app }) => {
  await app.newBoard('Plan')
  await app.menuCommand('detailsOnClick')
  await app.toast('Details now open when you click something')
  const width = await app.js<number>(`document.querySelector('.canvas-area').getBoundingClientRect().width`)
  const left = await app.noteAt(-200, 0, 'Left')
  // A note near the right edge, which the pane would cover.
  const right = await app.noteAt(Math.round(width / 2 - 130), 260, 'Right')
  await app.key('Escape', 'Escape')
  await app.settle()
  await check('it’s closed to start with', !(await paneOpen(app)))

  // A click: the pane opens on that note, and nothing on the board moves.
  const before = await rectOf(app, left)
  await app.clickAt(...(await app.itemCentre(left)))
  await app.untilJs(`document.querySelector('.details-title')?.textContent === 'Left'`)
  await app.settle()
  await check('a click on a note opens its details', await paneOpen(app))
  await check('…without the board jumping', same(await rectOf(app, left), before), { before, after: await rectOf(app, left) })

  // A click on empty board: it goes again, and still nothing moves.
  await app.clickAt(...(await app.canvasPoint(0.3, 0.85)))
  await app.untilJs(`!document.querySelector('.details-pane')`)
  await app.settle()
  await check('a click on empty board closes it again', !(await paneOpen(app)))
  await check('…without the board jumping', same(await rectOf(app, left), before), { before, after: await rectOf(app, left) })

  // A drag isn't a click.
  const [x, y] = await app.itemCentre(left)
  await app.drag([
    [x, y],
    [x + 20, y + 10],
    [x + 60, y + 30]
  ])
  await app.settle()
  await check('dragging a note doesn’t open it', !(await paneOpen(app)))

  // A note the pane would cover is moved just into sight.
  await app.key('Escape', 'Escape')
  await app.clickAt(...(await app.itemCentre(right)))
  await app.untilJs(`document.querySelector('.details-title')?.textContent === 'Right'`)
  await app.settle()
  const shown = await rectOf(app, right)
  const edge = await app.js<number>(`document.querySelector('.details-pane').getBoundingClientRect().left`)
  await check('a note the pane would cover is moved into sight', shown.right <= edge, { shown, edge })

  // Arrows have no details: clicking one doesn't open the pane.
  await app.clickAt(...(await app.canvasPoint(0.3, 0.85)))
  await app.untilJs(`!document.querySelector('.details-pane')`)
  await app.tool('a')
  await app.dragBetween(await app.canvasPoint(0.1, 0.12), await app.canvasPoint(0.3, 0.12))
  const arrow = (await app.arrows())[0]?.id ?? ''
  await check('an arrow was drawn', !!arrow)
  await app.key('Escape', 'Escape')
  await app.clickArrow(arrow)
  await app.settle()
  await check('clicking an arrow doesn’t open it', !(await paneOpen(app)))
})

test('opened on purpose, it stays; and the switch turns clicking off', async ({ app }) => {
  await app.newBoard('Plan')
  await app.menuCommand('detailsOnClick')
  const note = await app.noteAt(-200, 0, 'Note')
  await app.key('Escape', 'Escape')

  // ⌘E opens it on purpose: a click on empty board leaves it open.
  await app.menuCommand('details')
  await app.untilJs(`!!document.querySelector('.details-pane')`)
  await app.clickAt(...(await app.canvasPoint(0.3, 0.85)))
  await app.settle()
  await check('opened on purpose, a click on empty board leaves it open', await paneOpen(app))

  // Its switch turns clicking off.
  await app.click(`document.querySelector('.details-on-click input')`)
  await app.menuCommand('details')
  await app.untilJs(`!document.querySelector('.details-pane')`)
  await app.clickAt(...(await app.itemCentre(note)))
  await app.settle()
  await check('with "Open on click" off, a click doesn’t open it', !(await paneOpen(app)))

  // Remembered next time PlanMe starts.
  await app.relaunch()
  await app.untilJs(`document.querySelector('.board-title')?.textContent === 'Plan'`)
  await app.clickAt(...(await app.itemCentre(note)))
  await app.settle()
  await check('…and stays off after a restart', !(await paneOpen(app)))
})
