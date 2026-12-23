import { expect, mock, test } from 'claude-code/testing'

import { cellRows, flood, percent, scaleFor, scaled, shown, toSnapshot } from './board.ts'
import { readDocument } from './yaml.ts'

// What `pitmaster status --output yaml` writes for a small board: five tasks in
// two groups and one with no tag, in every state a list is drawn for.
const BOARD = `tasks:
  - id: A-1
    title: the first thing
    state: done
    tags:
      unit: A
    forced: true
    forced_over:
      - unclaimed
    defined: true
  - id: A-2
    title: 'a title: with a colon'
    state: in_progress
    tags:
      unit: A
    claimant: worker-7
    defined: true
  - id: B-1
    title: "override \\u202E reversed"
    state: blocked
    tags:
      unit: B
    blocked_on:
      - A-2
    defined: true
  - id: B-2
    title: |-
      two
      lines
    state: shipped
    tags:
      unit: B
    claimant: worker-9
    defined: true
  - id: Z-1
    title: no tag on this one
    state: ready
    defined: true
totals:
  tasks: 5
  unadded: 0
  draft: 0
  blocked: 1
  ready: 1
  in_progress: 1
  shipped: 1
  done: 1
  forced: 1
freshness:
  events: 12
  origin:
    state: ahead
    local: 2494a208fdb5848f03001b0201af323ef1d63471
    last_heard: 0000a208fdb5848f03001b0201af323ef1d63471
    unpublished: 3
    untaken: 0
  sync:
    shipments: 2
    last_at: 9
    last: ''
`

const PANE = {
  plugin: 'pitmaster',
  component: 'Pane',
  requestId: 'pitmaster-board',
  props: {
    title: 'pitmaster',
    isFocused: false,
    bodyColumns: 48,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

// The command as a person's Enter at a wide terminal raises it.
const TYPED = {
  command: 'pitmaster-board',
  args: '',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: true, columns: 160 },
} as const

const plain = (doc: unknown): unknown =>
  doc instanceof Map
    ? Object.fromEntries([...doc].map(([key, value]) => [key, plain(value)]))
    : Array.isArray(doc)
      ? doc.map(plain)
      : doc

test('the reader takes each form pitmaster writes a string in', async () => {
  const doc = readDocument(
    [
      'plain: a plain value',
      "single: 'it''s # not a comment'",
      'double: "tab\\there \\e[31m \\u202E \\U0001F389 \\x41"',
      'strip: |-',
      '  first',
      '',
      '    indented',
      'clip: |',
      '  kept',
      '',
      'keep: |+',
      '  kept',
      '',
      'hinted: |2-',
      '    two spaces lead',
      'binary: !!binary aGk=',
      '"quoted: key": yes',
      `? ${'k'.repeat(140)}`,
      ': under a long key',
      "? 'a quoted long key'",
      ': |-',
      '  a block under it',
      'empty: ""',
      'none:',
      'nothing: null',
      'list: []',
      'map: {}',
      'items:',
      '- at the key’s own indent',
      '- second',
    ].join('\n'),
  )

  expect(plain(doc)).toEqual({
    plain: 'a plain value',
    single: "it's # not a comment",
    double: 'tab\there \x1b[31m \u202e 🎉 A',
    strip: 'first\n\n  indented',
    clip: 'kept\n',
    keep: 'kept\n\n',
    hinted: '  two spaces lead',
    binary: '!!binary aGk=',
    'quoted: key': 'yes',
    ['k'.repeat(140)]: 'under a long key',
    'a quoted long key': 'a block under it',
    empty: '',
    none: null,
    nothing: null,
    list: [],
    map: {},
    items: ['at the key’s own indent', 'second'],
  })
})

test('the reader refuses what pitmaster does not write, by line', async () => {
  const refused: [string, RegExp][] = [
    ['a: [1, 2]', /line 1: a flow collection/],
    ['a: {b: c}', /line 1: a flow collection/],
    ['a: >-\n  folded', /line 1: a folded block/],
    ['a: &x 1', /line 1: an anchor/],
    ['a: *x', /line 1: an anchor/],
    ['? [a]\n: b', /line 1: a flow collection/],
    ['?\n  a: b\n: c', /line 1: a key that is not a scalar/],
    ['? a\nb: c', /line 1: the key "a" with no value under it/],
    ['? a\n: b\n? a\n: c', /line 3: the key "a" a second time/],
    ['a: 1\na: 2', /line 2: the key "a" a second time/],
    ['a: "no end', /line 1: a quoted string that does not end/],
    ['a: "bad \\q"', /line 1: an escape/],
    ['a: 1\n  b: 2', /line 2: a line indented further/],
    ['a:\n  just text', /line 2: a line that is not a key/],
    ['a: 1\n...\nb: 2', /line 3: a line after the document ended/],
  ]
  for (const [source, why] of refused) {
    expect(() => readDocument(source), source).toThrow(why)
  }
})

test('the snapshot groups the tasks and keeps what a list needs', async () => {
  const board = toSnapshot(readDocument(BOARD), 'unit')

  expect(board.totals).toEqual({
    tasks: 5,
    done: 1,
    shipped: 1,
    inProgress: 1,
    ready: 1,
    blocked: 1,
    draft: 0,
    unadded: 0,
    removed: 0,
  })
  expect(board.groups).toEqual([
    { name: '(untagged)', counts: [0, 0, 0, 1, 0, 0, 0, 0] },
    { name: 'A', counts: [1, 0, 1, 0, 0, 0, 0, 0] },
    { name: 'B', counts: [0, 1, 0, 0, 1, 0, 0, 0] },
  ])
  expect(board.inProgress).toEqual([{ id: 'A-2', title: 'a title: with a colon', who: 'worker-7', waits: '' }])
  expect(board.blocked[0]?.waits).toBe('A-2')
  expect(board.origin).toBe('as this copy last heard, 3 events unpublished: push publishes them')
  expect(board.sync).toBe('2 shipments, the last at event 9 of 12')
})

test('a title is shown with nothing a terminal acts on', async () => {
  const board = toSnapshot(readDocument(BOARD), 'unit')

  expect(board.blocked[0]?.title).toBe('override \\u202e reversed')
  expect(board.shipped[0]?.title).toBe('two\\nlines')
  expect(shown('a\x1b[31mb\u00a0c\u200bd\x7f🎉\u{e0001}')).toBe('a\\x1b[31mb\\u00a0c\\u200bd\\x7f🎉\\U000e0001')
})

test('shown text is cut at its bound, never inside an escape', async () => {
  expect(shown('x'.repeat(160))).toBe('x'.repeat(160))
  expect(shown('x'.repeat(200))).toBe(`${'x'.repeat(159)}…`)
  expect(shown('🎉'.repeat(200), 10)).toBe(`${'🎉'.repeat(9)}…`)
  expect(shown('ab\n\n\n\n', 10)).toBe('ab\\n\\n\\n\\n')
  expect(shown('abc\n\n\n\n', 10)).toBe('abc\\n\\n\\n…')
  expect(shown('\n'.repeat(1_000_000), 10)).toBe('\\n\\n\\n\\n…')
})

test('the origin line is the one pitmaster writes, caveats included', async () => {
  const stands = (state: string, unpublished: number, untaken: number): string =>
    toSnapshot(
      readDocument(
        BOARD.replace('state: ahead', `state: ${state}`)
          .replace('unpublished: 3', `unpublished: ${unpublished}`)
          .replace('untaken: 0', `untaken: ${untaken}`),
      ),
      'unit',
    ).origin

  expect(stands('in_step', 0, 0)).toBe('in step, as this copy last heard')
  expect(stands('behind', 0, 1)).toBe('as this copy last heard, 1 event untaken: pull takes them')
  expect(stands('diverged', 2, 5)).toBe(
    'as this copy last heard, diverged: 2 unpublished and 5 untaken, and nothing merges two logs',
  )
  expect(stands('diverged', 0, 0)).toBe(
    'as this copy last heard, diverged: this copy and origin share no commit, so this is a second board and nothing merges two logs',
  )
  expect(stands('no_remote', 0, 0)).toBe('no origin is configured, so this board has never left this copy')
  expect(stands('unheard', 0, 0)).toBe(
    "nothing heard from origin: push publishes this copy's board, pull takes origin's",
  )
})

test('a long run of blank lines inside a title is kept whole', async () => {
  const doc = readDocument(`title: |-\n  first\n${'\n'.repeat(200_000)}  last\nnext: 1`)

  expect(doc instanceof Map && doc.get('next')).toBe('1')
  expect(doc instanceof Map && String(doc.get('title')).length).toBe(200_010)
})

test('a document that is not a board is refused, not half drawn', async () => {
  expect(() => toSnapshot(readDocument('tasks: []'), 'unit')).toThrow(/totals is not a mapping/)
  expect(() => toSnapshot(readDocument('- a'), 'unit')).toThrow(/the board is not a mapping/)
})

test('a task with no definition, and a state this mod has not heard of, are each a cell', async () => {
  const stands = (state: string) =>
    toSnapshot(readDocument(BOARD.replace('state: ready', `state: ${state}`)), 'unit').groups[0]

  expect(stands('unadded')).toEqual({ name: '(untagged)', counts: [0, 0, 0, 0, 0, 0, 1, 0] })
  expect(stands('parked')).toEqual({ name: '(untagged)', counts: [0, 0, 0, 0, 0, 0, 0, 1] })
})

test('a tag key too long for one line groups the board like any other', async () => {
  const key = `${'k'.repeat(60)}.${'k'.repeat(60)}.${'k'.repeat(60)}/unit`
  const long = BOARD.replace('    tags:\n      unit: A\n    forced', `    tags:\n      ? ${key}\n      : v\n      unit: A\n    forced`)
  const board = toSnapshot(readDocument(long), key)

  expect(board.groups.map(group => group.name)).toEqual(['(untagged)', 'v'])
  expect(toSnapshot(readDocument(long), 'unit').groups.map(group => group.name)).toEqual(['(untagged)', 'A', 'B'])
})

test('a task taken off the board is in no group and is counted apart', async () => {
  const dropped = BOARD.replace('title: no tag on this one\n    state: ready', 'title: no tag on this one\n    state: removed')
    .replace('  tasks: 5', '  tasks: 4')
    .replace('  ready: 1', '  ready: 0')
    .replace('  forced: 1\n', '  forced: 1\n  removed: 1\n')
  const board = toSnapshot(readDocument(dropped), 'unit')

  expect(board.groups.map(group => group.name)).toEqual(['A', 'B'])
  expect(board.ready).toEqual([])
  expect(board.totals.tasks).toBe(4)
  expect(board.totals.removed).toBe(1)
})

test('every group is drawn at one scale, the smallest at which the widest fits its row', async () => {
  const groups = [
    { name: 'CL', counts: [6, 0, 0, 0, 0, 1, 0, 0] },
    { name: 'T', counts: [11, 0, 2, 1, 0, 1, 0, 0] },
    { name: 'V', counts: [48, 0, 2, 8, 5, 10, 0, 0] },
  ]

  expect(scaleFor(groups, 80)).toBe(1)
  expect(scaleFor(groups, 73)).toBe(1)
  expect(scaleFor(groups, 72)).toBe(2)
  expect(scaleFor(groups, 47)).toBe(2)
  expect(scaleFor(groups, 20)).toBe(4)
  expect(scaleFor(groups, 8)).toBe(10)
  expect(scaleFor([], 47)).toBe(1)
})

test('the scale is the first that fits, whatever the board', async () => {
  // A fixed sequence, so a failure names the same board every time.
  let seed = 7
  const next = (below: number): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648

    return seed % below
  }
  for (let board = 0; board < 300; board += 1) {
    const groups = Array.from({ length: 1 + next(6) }, (_, i) => ({
      name: `G${i}`,
      counts: Array.from({ length: 8 }, () => (next(3) === 0 ? next(400) : next(4))),
    }))
    const width = 8 + next(60)
    const length = (counts: number[]): number => counts.reduce((sum, n) => sum + n, 0)
    const fits = (scale: number): boolean => groups.every(group => length(scaled(group.counts, scale)) <= width)
    let first = 1
    while (!fits(first)) {
      first += 1
    }

    expect(scaleFor(groups, width), `board ${board} at ${width} cells`).toBe(first)
  }
})

test('a scaled row keeps its length in step and loses no state', async () => {
  expect(scaled([48, 0, 2, 8, 5, 10, 0, 0], 1)).toEqual([48, 0, 2, 8, 5, 10, 0, 0])
  expect(scaled([48, 0, 2, 8, 5, 10, 0, 0], 2)).toEqual([24, 0, 1, 4, 3, 5, 0, 0])
  expect(scaled([6, 0, 0, 0, 0, 1, 0, 0], 2)).toEqual([3, 0, 0, 0, 0, 1, 0, 0])
  expect(scaled([0, 0, 0, 3, 0, 0, 0, 0], 2)).toEqual([0, 0, 0, 2, 0, 0, 0, 0])
  // Five tasks at three to a cell is two cells, and five states each keep one.
  expect(scaled([1, 0, 1, 1, 1, 1, 0, 0], 3)).toEqual([1, 0, 1, 1, 1, 1, 0, 0])
})

test('the cells wrap at the row and keep their order', async () => {
  expect(cellRows([3, 0, 2, 0, 0, 1, 0], 4)).toEqual([
    [
      { state: 0, cells: 3 },
      { state: 2, cells: 1 },
    ],
    [
      { state: 2, cells: 1 },
      { state: 5, cells: 1 },
    ],
  ])
  expect(cellRows([0, 0, 0, 0, 0, 0, 0], 4)).toEqual([])
})

test('the percentage rounds as pitmaster’s headline does', async () => {
  const totals = { tasks: 285, done: 209, shipped: 0, inProgress: 10, ready: 6, blocked: 6, draft: 54, unadded: 0, removed: 0 }

  expect(percent(totals)).toBe(73)
  expect(percent({ ...totals, tasks: 3, done: 2 })).toBe(67)
  expect(percent({ ...totals, tasks: 200, done: 1 })).toBe(1)
  expect(percent({ ...totals, tasks: 0, done: 0 })).toBe(0)
})

test('the flood bar never rounds a share to nothing or to everything', async () => {
  const totals = { tasks: 285, done: 209, shipped: 0, inProgress: 10, ready: 6, blocked: 6, draft: 54, unadded: 0, removed: 0 }

  expect(flood(totals, 40)).toEqual([29, 0, 11])
  expect(flood({ ...totals, done: 1, shipped: 1 }, 40)).toEqual([1, 1, 38])
  expect(flood({ ...totals, done: 284 }, 40)).toEqual([39, 0, 1])
  expect(flood({ ...totals, done: 285 }, 40)).toEqual([40, 0, 0])
  expect(flood({ ...totals, tasks: 0, done: 0 }, 40)).toEqual([0, 0, 40])
})

const RAN = { exitCode: 0, stdout: BOARD, stderr: '', isStdoutTruncated: false, isStderrTruncated: false }

const UP = [{ id: 'pitmaster-board', title: 'pitmaster', isShown: true, isFocused: false, isPlaced: true }]

test('the pane draws the board the command read, on every surface', async ($, on) => {
  // Nothing sits beneath the plugin: each hook here stands for the engine.
  mock.clock(on)
  const ran: string[][] = []
  on('command.register', () => ({ value: { command: 'pitmaster-board' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => {
    ran.push([...e.argv])

    return { value: RAN }
  })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const answer = await $.command.run(TYPED)

  expect(answer.text).toBe('Board panel opened.')
  expect(ran).toEqual([['pitmaster', 'status', '--output', 'yaml']])

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })

    expect((await ui.find({ type: 'Text', text: /accepted$/ }))?.text).toBe('1 of 5 accepted')
    expect((await ui.find({ type: 'Text', text: /^A / }))?.text).toBe('A          1/2 ')
    expect((await ui.find({ type: 'Text', text: /A-2/ }))?.text).toBe('● A-2')
    expect((await ui.find({ type: 'Text', text: /waits on/ }))?.text).toBe('  waits on A-2')
    expect((await ui.find({ type: 'Text', text: /reversed/ }))?.text).toBe('  override \\u202e reversed')
    await ui.unmount()
  }
})

test('a repository with no board says so in the pane, and the command quotes none of it', async ($, on) => {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'pitmaster-board' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', () => ({
    value: {
      ...RAN,
      exitCode: 3,
      stdout: '',
      stderr: 'pitmaster: the log does not exist: . holds no refs/heads/pitmaster-state: pitmaster init creates it\n',
    },
  }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const answer = await $.command.run(TYPED)

  expect(answer.text).toBe('No board to show: the panel says why.')

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /No board/ }))?.text).toBe('No board to show')
  expect((await ui.find({ type: 'Text', text: /pitmaster init/ }))?.text).toMatch(/holds no refs\/heads\/pitmaster-state/)
  await ui.unmount()
})

test('an open pane reads the board again after a pitmaster command and on the timer', async ($, on) => {
  const clock = mock.clock(on)
  let reads = 0
  let panes = UP
  on('command.register', () => ({ value: { command: 'pitmaster-board' } }))
  on('ui.panes', () => ({ value: panes }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('process.run', () => {
    reads += 1

    return { value: RAN }
  })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()
  expect(reads, 'the read a reload makes for a pane left open').toBe(1)

  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await clock.settle()
  expect(reads, 'a command that is not pitmaster reads nothing').toBe(1)

  await $.tool.call({ tool: 'Bash', command: 'pitmaster start A-2 --actor me' })
  await clock.settle()
  expect(reads).toBe(2)

  await clock.advance(30_000)
  expect(reads, 'the timer reads an open pane again').toBe(3)

  panes = []
  await clock.advance(90_000)
  await $.tool.call({ tool: 'Bash', command: 'pitmaster status' })
  await clock.settle()
  expect(reads, 'a closed pane reads nothing').toBe(3)
})

test('a session that never opens the pane runs nothing', async ($, on) => {
  const clock = mock.clock(on)
  let asked = 0
  let reads = 0
  on('command.register', () => ({ value: { command: 'pitmaster-board' } }))
  on('ui.panes', () => {
    asked += 1

    return { value: [] }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('process.run', () => {
    reads += 1

    return { value: RAN }
  })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()
  await $.tool.call({ tool: 'Bash', command: 'pitmaster status' })
  await clock.advance(120_000)

  expect(asked, 'the one look at the session’s start').toBe(1)
  expect(reads).toBe(0)
})

test('a look that began before a pane was reopened leaves the new timer running', async ($, on) => {
  const clock = mock.clock(on)
  let reads = 0
  let panes: typeof UP = UP
  on('command.register', () => ({ value: { command: 'pitmaster-board' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  // The engine answers late, with the panes as they stood when it was asked.
  on('ui.panes', async () => {
    const asked = panes
    await clock.sleep(10)

    return { value: asked }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', () => {
    reads += 1

    return { value: RAN }
  })

  // Two answers stand between the start and the first read: one to find the
  // pane up, one to find it drawn.
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(20)
  expect(reads, 'the read for a pane left open').toBe(1)

  // The pane closes, and a look that finds it gone is still waiting ...
  panes = []
  await clock.advance(29_990)
  // ... when the person opens it again.
  panes = UP
  await $.command.run(TYPED)
  expect(reads).toBe(2)
  await clock.advance(10)

  await clock.advance(30_010)
  expect(reads, 'the reopened pane is still read on its timer').toBe(3)
})

test('the pane counts the tasks taken off the board under the freshness lines', async ($, on) => {
  mock.clock(on)
  const dropped = BOARD.replace('title: no tag on this one\n    state: ready', 'title: no tag on this one\n    state: removed')
    .replace('  tasks: 5', '  tasks: 4')
    .replace('  ready: 1', '  ready: 0')
    .replace('  forced: 1\n', '  forced: 1\n  removed: 1\n')
  on('command.register', () => ({ value: { command: 'pitmaster-board' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', () => ({ value: { ...RAN, stdout: dropped } }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.command.run(TYPED)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /accepted$/ }))?.text).toBe('1 of 4 accepted')
  expect((await ui.find({ type: 'Text', text: /^removed/ }))?.text).toBe('removed  1 task')
  expect((await ui.find({ type: 'Text', text: /^origin/ }))?.text).toMatch(/^origin {3}as this copy last heard/)
  expect(await ui.find({ type: 'Text', text: /untagged/ })).toBeUndefined()
  await ui.unmount()
})

test('a group wider than its row is drawn to scale, and the pane says which', async ($, on) => {
  mock.clock(on)
  const wide = [
    'tasks:',
    ...Array.from({ length: 70 }, (_, i) => [
      `  - id: A-${i}`,
      `    title: task ${i}`,
      `    state: ${i < 40 ? 'done' : 'draft'}`,
      '    tags:',
      '      unit: A',
      '    defined: true',
    ]).flat(),
    'totals:',
    '  tasks: 70',
    '  unadded: 0',
    '  draft: 30',
    '  blocked: 0',
    '  ready: 0',
    '  in_progress: 0',
    '  shipped: 0',
    '  done: 40',
    '  forced: 0',
    '  removed: 0',
    BOARD.slice(BOARD.indexOf('freshness:')),
  ].join('\n')
  on('command.register', () => ({ value: { command: 'pitmaster-board' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', () => ({ value: { ...RAN, stdout: wide } }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.command.run(TYPED)

  // 48 columns less the name and the tally leave 40 cells, and 70 tasks.
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /^A / }))?.text).toBe('A 40/70 ')
  expect((await ui.find({ type: 'Text', text: /^■+$/ }))?.text).toBe('■'.repeat(20))
  expect((await ui.find({ type: 'Text', text: /^·+$/ }))?.text).toBe('·'.repeat(15))
  expect((await ui.find({ type: 'Text', text: /1 cell/ }))?.text).toBe('1 cell = 2 tasks')
  await ui.unmount()
})
