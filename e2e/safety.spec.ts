// A slip in a board's files (say, by an assistant that wrote them) never leaves PlanMe blank or stuck.

import { rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { boardCard, check, readJson, tab, test, type App } from './support/app'

/** Writes a tab file the way the guide asks: to a temporary file, then renamed over the real one. */
async function writeTab(app: App, board: string, index: number, items: unknown[]): Promise<void> {
  const dir = app.boardDir(board)
  const id = (await readJson(path.join(dir, 'board.json'))).tabs[index].id
  const file = path.join(dir, 'tabs', `${id}.json`)
  await writeFile(`${file}.tmp`, JSON.stringify({ format: 1, id, view: { x: 0, y: 0, zoom: 1 }, items }))
  await rename(`${file}.tmp`, file)
}

const safeArea = (app: App): Promise<string> => app.js(`document.querySelector('[data-safe-area] .safe-area-title')?.textContent ?? ''`)

test('a board with slips in its files opens anyway, fixed, and says what was fixed', async ({ app }) => {
  await app.newBoard('Plan')
  await app.goToBoards()
  // What blanked a real board: a picture written without its words. Plus a note with no colour or size.
  await writeTab(app, 'Plan', 0, [
    { id: 'logo', type: 'image', x: -300, y: -200, w: 300, h: 100, src: 'images/logo.png', name: 'logo.png' },
    { id: 'n1', type: 'note', text: 'No colour', x: 100, y: 0 },
    { id: 'n2', type: 'note', text: 'Fine', x: -300, y: 0, w: 200, h: 200, color: 'pink' }
  ])
  await app.click(boardCard('Plan'))
  await app.untilJs(`document.querySelectorAll('[data-item-id]').length === 3`)
  await check('all three items show', (await app.items()).length === 3, await app.items())
  const message = await app.toast('needed fixing to open it')
  await check('a message says what was fixed', message.includes('“Overview”: 2 items had something missing, which was filled in'), message)
  await check('no trouble message', (await safeArea(app)) === '')
  const note = (await app.items()).find((i) => i.text === 'No colour')
  await check('the note got the usual colour and size', !!note?.classes.includes('note-yellow') && note.w === 200 && note.h === 200, note)
})

test('if a tab still can’t be drawn, it says so, the rest keeps working, and PlanMe doesn’t reopen into it', async ({ app }) => {
  await app.newBoard('Plan')
  await app.noteAt(0, 0, 'Safe')
  await app.addTab('Second')
  await app.click(tab('Overview'))
  await app.savedItems('Plan', 0, 1)
  await app.goToBoards()
  const dir = app.boardDir('Plan')
  const file = await readJson(path.join(dir, 'board.json'))

  // Stand in for a slip the checks miss: hand the window a board with an item that can't be drawn.
  const broken = {
    name: 'Plan',
    path: dir,
    doc: {
      tabs: [
        { id: file.tabs[0].id, name: 'Overview', items: [{ id: 'bad', type: 'note', x: 0, y: 0, w: 200, h: 200, color: 'yellow' }] },
        { id: file.tabs[1].id, name: 'Second', items: [] }
      ],
      statuses: file.statuses
    },
    views: {}
  }
  await app.main(({ ipcMain }, board) => {
    ipcMain.removeHandler('boards:open')
    ipcMain.handle('boards:open', () => board)
  }, broken)
  await app.click(boardCard('Plan'))
  await app.untilJs(`!!document.querySelector('[data-safe-area]')`)
  await app.untilJs(`!!document.querySelector('[data-safe-area]')`)
  await check('a message instead of a blank window', (await safeArea(app)) === 'Something in “Overview” couldn’t be shown', await safeArea(app))
  await check('the side panel and tabs still work', await app.js(`!!document.querySelector('.side-panel') && document.querySelectorAll('.tab').length === 2`))

  // Another tab draws as usual; coming back tries again.
  await app.click(tab('Second'))
  await app.untilJs(`!document.querySelector('[data-safe-area]')`)
  await check('another tab shows as usual', (await safeArea(app)) === '' && (await app.activeTab()) === 'Second')
  await app.click(tab('Overview'))
  await app.untilJs(`!!document.querySelector('[data-safe-area]')`)

  // Next time PlanMe starts, it doesn't go straight back into it. (The stand-in above skipped
  // remembering the board as the last one open, so do that here.)
  await app.js(`window.api.setLastBoard(${JSON.stringify(dir)})`)
  await app.relaunch()
  await app.untilJs(`!!document.querySelector('.boards-screen')`)
  const message = await app.toast('didn’t open properly last time')
  await check('it starts on the Boards screen, saying why', message.includes('“Plan” didn’t open properly last time'), message)

  // The board itself is fine (the stand-in is gone), and opens; after that it's reopened as usual.
  await app.click(boardCard('Plan'))
  await app.untilJs(`document.querySelector('.board-title')?.textContent === 'Plan' && document.querySelectorAll('[data-item-id]').length === 1`)
  await app.relaunch()
  await app.untilJs(`document.querySelector('.board-title')?.textContent === 'Plan'`)
  await check('once it has opened properly, it’s reopened next time', !(await app.js(`!!document.querySelector('.boards-screen')`)))
})

test('a board that never finished opening (stuck, or quit) isn’t reopened at the next start', async ({ app }) => {
  await app.newBoard('Plan')
  await app.noteAt(0, 0, 'Hello')
  await app.savedItems('Plan', 0, 1)
  // As if it had never been drawn: PlanMe hung while opening it, and was force quit.
  await app.js(`window.api.boardTrouble(${JSON.stringify(app.boardDir('Plan'))})`)
  await app.crashAndRelaunch()
  await app.untilJs(`!!document.querySelector('.boards-screen')`)
  await check('it starts on the Boards screen', true)
  await app.toast('didn’t open properly last time')
  const settings = await readJson(path.join(app.dirs.userData, 'settings.json'))
  await check('and won’t skip it again unless it goes wrong again', !settings.opening && !settings.lastBoard, settings)
})
