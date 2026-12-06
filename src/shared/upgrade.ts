// Checking items read from a board's files (or pasted), so nothing on them can break the board.
// Items saved by an earlier PlanMe are brought up to date quietly. Items with something missing
// or the wrong kind of value (say, written by an assistant that slipped) get the usual value for
// it, and only something that can't be made sense of at all is left out.

import { BOX_SHAPES, DEFAULT_FONT_SIZE, DEFAULT_SIZE, MIN_SIZE, type Item, type Status, type Tag } from './types'

type Raw = Record<string, unknown>

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const isId = (v: unknown): v is string => typeof v === 'string' && v !== ''
const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean'
const isPoint = (v: unknown): boolean => isObject(v) && isNumber(v.x) && isNumber(v.y)
const oneOf =
  (choices: readonly string[]) =>
  (v: unknown): boolean =>
    typeof v === 'string' && choices.includes(v)

const SHAPE_TYPES = ['note', 'text', 'box', 'section', 'todo', 'image']
/** The usual size of a picture whose size is missing. */
const IMAGE_SIZE = { w: 200, h: 200 }

function isLink(v: unknown): boolean {
  if (!isObject(v)) return false
  return (v.type === 'tab' && isId(v.tab)) || (v.type === 'item' && isId(v.item)) || (v.type === 'web' && isString(v.url))
}

const isGroupPart = (v: unknown): boolean => isObject(v) && isId(v.id) && isId(v.copy) && isId(v.member)

/** Brings an item saved by an earlier PlanMe up to date (not counted as a fix). */
function upgrade(item: Raw): Raw {
  // Boxes used to be square-cornered or rounded; now they have a shape.
  if (item.type === 'box' && item.shape === undefined) {
    const { rounded, ...rest } = item
    return { ...rest, shape: rounded ? 'rounded' : 'rect' }
  }
  return item
}

/**
 * Checks one item. Returns it (fixed if it needed it), or null if it can't be shown at all: not
 * an item, an unknown kind, or an arrow without both its ends. Fields it doesn't know are kept.
 */
export function repairItem(raw: unknown, newId: () => string): { item: Item | null; fixed: boolean } {
  if (!isObject(raw)) return { item: null, fixed: true }
  const out = upgrade({ ...raw })
  let fixed = false
  /** A field it must have: the usual value if it's missing or the wrong kind. */
  const need = (key: string, ok: (v: unknown) => boolean, fallback: () => unknown): void => {
    if (!ok(out[key])) {
      out[key] = fallback()
      fixed = true
    }
  }
  /** A field it may have: taken out if it's the wrong kind. */
  const may = (key: string, ok: (v: unknown) => boolean): void => {
    if (key in out && !ok(out[key])) {
      delete out[key]
      fixed = true
    }
  }

  const type = out.type
  const isArrowType = type === 'arrow'
  if (!isArrowType && !(typeof type === 'string' && SHAPE_TYPES.includes(type))) return { item: null, fixed: true }
  need('id', isId, newId)
  need('text', isString, () => '')
  may('locked', isBoolean)
  may('group', isGroupPart)

  if (isArrowType) {
    const end = (key: 'from' | 'to'): boolean => {
      const e = out[key]
      if (!isObject(e)) return false
      const fixedEnd: Raw = { ...e }
      if (!(fixedEnd.item === null || isId(fixedEnd.item))) fixedEnd.item = null
      if (!isNumber(fixedEnd.x)) fixedEnd.x = 0
      if (!isNumber(fixedEnd.y)) fixedEnd.y = 0
      if ('pin' in fixedEnd && !isPoint(fixedEnd.pin)) delete fixedEnd.pin
      if (JSON.stringify(fixedEnd) !== JSON.stringify(e)) fixed = true
      out[key] = fixedEnd
      return true
    }
    if (!end('from') || !end('to')) return { item: null, fixed: true }
    need('route', oneOf(['straight', 'elbow', 'curve']), () => 'straight')
    need('heads', oneOf(['end', 'both', 'none']), () => 'end')
    need('dashed', isBoolean, () => false)
    need('color', isString, () => 'default')
    need(
      'width',
      (v) => isNumber(v) && v > 0,
      () => 2
    )
    if ('bends' in out) {
      const bends = Array.isArray(out.bends) ? out.bends.filter(isPoint) : []
      if (!Array.isArray(out.bends) || bends.length !== out.bends.length) fixed = true
      if (bends.length) out.bends = bends
      else delete out.bends
    }
    may('labelAt', (v) => isNumber(v) && v >= 0 && v <= 1)
    return { item: out as unknown as Item, fixed }
  }

  // Everything else takes up a box on the board.
  const size = type === 'image' ? IMAGE_SIZE : DEFAULT_SIZE[type as keyof typeof DEFAULT_SIZE]
  need('x', isNumber, () => 0)
  need('y', isNumber, () => 0)
  need(
    'w',
    (v) => isNumber(v) && v >= MIN_SIZE,
    () => (isNumber(out.w) && out.w > 0 ? MIN_SIZE : size.w)
  )
  need(
    'h',
    (v) => isNumber(v) && v >= MIN_SIZE,
    () => (isNumber(out.h) && out.h > 0 ? MIN_SIZE : size.h)
  )
  may('status', isId)
  may('statusAt', isNumber)
  may('link', isLink)
  may('details', isString)
  if ('tags' in out) {
    const tags = Array.isArray(out.tags) ? out.tags.filter(isId) : []
    if (!Array.isArray(out.tags) || tags.length !== out.tags.length) fixed = true
    if (tags.length) out.tags = tags
    else delete out.tags
  }

  switch (type) {
    case 'note':
      need('color', isString, () => 'yellow')
      break
    case 'text':
      need('color', isString, () => 'default')
      need(
        'fontSize',
        (v) => isNumber(v) && v > 0,
        () => DEFAULT_FONT_SIZE
      )
      break
    case 'box':
      need('shape', oneOf(BOX_SHAPES), () => 'rect')
      need('fill', isString, () => 'white')
      need('border', isString, () => 'default')
      break
    case 'section':
      need('color', isString, () => 'grey')
      break
    case 'todo': {
      need('color', isString, () => 'white')
      need('auto', isBoolean, () => true)
      const raw = Array.isArray(out.entries) ? out.entries : []
      if (!Array.isArray(out.entries)) fixed = true
      out.entries = raw.filter(isObject).map((e) => {
        const entry = { ...e, id: isId(e.id) ? e.id : newId(), text: isString(e.text) ? e.text : '', done: isBoolean(e.done) ? e.done : false }
        if (entry.id !== e.id || entry.text !== e.text || entry.done !== e.done) fixed = true
        return entry
      })
      if ((out.entries as unknown[]).length !== raw.length) fixed = true
      break
    }
    case 'image':
      need('src', isString, () => '')
      need('name', isId, () => (isString(out.src) && out.src.split('/').pop()) || 'Picture')
      may('sprite', (v) => isObject(v) && isId(v.path))
      break
  }
  return { item: out as unknown as Item, fixed }
}

/** What checking a list of items found. */
export interface ItemRepairs {
  items: Item[]
  /** Items that had something filled in or taken out. */
  fixed: number
  /** Items left out because they couldn't be shown. */
  dropped: number
}

/**
 * Checks a list of items (a tab's, or pasted ones). `seen` holds the ids already used on the
 * board: an item with one of those gets a new id, as ids must be unique across the board.
 */
export function repairItems(raw: unknown, newId: () => string, seen: Set<string> = new Set()): ItemRepairs {
  const result: ItemRepairs = { items: [], fixed: 0, dropped: 0 }
  if (!Array.isArray(raw)) {
    if (raw !== undefined) result.dropped++
    return result
  }
  for (const entry of raw) {
    const { item, fixed } = repairItem(entry, newId)
    if (!item) {
      result.dropped++
      continue
    }
    let checked = item
    if (seen.has(item.id)) checked = { ...item, id: newId() }
    seen.add(checked.id)
    if (fixed || checked !== item) result.fixed++
    result.items.push(checked)
  }
  return result
}

/** A board's statuses, keeping only ones that make sense (null if there are none). */
export function repairStatuses(raw: unknown): Status[] | null {
  if (!Array.isArray(raw)) return null
  const kinds = ['todo', 'doing', 'done', 'other']
  const statuses = raw
    .filter((s): s is Raw => isObject(s) && isId(s.id) && isString(s.name))
    .map((s) => ({ ...s, color: isString(s.color) ? s.color : 'grey', kind: oneOf(kinds)(s.kind) ? s.kind : 'other' }) as Status)
  return statuses.length ? statuses : null
}

/** A board's tags, keeping only ones that make sense. */
export function repairTags(raw: unknown): Tag[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((t): t is Raw => isObject(t) && isId(t.id) && isString(t.name)).map((t) => ({ ...t, color: isString(t.color) ? t.color : 'grey' }) as Tag)
}
