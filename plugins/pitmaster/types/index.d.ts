/**
 * One task as a list in the pane shows it. Every string here has been through
 * `shown` (hooks/board.ts): it holds no character a terminal acts on.
 */
export type TaskLine = {
  id: string
  title: string
  /** Who claimed it; empty when nobody has. */
  who: string
  /**
   * What holds it where it is blocked; where it has merged, what waits for its
   * acceptance and what stands before one. Empty where there is nothing to say.
   */
  note: string
}

/**
 * One group of the board: how many of its tasks stand in each state, in the
 * order of `STATES` (hooks/board.ts).
 */
export type GroupRow = { name: string; counts: number[] }

/** The board's own counts, as `status --output yaml` reports them. */
export type Totals = {
  tasks: number
  done: number
  shipped: number
  inProgress: number
  ready: number
  blocked: number
  draft: number
  unadded: number
  /** Tasks taken off the board, which `tasks` does not count. */
  removed: number
}

/**
 * What the pane draws: the board reduced to what fits beside a conversation.
 * A stored one outlives a reload, so a change to these fields, or to the order
 * of `STATES` that a group's counts follow, changes the `shape` tag of the atom
 * that holds it (hooks/register.tsx).
 */
export type Snapshot = {
  groupBy: string
  totals: Totals
  origin: string
  sync: string
  groups: GroupRow[]
  inProgress: TaskLine[]
  shipped: TaskLine[]
  ready: TaskLine[]
  blocked: TaskLine[]
}

export type BoardState =
  | { kind: 'unread' }
  | { kind: 'board'; at: number; board: Snapshot }
  | { kind: 'failed'; at: number; why: string }

declare module 'claude-code' {
  interface PluginState {
    pitmaster: { board: Shaped<BoardState>; groupBy: string }
  }
}
