import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { BoardState, Snapshot, TaskLine } from '../types'
import { DEFAULT_GROUP, DONE, STATES, cellRows, flood, percent, scaleFor, scaled, shown, toSnapshot } from './board.ts'
import { readDocument } from './yaml.ts'
import type { Doc } from './yaml.ts'

const PANE = 'pitmaster-board'

// How often an open pane re-reads the board. A board changes under a session
// that ran no pitmaster command -- another session's verb, a pull -- and
// reading it costs a fraction of a second, so the pane looks again by itself.
const POLL_MS = 30_000

// `shape` is the tag Snapshot's own comment (../types) says when to change.
const board = atom({ plugin: 'pitmaster', key: 'board' } as const, { kind: 'unread' }, { shape: 'board-3' })
const groupBy = atom({ plugin: 'pitmaster', key: 'groupBy' } as const, DEFAULT_GROUP)

type State = (typeof STATES)[number]

// One mark and one color per state. The marks differ in shape, so the cells
// read without their colors.
const LOOK = {
  done: { mark: '■', color: 'success', word: 'accepted' },
  shipped: { mark: '◆', color: 'merged', word: 'merged, unaccepted' },
  in_progress: { mark: '●', color: 'warning', word: 'in progress' },
  ready: { mark: '○', color: 'suggestion', word: 'ready' },
  blocked: { mark: '×', color: 'error', word: 'blocked' },
  draft: { mark: '·', color: 'inactive', word: 'draft' },
  unadded: { mark: '!', color: 'error', word: 'no definition' },
  '': { mark: '?', color: 'inactive', word: 'unknown state' },
} as const satisfies Record<State, { mark: string; color: string; word: string }>

const lastLine = (text: string): string => shown(text.trim().split('\n').at(-1) ?? '', 300)

const said = (err: unknown): string => shown(err instanceof Error ? err.message : String(err), 300)

// What `next` writes, which alone says whether anything waits for merged work.
// It is an addition to the board: a pitmaster from before the verb refuses it,
// and the board is drawn without.
async function startable($: EngineInterface): Promise<Doc | undefined> {
  const ran = await $.process.run(['pitmaster', 'next', '--output', 'yaml'], { timeoutMs: 20_000 }).catch(() => undefined)

  return ran === undefined || ran.exitCode !== 0 || ran.isStdoutTruncated ? undefined : readDocument(ran.stdout)
}

async function load($: EngineInterface): Promise<void> {
  const tag = await read($, groupBy)
  const at = await $.clock.now()
  let next: BoardState
  try {
    const ran = await $.process.run(['pitmaster', 'status', '--output', 'yaml'], { timeoutMs: 20_000 })
    if (ran.exitCode !== 0) {
      next = { kind: 'failed', at, why: lastLine(ran.stderr) || `pitmaster status exited ${ran.exitCode}` }
    } else if (ran.isStdoutTruncated) {
      next = { kind: 'failed', at, why: 'the board is larger than this pane reads' }
    } else {
      try {
        const status = readDocument(ran.stdout)
        let snapshot = toSnapshot(status, tag)
        if (snapshot.totals.shipped > 0) {
          snapshot = toSnapshot(status, tag, await startable($))
        }
        next = { kind: 'board', at, board: snapshot }
      } catch (err) {
        next = { kind: 'failed', at, why: `this pane could not read what pitmaster wrote: ${said(err)}` }
      }
    }
  } catch (err) {
    next = { kind: 'failed', at, why: `pitmaster did not run: ${said(err)}` }
  }
  await update($, board, () => next)
}

// One read at a time; a change that lands during a read is read after it.
let reading: Promise<void> | undefined
let isStale = false
let poll: { cancel: () => void } | undefined

function refresh($: EngineInterface): Promise<void> {
  if (reading !== undefined) {
    isStale = true

    return reading
  }
  const run = (async () => {
    // Cleared in the step that finds nothing stale, so no call can mark a
    // run stale after it has stopped looking.
    try {
      do {
        isStale = false
        await load($)
      } while (isStale)
    } finally {
      reading = undefined
    }
  })()
  reading = run

  return run
}

// Reads the board again for a pane that is drawn, and stops the timer for one
// that is gone: a session that has no pane open runs nothing.
async function lookAgain($: EngineInterface): Promise<void> {
  // A pane reopened while this look waits has a timer of its own by the time
  // the answer comes, and that one is not this look's to stop.
  const mine = poll
  try {
    const pane = (await $.ui.panes()).find(one => one.id === PANE)
    if (pane === undefined) {
      if (poll === mine) {
        poll?.cancel()
        poll = undefined
      }
    } else if (pane.isPlaced) {
      await refresh($)
    }
  } catch (err) {
    $.ui.log(`pitmaster board: ${said(err)}`, { to: 'debug' })
  }
}

function watch($: EngineInterface): void {
  poll?.cancel()
  poll = $.clock.every(POLL_MS, () => void lookAgain($))
}

// A reload leaves an open pane up and stops its timer: take both up again.
async function resume($: EngineInterface): Promise<void> {
  try {
    const panes = await $.ui.panes()
    if (panes.some(one => one.id === PANE)) {
      watch($)
      await lookAgain($)
    }
  } catch (err) {
    $.ui.log(`pitmaster board: ${said(err)}`, { to: 'debug' })
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pitmaster-board',
      description: 'Show the pitmaster board of this repository in a side panel',
      argumentHint: '[tag to group by]',
    })
    void resume($)

    return next(e)
  })

  // The answer is fixed words. Why a board could not be read is the pane's to
  // say: that text can quote the log, which other people write, and a
  // command's answer is read by the model as well as the person.
  on('command.run', { command: 'pitmaster-board' }, async ($, e) => {
    const tag = e.args.trim()
    if (tag !== '') {
      await update($, groupBy, () => tag.slice(0, 64))
    }
    const opened = await $.ui.open({ id: PANE, title: 'pitmaster', columns: 56 })
    watch($)
    await refresh($)
    if (!opened.isPlaced) {
      return { text: 'The board panel is open and has no room to draw yet.' }
    }
    const state = await read($, board)
    if (state.kind !== 'board') {
      return { text: 'No board to show: the panel says why.' }
    }

    return { text: 'Board panel opened.' }
  })

  // A pitmaster verb this session runs changes the board: read it again once
  // the call is over. The call itself goes on untouched, also where this fails.
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (poll !== undefined && /\bpitmaster\b/.test(e.command)) {
      void lookAgain($)
    }

    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const state = await read($, board)
    const columns = Math.max(24, Math.floor(e.props.bodyColumns))

    if (state.kind === 'unread') {
      return <Text dimColor>Reading the board…</Text>
    }

    const clock = new Date(state.at)
    const two = (n: number): string => String(n).padStart(2, '0')
    const checked = `checked ${two(clock.getHours())}:${two(clock.getMinutes())}:${two(clock.getSeconds())}`

    if (state.kind === 'failed') {
      return (
        <Box flexDirection="column">
          <Text color="warning">No board to show</Text>
          <Text>{state.why}</Text>
          <Text dimColor>{checked}</Text>
        </Box>
      )
    }

    const snapshot: Snapshot = state.board
    const totals = snapshot.totals
    const [accepted, merged, open] = flood(totals, columns)

    const counted: string[] = []
    const note = (n: number, word: string): void => {
      if (n > 0) {
        counted.push(`${n} ${word}`)
      }
    }
    note(totals.shipped, 'merged and unaccepted')
    note(totals.inProgress, 'in progress')
    note(totals.ready, 'ready')
    note(totals.blocked, 'blocked')
    note(totals.draft, 'draft')
    note(totals.unadded, 'with no definition')

    const length = (text: string): number => Array.from(text).length
    const fit = (text: string, width: number): string => {
      const points = Array.from(text)

      return points.length > width ? `${points.slice(0, Math.max(0, width - 1)).join('')}…` : text
    }

    const tallies = snapshot.groups.map(group => {
      const total = group.counts.reduce((sum, n) => sum + n, 0)

      return `${group.counts[DONE] ?? 0}/${total}`
    })
    const tallyWidth = Math.max(1, ...tallies.map(tally => tally.length))
    // A narrow pane cuts the names short before it leaves a row too few cells
    // to give each state one.
    const nameRoom = Math.max(1, columns - tallyWidth - 2 - STATES.length)
    const nameWidth = Math.min(10, nameRoom, Math.max(1, ...snapshot.groups.map(group => length(group.name))))
    const lead = nameWidth + 1 + tallyWidth + 1
    const perRow = Math.max(STATES.length, columns - lead)
    const scale = scaleFor(snapshot.groups, perRow)

    // The freshness lines, and the count pitmaster's own board adds under them
    // where a task has been taken off it.
    const label = (word: string): string => word.padEnd(totals.removed > 0 ? 9 : 8)

    // The legend names the marks this board uses, not every mark there is.
    const legend = STATES.filter((_, slot) => snapshot.groups.some(group => (group.counts[slot] ?? 0) > 0))
      .map(state => `${LOOK[state].mark} ${LOOK[state].word}`)
      .join('  ')

    const section = (title: string, look: (typeof LOOK)[State], total: number, lines: TaskLine[], aside: (line: TaskLine) => string) =>
      total > 0 && (
        <Box flexDirection="column">
          <Text bold>
            {title} ({total})
          </Text>
          {lines.map(line => {
            const head = `${look.mark} ${line.id}`
            const side = aside(line)
            const beside = columns - length(head) - 2 - (side === '' ? 0 : length(side) + 2)
            // A narrow pane gives the title the line, and what stood beside it the
            // ones under it, whole: why a task is held is not to be cut.
            const isStacked = side !== '' && beside < 24
            const room = Math.max(8, isStacked ? columns - length(head) - 2 : beside)

            return (
              <Box flexDirection="column">
                <Box>
                  <Text color={look.color}>{head}</Text>
                  {side !== '' && !isStacked && <Text dimColor>{`  ${side}`}</Text>}
                  <Text wrap="truncate-end">{`  ${fit(line.title, room)}`}</Text>
                </Box>
                {isStacked && (
                  <Box paddingLeft={4}>
                    <Text dimColor>{side}</Text>
                  </Box>
                )}
              </Box>
            )
          })}
          {total > lines.length && <Text dimColor>{`… and ${total - lines.length} more`}</Text>}
        </Box>
      )

    return (
      <Box flexDirection="column" gap="sm">
        <Box flexDirection="column">
          <Box>
            <Text bold>{`${totals.done} of ${totals.tasks} accepted`}</Text>
            <Text dimColor>{`  ${percent(totals)}%`}</Text>
          </Box>
          <Box mono>
            <Text color="success">{'█'.repeat(accepted)}</Text>
            <Text color="merged">{'▒'.repeat(merged)}</Text>
            <Text color="inactive">{'░'.repeat(open)}</Text>
          </Box>
          {counted.length > 0 && <Text>{counted.join(' · ')}</Text>}
          <Text dimColor>{`${label('origin')}${snapshot.origin}`}</Text>
          <Text dimColor>{`${label('sync')}${snapshot.sync}`}</Text>
          {totals.removed > 0 && (
            <Text dimColor>{`${label('removed')}${totals.removed} ${totals.removed === 1 ? 'task' : 'tasks'}`}</Text>
          )}
        </Box>

        <Box flexDirection="column" mono>
          {snapshot.groups.length === 0 && <Text dimColor>The board holds no task.</Text>}
          {snapshot.groups.map((group, index) =>
            cellRows(scaled(group.counts, scale), perRow).map((row, line) => (
              <Box>
                <Text bold={line === 0}>
                  {line === 0
                    ? `${fit(group.name, nameWidth).padEnd(nameWidth)} ${(tallies[index] ?? '').padStart(tallyWidth)} `
                    : ' '.repeat(lead)}
                </Text>
                {row.map(run => {
                  const look = LOOK[STATES[run.state] ?? '']

                  return <Text color={look.color}>{look.mark.repeat(run.cells)}</Text>
                })}
              </Box>
            )),
          )}
        </Box>

        {section('Merged and unaccepted', LOOK.shipped, totals.shipped, snapshot.shipped, line =>
          [line.who, line.note].filter(said => said !== '').join(' · '),
        )}
        {section('In progress', LOOK.in_progress, totals.inProgress, snapshot.inProgress, line => line.who)}
        {section('Ready', LOOK.ready, totals.ready, snapshot.ready, () => '')}
        {section('Blocked', LOOK.blocked, totals.blocked, snapshot.blocked, line => line.note)}

        <Box flexDirection="column">
          {legend !== '' && <Text dimColor>{legend}</Text>}
          {scale > 1 && <Text dimColor>{`1 cell = ${scale} tasks`}</Text>}
          <Text dimColor>{`${checked} · grouped by ${snapshot.groupBy}`}</Text>
        </Box>
      </Box>
    )
  })
}
