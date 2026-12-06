import { describe, expect, it } from 'vitest'
import { repairItem, repairItems } from './upgrade'

let n = 0
const newId = (): string => `new${++n}`

describe('repairItem', () => {
  it('leaves a complete item exactly as it was (fields it doesn’t know too)', () => {
    const note = { id: 'n', type: 'note', text: 'Hi', x: 1, y: 2, w: 200, h: 200, color: 'pink', status: 'todo', tags: ['art'], future: 'kept' }
    expect(repairItem(note, newId)).toEqual({ item: note, fixed: false })
    const arrow = {
      id: 'a',
      type: 'arrow',
      text: '',
      from: { item: 'n', x: 0, y: 0 },
      to: { item: null, x: 5, y: 5 },
      route: 'curve',
      heads: 'both',
      dashed: true,
      color: 'red',
      width: 3.5,
      bends: [{ x: 1, y: 1 }],
      labelAt: 0.3
    }
    expect(repairItem(arrow, newId)).toEqual({ item: arrow, fixed: false })
  })

  it('fills in each kind’s own fields', () => {
    const fill = (item: object): unknown => repairItem(item, newId).item
    expect(fill({ id: 't', type: 'text' })).toMatchObject({ text: '', color: 'default', fontSize: 20, w: 240, h: 30, x: 0, y: 0 })
    expect(fill({ id: 'b', type: 'box', shape: 'star' })).toMatchObject({ shape: 'rect', fill: 'white', border: 'default', w: 200, h: 120 })
    expect(fill({ id: 's', type: 'section' })).toMatchObject({ color: 'grey', w: 600, h: 400 })
    expect(fill({ id: 'p', type: 'image', src: 'images/a/logo.png' })).toMatchObject({ name: 'logo.png', w: 200, h: 200 })
    expect(fill({ id: 'p', type: 'image' })).toMatchObject({ src: '', name: 'Picture' })
    expect(fill({ type: 'note' })).toMatchObject({ id: expect.stringMatching(/^new/) })
    expect(fill({ id: 'n', type: 'note', w: 5, h: -1 })).toMatchObject({ w: 20, h: 200 })
  })

  it('fixes a to-do list’s lines', () => {
    const { item, fixed } = repairItem(
      { id: 'l', type: 'todo', text: 'Jobs', entries: [{ text: 'One' }, 'two', { id: 'e', text: 'Three', done: true }] },
      newId
    )
    expect(fixed).toBe(true)
    expect(item).toMatchObject({
      color: 'white',
      auto: true,
      entries: [
        { id: expect.stringMatching(/^new/), text: 'One', done: false },
        { id: 'e', text: 'Three', done: true }
      ]
    })
    expect(repairItem({ id: 'l', type: 'todo', text: '' }, newId).item).toMatchObject({ entries: [] })
  })

  it('takes out optional fields of the wrong kind', () => {
    const { item, fixed } = repairItem(
      {
        id: 'n',
        type: 'note',
        text: '',
        x: 0,
        y: 0,
        w: 200,
        h: 200,
        color: 'blue',
        status: 3,
        link: { type: 'tab' },
        tags: ['art', 7],
        details: null,
        locked: 'yes',
        group: {}
      },
      newId
    )
    expect(fixed).toBe(true)
    expect(item).toEqual({ id: 'n', type: 'note', text: '', x: 0, y: 0, w: 200, h: 200, color: 'blue', tags: ['art'] })
  })

  it('fixes arrow ends and looks, but leaves out an arrow missing an end', () => {
    const { item } = repairItem(
      { id: 'a', type: 'arrow', from: { item: 'n' }, to: { x: 4, y: 5, pin: 'top' }, route: 'zigzag', bends: [{ x: 1 }], labelAt: 2 },
      newId
    )
    expect(item).toEqual({
      id: 'a',
      type: 'arrow',
      text: '',
      from: { item: 'n', x: 0, y: 0 },
      to: { item: null, x: 4, y: 5 },
      route: 'straight',
      heads: 'end',
      dashed: false,
      color: 'default',
      width: 2
    })
    expect(repairItem({ id: 'a', type: 'arrow', from: { item: 'n', x: 0, y: 0 } }, newId)).toEqual({ item: null, fixed: true })
  })

  it('leaves out what isn’t an item', () => {
    for (const raw of [null, 'note', 7, [], { id: 'x', type: 'sticker' }, { id: 'x' }]) expect(repairItem(raw, newId).item).toBeNull()
  })
})

describe('repairItems', () => {
  it('counts what it fixed and left out, and gives ids already used new ones', () => {
    const seen = new Set(['taken'])
    const result = repairItems(
      [{ id: 'taken', type: 'note', text: '', x: 0, y: 0, w: 200, h: 200, color: 'yellow' }, { id: 'b', type: 'note' }, 'junk'],
      newId,
      seen
    )
    expect(result.items.map((i) => i.id)).toEqual([expect.stringMatching(/^new/), 'b'])
    expect(result).toMatchObject({ fixed: 2, dropped: 1 })
    expect(seen.has('b')).toBe(true)
  })

  it('treats a missing list as empty, and anything else as one thing left out', () => {
    expect(repairItems(undefined, newId)).toEqual({ items: [], fixed: 0, dropped: 0 })
    expect(repairItems({ not: 'a list' }, newId)).toEqual({ items: [], fixed: 0, dropped: 1 })
  })
})
