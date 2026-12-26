# pitmaster-claude

Claude Code plugin for [pitmaster](https://github.com/jhoblitt/pitmaster):
tracking task state in a git-backed event log, so a task is done because
somebody accepted it against its acceptance criteria rather than because its
pull requests merged.

[![workflow-lint](https://github.com/jhoblitt/pitmaster-claude/actions/workflows/workflow-lint.yml/badge.svg)](https://github.com/jhoblitt/pitmaster-claude/actions/workflows/workflow-lint.yml)

## Install

```
/plugin marketplace add jhoblitt/pitmaster-claude
/plugin install pitmaster@pitmaster-claude
```

The plugin drives the `pitmaster` binary, which it does not ship: install it
from [jhoblitt/pitmaster](https://github.com/jhoblitt/pitmaster) and put it on
`PATH`.

## What it does

One skill, `pitmaster`, and a side panel that keeps the board in view. The skill
fires when task state is read or changed in a repository pitmaster tracks —
asking what to start next, adding tasks with their dependencies, conflicts,
priorities, tags and acceptance criteria, starting one, recording what a run
said, accepting it, overriding a gate with `--force <reason>`, reading the board
or the dependency graph, publishing the log, or judging a pull request's `Task:`
trailer.

It is written for an agent rather than for a reader, so it leads with the rules
the tool exists to enforce: task state lives only in pitmaster's own log, so
editing a file to change a task changes nothing and a commit made by hand on the
log branch is refused outright; status is read from the tool, never derived from
plan files or merged pull requests; what to start is the first line of
`pitmaster next`, never a choice the agent makes from the board, merged work
`next` names under its list is accepted or reworked before that, and a priority
is the owner's or the plan's to set; and pitmaster runs no command and verifies
no result, so a result is recorded because the actor on it observed it — a
criterion naming somebody else's judgment being closed over with `close --force
'<why>'`, where the board shows it, rather than attested. It says what the
`obligation` word on every criterion means and what it does not — that the
definition names a command, never that one ran — and that the warning an
`--attest` on such a criterion earns is correct. It says how to tell a
repository with no board from a clone that has not taken one, and a log an older
pitmaster cannot read from one that is broken. It says that a board is a branch,
that a copy of a branch can be stale, and that the freshness line every `status`
prints is therefore read before the rows beneath it are believed — branching on
the state it names rather than on its counts, which can read alike where a
second `init` has left two boards behind. It says how several clones write one
board, every write between a `pull` and a `push`, and why one copy that writes
is the sounder setup. It carries the exact invocation of every verb, the schema
of every file one reads, the name of every refusal a gate raises with what to do
about each and how far a waiver of it reaches, and the exit-code contract. For
the corners past that it points at `pitmaster <verb> --help`, which ships in the
binary and cannot drift from it.

pitmaster's own [README](https://github.com/jhoblitt/pitmaster#readme) is the
guide for a person, and `docs/design.md` there is the canonical description of
the tool.

## The board panel

`/pitmaster-board` opens a panel beside the conversation that keeps the board
of the session's repository in view:

- how many tasks are accepted, as a count and a bar, and how many stand in
  each other state;
- where this copy stands against origin and what `sync` last recorded, as
  `status` reports them;
- under each group, a cell per task: `■` accepted, `◆` merged and unaccepted,
  `●` in progress, `○` ready, `×` blocked, `·` draft, `!` for a task the log
  holds with no definition, and `?` for one in a state the panel does not
  know. A group too wide for its row puts every group on one coarser scale,
  a whole number of tasks to the cell that the legend states, so each group
  stays on one line and the groups still compare by length. A state with a
  task in it keeps a cell, which can leave a small group with tasks in
  several states a few cells longer than its size;
- the tasks in progress with who holds each, the ones merged and unaccepted,
  the ones ready, and the ones blocked with what each waits on or conflicts
  with. Merged work that holds something up comes first in its list, with what
  waits for it, whether it has no criteria, and who withdrew an earlier
  acceptance and why, as `pitmaster next` reports them.

Groups are the values of the `unit` tag, as on `status`; `/pitmaster-board
<tag>` groups by another tag, and the panel keeps to that tag for the rest of
the session or until it is given another. A task removed from the board is in
no group, as on `status`, and the panel counts those on a line of their own.

While the panel is drawn the plugin runs `pitmaster status --output yaml` in the
session's directory: when the panel opens or the plugin reloads under it, every
30 seconds, and after a Bash command that names `pitmaster`. So it follows a
board this session changes, and one another session changes under it. Where the
board has merged work nobody has accepted it runs `pitmaster next --output yaml`
too, and a pitmaster too old for that verb has its board drawn without what
`next` would add. It runs no other verb and writes nothing, and a session that
never opens the panel runs no command at all.

A character in a title that a terminal would act on, such as a control
character or one that reorders the line, is drawn as the escape that names it.

## Development

The panel is the hooks module under `plugins/pitmaster/hooks/`.
`claude plugin validate plugins/pitmaster` type-checks it and reports what it
hooks and calls, and `claude plugin test plugins/pitmaster` runs its tests.

## License

Apache-2.0
