---
name: pitmaster
description: Use when tracking task state with pitmaster — registering a task, claiming one, recording what acceptance checked, marking one done, reading status or the dependency graph, or reconciling a repository's merged pull requests against its task log. Also when a repository holds a pitmaster state branch and a question about task state comes up ("what is in flight", "what can I start", "is X done"), instead of deriving the answer by hand.
---

# pitmaster

A task is not done because its pull requests merged. It is done because
somebody checked its acceptance obligations and said so, and the log records
who and on what.

**Status is never hand-derived.** Every question about task state is answered
by `pitmaster status`, not by reading plan files, counting merged pull
requests, or remembering. Hand-derived state is what this tool exists to
replace: the practice it replaced in rgw-go drifted to 32% compliance over
nine days, and neither of the two records could reconstruct its own totals.

## The model

- **The log is append-only and content-addressed**, on an orphan branch in the
  repository being tracked. Nothing is edited or deleted; a mistake is
  corrected by appending.
- **Status is folded from the log**, in log order, never stored. There is no
  `status` field to disagree with the events.
- **Tasks form a DAG.** A task cannot be claimed until every task it depends
  on has been released. A dependency releases on `merged` or on `done`,
  whichever its declaration names.
- **`done` is explicit.** Merging the last planned pull request does not finish
  a task: follow-up work is often found after the last merge, and inventing a
  new task for it is the bloat this avoids.
- **Overrides exist and are recorded.** A force names the refusal it
  overrides, and the record keeps it.

## Reading state

```sh
pitmaster status            # what is in flight, ready, blocked, shipped
pitmaster status --audit    # the same, plus what nothing witnessed
pitmaster show <id>         # one task: its obligations, blockers, history
pitmaster graph             # the DAG, as mermaid or graphviz
```

`status --audit` is the honest view: it names every task closed with no
witnessed result, permanently. An attestation is legal — some obligations
really are judgments — but it is never invisible.

## Changing state

```sh
pitmaster register <id> <title>
pitmaster claim <id>        # refused while a prerequisite is unreleased
pitmaster close <id>        # refused unless its obligations are recorded
pitmaster retract <id>
pitmaster sync              # derive shipments from merged pull requests
pitmaster reconcile         # report what the log and the forge disagree about
```

**Check the acceptance obligations before closing.** `close` requires a
result per obligation, but it cannot tell a real check from a typed one: at
least one must carry a command result rather than an attestation, and the
audit names a task that does not. Read what the obligation asks and verify it;
do not record a result you did not observe.

## What is configuration, not behaviour

pitmaster does not know any repository's conventions. Where task definitions
live, and how a dependency declaration is parsed, come from a config file in
the repository being tracked. A grammar that cannot read a declaration
reports it rather than guessing, and a declaration whose prose names an id the
machine-readable part does not is flagged rather than silently narrowed —
dropping an edge is worse than asking, because nothing reveals it.

## Status of this skill

pitmaster is pre-release: the verbs above are the settled design, and the
plugin version stays at `0.0.0` until the tool implements them. Check
`pitmaster --help` against this file rather than assuming a verb exists.
