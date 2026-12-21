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

One skill, `pitmaster`. It fires when task state is read or changed in a
repository pitmaster tracks — adding tasks with their dependencies, tags and
acceptance criteria, starting one, recording what a run said, accepting it,
overriding a gate with `--force <reason>`, reading the board or the dependency
graph, publishing the log, or judging a pull request's `Task:` trailer.

It is written for an agent rather than for a reader, so it leads with the rules
the tool exists to enforce: task state lives only in pitmaster's own log, so
editing a file to change a task changes nothing and a commit made by hand on
the log branch is refused outright; status is read from the tool, never derived
from plan files or merged pull requests; and pitmaster runs no command and
verifies no result, so a result is recorded because the actor on it observed
it — a criterion naming somebody else's judgment being closed over with
`close --force '<why>'`, where the board shows it, rather than attested. It
says what the `obligation` word on every criterion means and what it does not —
that the definition names a command, never that one ran — and that the warning
an `--attest` on such a criterion earns is correct, unlike the one piece of the
binary's own advice the skill tells an agent to disregard. It says that a board
is a branch, that a copy of a branch can be stale, and that the freshness line
every `status` prints is therefore read before the rows beneath it are
believed — branching on the state it names rather than on its counts, which read
alike where a second `init` has left two boards behind. It carries the exact
invocation of every verb, the schema of every file one reads, the name of every
refusal a gate raises with what to do about each and how far a waiver of it
reaches, and the exit-code contract. For the corners past that it points at
`pitmaster <verb> --help`, which ships in the binary and cannot drift from it.

pitmaster's own [README](https://github.com/jhoblitt/pitmaster#readme) is the
guide for a person, and `docs/design.md` there is the canonical description of
the tool.

## License

Apache-2.0
