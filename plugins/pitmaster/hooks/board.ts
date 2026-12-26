// Reduces the documents `pitmaster status --output yaml` and `pitmaster next
// --output yaml` write to what the pane draws, and lays that out in cells.
// Nothing here touches the engine, so all of it runs under a test as it runs in
// a session.

import type { GroupRow, Snapshot, TaskLine, Totals } from '../types'
import type { Doc } from './yaml.ts'

/**
 * The states a cell can show, in the order a group's cells are laid: what is
 * accepted first, then what is closest to it. `unadded` is pitmaster's word
 * for a task the log holds with no definition (`statusText`,
 * internal/task/status.go there). The last is this module's own, for any
 * state a later pitmaster adds.
 */
export const STATES = ['done', 'shipped', 'in_progress', 'ready', 'blocked', 'draft', 'unadded', ''] as const

export const DONE = 0
const OTHER = STATES.length - 1

// The state of a task taken off the board. It is work nobody is going to do,
// so pitmaster counts it apart from the rest and puts it in no group
// (`Counts.add` and `View.Removed`, internal/task/status.go there), and so
// does this.
const REMOVED = 'removed'

/** The tag pitmaster groups its own board by when no other is named. */
export const DEFAULT_GROUP = 'unit'

/** What pitmaster's own board calls the group of tasks without the tag. */
const GROUPLESS = '(untagged)'

const LIST_CAP = 40
const GROUP_CAP = 60
const TEXT_CAP = 160

const NAMED: Record<string, string> = {
  '\x07': '\\a',
  '\b': '\\b',
  '\f': '\\f',
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
  '\v': '\\v',
}

// The escape Go's strconv.QuoteRune names a character by. pitmaster's own
// board spells one that way (`escaped`, internal/task/status.go there), so an
// escape reads the same on both.
function escape(c: string): string {
  const named = NAMED[c]
  if (named !== undefined) {
    return named
  }
  const code = c.codePointAt(0) ?? 0xfffd
  const hex = code.toString(16)
  if (code < 0x20 || code === 0x7f) {
    return `\\x${hex.padStart(2, '0')}`
  }

  return code < 0x10000 ? `\\u${hex.padStart(4, '0')}` : `\\U${hex.padStart(8, '0')}`
}

/**
 * Text as a pane may draw it. A title comes out of a log people push to, so
 * every character that is not a letter, mark, number, punctuation, symbol or
 * plain space is written as the escape naming it -- a newline, an escape
 * sequence, a bidi override that would draw the line in an order its text
 * does not have -- and the tail is cut at a bound, never inside an escape.
 */
export function shown(text: string, cap = TEXT_CAP): string {
  // An escape only lengthens, so nothing past the first `cap` characters is
  // ever drawn. Dropping it first bounds the work by the cap, not by what
  // somebody put in the log.
  const head = text.slice(0, cap * 2)
  const pieces = Array.from(head, c => (c !== ' ' && /[\p{C}\p{Z}]/u.test(c) ? escape(c) : c))
  // An escape is drawn a cell per character; anything else is one character.
  const width = (piece: string): number => (piece.length > 1 && piece[0] === '\\' ? piece.length : 1)
  if (head.length === text.length && pieces.reduce((sum, piece) => sum + width(piece), 0) <= cap) {
    return pieces.join('')
  }
  let out = ''
  let room = cap - 1
  for (const piece of pieces) {
    room -= width(piece)
    if (room < 0) {
      break
    }
    out += piece
  }

  return `${out}…`
}

const asMap = (doc: Doc | undefined, what: string): Map<string, Doc> => {
  if (!(doc instanceof Map)) {
    throw new Error(`${what} is not a mapping`)
  }

  return doc
}

const asList = (doc: Doc | undefined, what: string): Doc[] => {
  if (doc === null || doc === undefined) {
    return []
  }
  if (!Array.isArray(doc)) {
    throw new Error(`${what} is not a sequence`)
  }

  return doc
}

const text = (map: Map<string, Doc>, key: string): string => {
  const value = map.get(key)

  return typeof value === 'string' ? value : ''
}

const count = (map: Map<string, Doc>, key: string): number => {
  const value = text(map, key)

  return /^\d{1,12}$/.test(value) ? Number(value) : 0
}

const flag = (map: Map<string, Doc>, key: string): boolean => text(map, key) === 'true'

/** The ids a list names behind the word for them, or nothing where it is empty. */
const named = (word: string, doc: Doc | undefined, what: string): string => {
  const ids = asList(doc, what).filter(id => typeof id === 'string')

  return ids.length === 0 ? '' : `${word} ${shown(ids.join(', '), 80)}`
}

const noted = (...notes: string[]): string => notes.filter(note => note !== '').join(' · ')

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

// The two lines below are the ones pitmaster's own board writes, word for
// word (`originLine` and `syncLine`, internal/task/freshness.go there). The
// wording carries the caveats: what was last heard is not what is, and a
// divergence with nothing to count is two boards, not a board with nothing
// to do.
function originLine(origin: Map<string, Doc>): string {
  const unpublished = count(origin, 'unpublished')
  const untaken = count(origin, 'untaken')
  switch (text(origin, 'state')) {
    case 'no_remote':
      return 'no origin is configured, so this board has never left this copy'
    case 'unheard':
      return "nothing heard from origin: push publishes this copy's board, pull takes origin's"
    case 'in_step':
      return 'in step, as this copy last heard'
    case 'ahead':
      return `as this copy last heard, ${plural(unpublished, 'event', 'events')} unpublished: push publishes them`
    case 'behind':
      return `as this copy last heard, ${plural(untaken, 'event', 'events')} untaken: pull takes them`
    case 'diverged':
      return unpublished === 0 && untaken === 0
        ? 'as this copy last heard, diverged: this copy and origin share no commit, so this is a second board and nothing merges two logs'
        : `as this copy last heard, diverged: ${unpublished} unpublished and ${untaken} untaken, and nothing merges two logs`
    default:
      return shown(text(origin, 'state'), 40) || 'not reported'
  }
}

function syncLine(sync: Map<string, Doc>, events: number): string {
  const shipments = count(sync, 'shipments')

  return shipments === 0
    ? 'no shipment recorded'
    : `${plural(shipments, 'shipment', 'shipments')}, the last at event ${count(sync, 'last_at')} of ${events}`
}

// What holds a blocked task, in the words of pitmaster's own rows. A conflict
// alone blocks a task too, and `blocked_on` is then no key at all.
const holds = (task: Map<string, Doc>): string =>
  noted(
    named('waits on', task.get('blocked_on'), 'what a task waits on'),
    named('conflicts with', task.get('blocked_by_conflict'), 'what a task conflicts with'),
  )

/**
 * What `next` says of each merged task that something waits for, by id and in
 * its order: who waits, and what stands before an acceptance.
 */
function awaited(next: Doc | undefined): Map<string, string> {
  const notes = new Map<string, string>()
  if (next === undefined) {
    return notes
  }
  for (const entry of asList(asMap(next, 'the list of what to start').get('unaccepted'), 'the merged work to accept')) {
    const task = asMap(entry, 'a merged task')
    const withdrawn = task.get('acceptance_withdrawn')
    notes.set(
      text(task, 'id'),
      noted(
        named('waited for by', task.get('waited_for_by'), 'what waits for a merged task'),
        flag(task, 'no_criteria') ? 'no criteria' : '',
        withdrawn instanceof Map
          ? `acceptance withdrawn by ${shown(text(withdrawn, 'actor'), 40)}: ${shown(text(withdrawn, 'reason'), 80)}`
          : '',
      ),
    )
  }

  return notes
}

/**
 * The board as the pane draws it, grouped by the tag `groupBy`: the document
 * `status` writes, and the one `next` writes where there is one. Merged work
 * that `next` names leads its list, so that no cap drops it.
 *
 * It throws on a document that is not a board, so a rendering pitmaster
 * changed under this mod is reported and never half drawn.
 */
export function toSnapshot(doc: Doc, groupBy: string, next?: Doc): Snapshot {
  const root = asMap(doc, 'the board')
  const totals = asMap(root.get('totals'), 'the board’s totals')
  const freshness = asMap(root.get('freshness'), 'the board’s freshness')

  const groups = new Map<string, number[]>()
  const lists: Record<string, TaskLine[]> = { in_progress: [], shipped: [], ready: [], blocked: [] }
  const notes = awaited(next)
  const leading = new Map<string, TaskLine>()
  for (const entry of asList(root.get('tasks'), 'the board’s tasks')) {
    const task = asMap(entry, 'a task')
    const state = text(task, 'state')
    if (state === REMOVED) {
      continue
    }
    const tags = task.get('tags')
    const group = (tags instanceof Map ? text(tags, groupBy) : '') || GROUPLESS
    const counts = groups.get(group) ?? STATES.map(() => 0)
    const slot = (STATES as readonly string[]).indexOf(state)
    counts[slot < 0 ? OTHER : slot]! += 1
    groups.set(group, counts)

    const list = Object.hasOwn(lists, state) ? lists[state]! : undefined
    const id = text(task, 'id')
    const note = state === 'shipped' ? notes.get(id) : undefined
    if (list !== undefined && (list.length < LIST_CAP || note !== undefined)) {
      const line = {
        id: shown(id, 40),
        title: shown(text(task, 'title')),
        who: shown(text(task, 'claimant'), 40),
        note: note ?? holds(task),
      }
      if (note === undefined) {
        list.push(line)
      } else {
        leading.set(id, line)
      }
    }
  }

  const names = [...groups.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const rows: GroupRow[] = names.slice(0, GROUP_CAP).map(name => ({ name: shown(name, 24), counts: groups.get(name)! }))
  const folded = names.slice(GROUP_CAP)
  if (folded.length > 0) {
    const counts = STATES.map((_, slot) => folded.reduce((sum, name) => sum + groups.get(name)![slot]!, 0))
    rows.push({ name: `+${folded.length} more`, counts })
  }

  const board: Totals = {
    tasks: count(totals, 'tasks'),
    done: count(totals, 'done'),
    shipped: count(totals, 'shipped'),
    inProgress: count(totals, 'in_progress'),
    ready: count(totals, 'ready'),
    blocked: count(totals, 'blocked'),
    draft: count(totals, 'draft'),
    unadded: count(totals, 'unadded'),
    removed: count(totals, REMOVED),
  }

  return {
    groupBy: shown(groupBy, 24),
    totals: board,
    origin: originLine(asMap(freshness.get('origin'), 'the board’s origin')),
    sync: syncLine(asMap(freshness.get('sync'), 'the board’s sync'), count(freshness, 'events')),
    groups: rows,
    inProgress: lists.in_progress!,
    shipped: [...[...notes.keys()].flatMap(id => leading.get(id) ?? []), ...lists.shipped!].slice(0, LIST_CAP),
    ready: lists.ready!,
    blocked: lists.blocked!,
  }
}

/**
 * A group's cells where one cell stands for `scale` tasks. A state that has a
 * task keeps a cell, and what gives way is the accepted run, which is the one
 * a reader measures and does not count. The row is as long as the group's
 * tasks make it at that scale, or longer by the cells its states keep where
 * a small group has tasks in several.
 */
export function scaled(counts: readonly number[], scale: number): number[] {
  if (scale <= 1) {
    return [...counts]
  }
  const total = counts.reduce((sum, n) => sum + n, 0)
  const cells = counts.map((n, state) => (state === DONE ? 0 : Math.ceil(n / scale)))
  const open = cells.reduce((sum, n) => sum + n, 0)
  if ((counts[DONE] ?? 0) > 0) {
    cells[DONE] = Math.max(1, Math.ceil(total / scale) - open)
  }

  return cells
}

/**
 * How many tasks one cell stands for: the smallest whole number at which the
 * row of every group fits `perRow` cells, so that the groups are drawn at one
 * scale and compare by length. It is 1 while they all fit, and it moves only
 * when a group outgrows the row.
 */
export function scaleFor(groups: readonly GroupRow[], perRow: number): number {
  const width = Math.max(STATES.length, Math.floor(perRow))
  const length = (counts: readonly number[]): number => counts.reduce((sum, n) => sum + n, 0)
  const fits = (scale: number): boolean => groups.every(group => length(scaled(group.counts, scale)) <= width)
  const widest = Math.max(0, ...groups.map(group => length(group.counts)))
  // No scale under `low` can fit, and at `widest` every state is one cell. A
  // row never grows as its scale does, so the first scale that fits is found
  // by halving, in steps a board's size barely moves.
  let low = Math.max(1, Math.ceil(widest / width))
  let high = Math.max(low, widest)
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (fits(middle)) {
      high = middle
    } else {
      low = middle + 1
    }
  }

  return low
}

/** A run of cells in one state: `state` indexes `STATES`. */
export type Run = { state: number; cells: number }

/**
 * A group's cells in the order of `STATES`, broken into rows of at most
 * `perRow` and each row into its runs of one state.
 */
export function cellRows(counts: readonly number[], perRow: number): Run[][] {
  const width = Math.max(1, Math.floor(perRow))
  const rows: Run[][] = []
  let row: Run[] = []
  let room = width
  counts.forEach((total, state) => {
    let left = total
    while (left > 0) {
      const cells = Math.min(left, room)
      row.push({ state, cells })
      left -= cells
      room -= cells
      if (room === 0) {
        rows.push(row)
        row = []
        room = width
      }
    }
  })
  if (row.length > 0) {
    rows.push(row)
  }

  return rows
}

/**
 * The flood bar's three widths: accepted, merged and unaccepted, and the rest.
 * A share that is not nothing is never drawn as nothing, and one that is not
 * everything is never drawn as everything -- which is this panel's rule, where
 * pitmaster's own bar rounds each band to the nearest glyph.
 */
export function flood(totals: Totals, width: number): [number, number, number] {
  const cells = Math.max(0, Math.floor(width))
  if (totals.tasks <= 0 || cells === 0) {
    return [0, 0, cells]
  }
  const share = (n: number): number => {
    const exact = (Math.min(n, totals.tasks) / totals.tasks) * cells
    if (n > 0 && exact < 1) {
      return 1
    }

    return n < totals.tasks ? Math.min(Math.floor(exact), cells - 1) : cells
  }
  const done = share(totals.done)
  const shipped = Math.min(share(totals.shipped), cells - done)

  return [done, shipped, cells - done - shipped]
}

/** Percent accepted, to the nearest whole, as pitmaster's headline rounds it. */
export function percent(totals: Totals): number {
  const tasks = Math.max(1, totals.tasks)

  return Math.floor((200 * totals.done + tasks) / (2 * tasks))
}
