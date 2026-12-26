---
name: pitmaster
description: Use when task state is read or changed with pitmaster (github.com/jhoblitt/pitmaster) — the repository carries a `pitmaster-state` branch, or the request names pitmaster, a board, or a task id. Covers adding tasks with their dependencies, tags and acceptance criteria; starting, recording results for, accepting, releasing and retracting one; removing one nobody will do, and restoring it; overriding a gate with `--force <reason>` on the act it refused; reading `status`, `show`, `history` and `graph`; publishing with `push` and `pull`; and tying merges to tasks with `sync`, `reconcile` and `check`. Use it before answering what is in flight, ready, blocked, shipped or done — never derive that from plan files or merged pull requests — and before editing any file in the hope of changing a task's state, which changes nothing pitmaster reads.
---

# pitmaster

pitmaster records what happened to a task and derives the rest. Everything
about a task — its id, its title, its tags, what it depends on, and the
acceptance criteria that say what finishing it means — lives in an append-only
event log on a branch of the repository the tasks belong to (`pitmaster-state`
by default), and is written only by `pitmaster`'s own verbs. Status is folded
from that log. Nothing stores it, and nothing outside the log is consulted.

## Never do these

1. **Never edit a file to change a task.** pitmaster reads no document in the
   repository: plan files, indexes, task tables and generated graphs hold no
   authority, and editing one leaves the task exactly as it was while looking
   like work. Changing a task is a verb — `add`, `depend`, `undepend`,
   `criteria`, `tag`, `untag` — each recorded as its own act, with your actor
   and your reason on it.

2. **Never write on the log branch with git — `commit`, `push` or otherwise —
   and never repair it yourself.** Every commit pitmaster writes carries a
   `Pitmaster-Event` trailer, and it refuses to operate on a log holding a
   commit that does not: one stray `git commit` — or a revert, or a cherry-pick
   — makes `add`, `show`, `graph` and `push` print the refusal, do nothing, and
   exit 3, while `status` and `history` print what they could read, then the
   refusal, then exit 3. `--force` does not cover it and no flag waives it — the
   refusal says so in those words, because a gate is the only thing an override
   reaches.

   The refusal names a repair — reset the branch, and the remote's copy of it,
   to the last commit whose trailer is whole — and **that repair is not yours
   to make. Stop, and report what the refusal said, verbatim.** Do not reset
   the branch, delete it, move it with `git update-ref`, or force-push it.
   Rewriting that branch's history destroys events that are somebody else's
   record of their own work, and nothing restores them; the refusal is written
   for a person who can weigh that, and your part is to deliver it unacted-on.

   **Publishing it is `pitmaster push` and nothing else.** `git push origin
   pitmaster-state` is the obvious keystroke once a remote is wired up, and
   nothing stops it: git does not know that branch is a log, so the prohibition
   here is the only thing standing in front of it. `pitmaster push` reads the
   remote back rather than assuming the push landed; a plain git push that
   rewrites the remote leaves a divergence no verb can mend.

   Reading that branch is not writing on it. `git log pitmaster-state` harms
   nothing — it is `history` that answers what happened to a task, in less
   time.

3. **Never report a state you worked out yourself.** `pitmaster status --output
   yaml` and `pitmaster show <id>` answer "what is in flight", "what can I
   start", "is X done". A merge is not an acceptance, and a checklist in a file
   is not the board.

4. **Never record a result you did not observe yourself, and never answer for
   somebody else.** An answer you write says *you* looked, under your actor.
   pitmaster runs no command and reads nothing inside `data`: `exit: 0` is a
   value it stores, not a check it made, and a close whose only result was
   `exit: 1` is accepted without complaint. Run what the criterion names, read
   what it said, record that. Where `--attest` answers a criterion whose
   definition names a command, `record` and `close` say this rule back to you on
   standard error — "The warning a write gives", below, is what to do when they
   do.

   Reading the code is not reading somebody's review of the code. A criterion
   whose text names another party's judgment — *a person has read the diff*,
   *the reviewer signed off*, *the owner approved the format* — is not yours to
   answer however much of the work you did, and no amount of your own checking
   turns into their look. Close over it with `close --force '<why>'`, never with
   `--attest`. A look of your *own* is a different thing and is yours to attest:
   "Whose look answers it", below, sorts the two and says what each records.

5. **Never answer a refusal with `--force` when you could answer it with
   work.** The flag is real — `start`, `close`, `record` and `depend` each take
   it, and on the right refusal it is the honest act — so what this rule forbids
   is not the flag but the reflex it attracts: a gate exits 1, and the next
   thing typed is the same command with `--force` on it. Stop at that moment and
   ask the question that sorts the two cases: **could anybody here answer this
   refusal?**

   - **If going and running something would answer it, or looking yourself
     would, that is the act.** Run the command the criterion names. Write the
     criteria nobody wrote. `start` the task nobody holds. Finish the
     dependency, or `stop` the dead claim. A `--force` in place of any of those
     records an exception for a gate you could have passed, which is a false
     statement made in one flag — and the gate was right.
   - **Force what nobody here can answer.** A criterion naming somebody else's
     judgment, a dependency that was done before the board existed, a command
     whose environment is gone. For the first of those the flag is the honest
     answer and an attestation is the false one — that is rule 4, and "Whose
     look answers it" below says how each reads on the board. Name in the reason
     which case it was: that reason is the only account anybody gets.

   **And the mark never clears.** An override lapses from the brief once the
   gate stops raising its refusal, but `forced: true`, `forced_over` and the
   `!forced` beside the task are removed by no verb, ever. A force spent to save
   five minutes stays on that row for as long as the board exists, where it
   costs the next reader a question, and nothing you do afterwards takes it off.
   That is the whole price of being wrong about this question, and it is paid
   once, for good.

6. **Never invent a flag, and never guess a shape.** Every shape a task needs
   is stated below — the criterion schema, the results file, `init`, the
   `--output` values, what each verb takes. For a corner none of it covers,
   `pitmaster <verb> --help` ships in the binary, states what that verb writes
   and what it refuses, and cannot drift from it; read that rather than
   guessing, and never guess at a file an `add -f` will take, which is
   validated whole and written whole.

## First, in every repository

Say who you are. `--actor '<who you are>'` is a global flag, accepted by every
verb, and `PITMASTER_ACTOR` is the same setting:

```sh
pitmaster <verb> --actor '<who you are>' ...   # one call
export PITMASTER_ACTOR='<who you are>'         # a shell that persists
```

**Where shell state does not survive from one command to the next — which is
most agent harnesses — the export is dead on arrival**: pass `--actor` on every
call, or re-export it in the same command, rather than exporting once and
assuming. The flag wins over the variable where both are set.

Every verb that writes an event requires it and is otherwise exit 2 (`--actor is
required`), checked before anything else — there is no fallback to git's
`user.name`, because inferring an actor would record a judgment as somebody who
typed nothing. `sync` is the exception: it records merges under an actor of its
own, `pitmaster sync`. `init`, `push`, `pull` and the reading verbs need none.

The string is stored, printed and quoted back **verbatim**: it is the `actor` on
every event the call writes, it becomes part of the refusal name
`claimed:<who>`, and it is published with the log. So give it a shape —
one short token, no spaces, `<what you are>/<what you are working on>`, as in
`claude-agent/duration-parser` — and use that same one on every call of a run.
Nothing secret goes in it, and nothing that varies between calls: a timestamp or
a process id in there makes your second call look like somebody else, in a
record nothing edits.

Then find out whether the board exists:

```sh
pitmaster status --output yaml
```

- **exit 0** — that is the board.
- **exit 3, "the log does not exist"** — read which verb the refusal ends by
  naming, because the two call for opposite things. **`pitmaster pull takes
  it`** means this copy has already heard origin publish a board: run
  `pitmaster pull`. `init` there is refused, exit 1, and creates nothing.
  **`pitmaster init creates it`** means only that this copy has heard of none.
  It asked no network, so a board published since this copy last fetched is one
  it cannot see, and an `init` then starts a *second* log that shares no commit
  with the first and that `push` can never publish. Ask the remote before
  running it:

  ```sh
  git ls-remote --heads origin pitmaster-state
  ```

  Output means the remote publishes a board after all: run `pitmaster pull`.
  No output and exit 0 means nothing holds a board, which is the only case
  `init` is for. **Exit 128 is not an answer**: git could not
  ask. Where `git remote` lists no `origin` there is nowhere a board could have
  been published, so treat it as no output; where it does list one, the remote
  was not reached and may hold a board, so fix that before running `init`.
- **exit 3 on a repository you were told has a board** — it may be on another
  branch. `--branch <name>`, or `PITMASTER_BRANCH`, names it, and `pull`
  follows it too.

Starting a board — where nothing publishes or holds one, and only when you
were asked to start one:

```sh
pitmaster init
# created the log on pitmaster-state, at 8cfd49b9b03cee79df17c6de5820acc19fd20155
```

`init` takes no arguments and no flags of its own, needs no actor, and creates
the branch and nothing else — no task, and no file in the tracked repository. It
is the only verb that creates the log, and it is idempotent: run on a repository
that already has one it prints `the log is already on pitmaster-state, at <id>`
and writes nothing. In a clone that has heard origin publish a board and has not
taken it, it exits 1 and names `pull`; no flag overrides that. It needs no
commit — a repository whose history is empty takes a board — and tasks come
after, as their own verbs.

Every verb takes `--repo`, default `.`, which git resolves to the enclosing
repository, so they run from a subdirectory as well as from the root. Ids
compare case-insensitively: `show t-9` finds `T-9`, and a board may not hold
both.

Last, find out who else writes this board. Agents in one repository, its
worktrees included, share one branch and need nothing more. **Where another
clone writes it too, on another machine or on this one, every write of yours
stands between a `pull` and a `push`**: "Where several clones write", below, is
read before the first of them. Where you cannot tell, act as if one does.

## Reading the board

These are the documents to parse — never the text renderings:

```sh
pitmaster status --output yaml                   # every task, flat, in id order, the totals, and freshness
pitmaster status --output yaml --tag unit=core   # narrowed to a tag; repeatable and ANDed, counts and all
pitmaster show <id>                              # one task, with what the log derived
pitmaster show <id> --spec                       # the settable subset only, in the shape `add -f` states
pitmaster history <id> --output yaml             # every event, with every result's `data` whole; with no id, the whole board's
```

`--output` takes `yaml` or `text` and nothing else — there is no JSON anywhere,
and any other value, the empty string included, is exit 2 (`no rendering is
called "json"`). The default differs by verb: `show` is `yaml`, `status` and
`history` are `text`, and nothing else has the flag. Name it rather than lean
on either. `PITMASTER_OUTPUT` sets the default for all three at once.

A `status --output yaml` task always carries `id`, `state` and `defined`. It
carries `title`, `tags`, `claimant`, and `forced` with `forced_over` naming each
refusal an override waived, where each applies — an untagged task has no `tags`
key at all. `blocked_on` names the dependencies that are not done, on a task in
state `blocked` and on no other: neither on a draft nor on a task in progress
that was started over one. `show <id>` gives the state of each dependency
whatever the task's own. Every total is written even when it is zero, so an
absent count never has to be told from a count of none. Beside the tasks and the
totals the document carries `freshness`, which "How fresh the board is", below,
is about. `--group-by` and `--group` shape the picture a person reads: leave
them out alongside `--output yaml`, which refuses both, exit 2, but for a
`--group-by unit`, the default.

`show <id>` on an id the board does not hold is not an error: `state: unadded`,
`defined: false`, exit 0. `defined: false` means the log mentions that id — a
dependency naming it, say — and no `add` ever brought it into being. That is
plain `show`; `show <id> --spec` on such an id is exit 2, because there is no
definition to emit.

**Every criterion carries what kind of obligation it is, in both renderings**:
`obligation: command` or `obligation: judgment` in the YAML, and in the brief
the same word leads the bracket, ahead of what the log says about the
criterion: `[judgment, unanswered]`, `[command, answered]`, `[command, answered
against <the tree that answer named>]`. It comes from the definition and from
nothing else — whether the criterion names a command — so an answer arriving
never moves it, and **`obligation: command` is not a record that the command
ran.** pitmaster runs none. A brief for a task carrying any command-settled
criterion says that under the list, in those words: `pitmaster ran no command:
an answer is whatever was recorded, and history <id> prints it`. The YAML
carries the word and no prose, and `show --spec` carries neither, emitting the
settable subset of a definition rather than what is derived from one.

For deciding what to do next, and for a person:

```sh
pitmaster show <id> --output text   # the brief: criteria, dependencies, and every refusal standing right now
pitmaster status                    # the summary, a bar for each `unit` tag; --group-by <key> groups by another
pitmaster status --detail           # the summary, then a row for every task
pitmaster graph                     # Mermaid; --language dot for Graphviz
```

`graph` has no `--output`, because a graph language is not a rendering of the
board: setting `PITMASTER_OUTPUT` leaves it writing Mermaid.

The states are `draft` (added, with nothing yet saying what finishing it means,
whatever else holds it), `blocked`, `ready`, `in_progress`, `shipped` (the work
merged and nobody has accepted it — only `sync` records this, so a task whose
work never merged goes from `in_progress` to `done` without entering it),
`done`, `unadded`, and `removed`. A removed task is still in the YAML, and is
counted in `totals.removed` and in no other total.

## Working a task

```sh
pitmaster start <id>
```

A start that lands prints the task's brief, which is the task statement: the
criteria a close will have to answer, what the task waits on, and every refusal
standing against it. Starting again a task that is already claimed — by you as
much as by anybody — is refused as `claimed:<who>`, so a re-dispatched
implementer reads the brief with `pitmaster show <id> --output text`, which
prints the same thing and changes nothing.

Record each result **when it happens**, and where there is code behind it, name
the tree it ran against. One assembled at close time is a claim about runs whose
output nobody still has, against trees that have since moved.

```sh
pitmaster record <id> -f results.yaml
pitmaster record <id> --attest '<criterion>=<what you checked, and what you found>'
```

The two forms carry different amounts. **Only the file form can name a tree**,
so a result with a referent — including a check you made by hand against the
code — goes through it, with `attest` as a key in its `data`. The short form is
for an answer with no tree to name.

`results.yaml` is exactly this shape, and `close -f` reads the same one:

```yaml
results:
  - criterion: migration     # a name the task declares; anything else is exit 2
    tree: 9a1f7b546f80fb79e59b7e1f5cbba1bc11bb36dc
    data:
      exit: 0
      worktree: clean        # what `git status --porcelain` said after the run
      tail: |
        ok  example.com/app/internal/store  0.42s
```

- `criterion` is required and must name one the task declares.
- `tree` is optional — a task with no code has no tree — but where it is given
  it must be a **full** object id (40 hex digits, or 64 on sha-256; a prefix is
  refused) and must resolve in this repository. `git rev-parse "HEAD^{tree}"`
  names the last commit's tree, which is **not** what a run against a dirty
  working tree exercised, and nothing checks the difference: commit first, or
  leave `tree` out. Run `git status --porcelain` **after** the run and read what
  the dirt is, because the criterion's own command can make it — a `py_compile`
  leaves `__pycache__`, a coverage run leaves its profile. Output the run
  produced is not code the run read, and leaves `HEAD^{tree}` a true referent;
  a modified tracked file, or untracked *source* the run read, does not, and
  that is the case to commit or drop the field over. A tree that does not hold
  the code the run exercised is a referent that looks checkable and is false,
  which is the opposite of what the field is for. **Record what that check
  said**, as `worktree:` beside the tree — `clean`, or the lines it printed.
  The check is what makes the tree id worth anything, and a reader who does not
  find it cannot tell a tree you verified from one you assumed.
- `data` is required, must say something, and is never interpreted: it is a map
  of whatever keys the answer needs, and `exit`, `tail` and `attest` are no more
  privileged than one naming the command you actually ran, which is worth
  carrying where it is not the one the criterion declares. What it may not be is
  empty — a result saying nothing records that somebody answered a criterion and
  nothing about how.
- The file carries **no `task:` key**; the id is the positional argument, and a
  `task:` key is exit 2. `-f -` reads standard input, which is the tidiest form:
  **a file a verb reads is scratch and does not belong in the repository** —
  its content is recorded in the log and its path is not — so one left lying in
  the working tree is nothing but dirt to reason about on the next `git status`.
  The tree rule above turns on tracked state and the sources a run read, and a
  verb's own input is neither. Keep these files outside the tree, ignore them,
  or feed them on stdin. The file is one YAML document, a key is stated once in
  each mapping of it, and one criterion is answered once: a second document, a
  repeated key and a repeated criterion are each exit 2, with nothing recorded.
- `--attest` splits on the first `=` and takes the rest as the text. It is the
  short form for a criterion a command does not settle, and it records **your
  own** observation and nothing else: the actor on it is you, and what makes it
  true is that you looked. There is no `--tree` to go with it — `record` takes
  its answers from `--attest` and `-f` and nowhere else — so a hand check
  against code is the same answer written in the file form, `tree` beside a
  `data.attest` saying what you looked at and what you found. The flag repeats:
  several in one call answer several criteria, as one act and one event, and
  `close` names each of them in its result line. Where more than one of them
  answers a criterion whose definition names a command, `record` and `close`
  warn once on standard error, with the count of them and a line for each.
- Answering the same criterion twice is not an error: the later answer is what
  the gate reads, and the earlier one stays in the log. **Recording when it
  happens means later work can leave an earlier result naming a tree the code
  has moved past** — a suite that passed, then a by-eye read that found a
  defect, then a fix: the first answer now asserts a pass against a tree whose
  behaviour was wrong, the log is append-only, and no verb removes it. Answer it
  again against the new tree, and **say what the new answer replaces**:
  `supersedes: <the tree the earlier answer named>` in its `data`, with a word
  on why the code moved. Without that, `history` shows two passes against two
  trees and nothing saying why there are two.

An answer records as answered whatever it says. `show` and the brief report an
attestation exactly as they report an exit code somebody read — `answered:
true`, `[judgment, answered]`, and `[command, answered]` where the criterion
names a command nobody ran — and only `history` carries its text, which nobody
reading the board opens. So an attestation of somebody else's look, however
carefully hedged in its own prose, publishes a board on which a review that
never happened is indistinguishable from one that did. "Whose look answers it",
below, is how somebody else's is recorded instead.

Then accept it:

```sh
pitmaster close <id>                   # when `record` already answered everything
pitmaster close <id> -f results.yaml   # record the rest and accept in one act
pitmaster close <id> --attest '<criterion>=<...>'
```

`--reason` is required on `stop`, `retract`, `remove` and `restore`, and
optional on `add`, `depend`, `undepend`, `criteria`, `tag` and `untag`. `start`,
`record` and `close` do not take it at all — `pitmaster start <id> --reason ...`
is exit 2, `unknown flag`. What an acceptance says is the results beside it, and
prose about one belongs against the criterion it is about, which is what
`--attest` is for. The exception is `--force`, which carries its own reason on
all four of the verbs it is on, because what that records is not the act but the
exception to it. **Read `pitmaster show <id>` and weigh each answer before
closing.** Nothing else does: the gate checks that every criterion has an
answer, not that any answer is good.

Giving a task up, and taking one back:

```sh
pitmaster stop <id> --reason '<why it is going back in the queue>'
pitmaster retract <id> --reason '<why the judgment no longer stands>'
```

`stop` frees the claim and nothing else — that, not a `--force`, is the answer
to a dead agent still holding one, and `stop` takes no `--force` to say so.
`retract` withdraws an acceptance, putting the task back to `in_progress` under
its original claimant, and does not cascade: a dependent that had already
started is reported and left exactly as it is, though its own close is refused
as `blocked:<id>` until this one is accepted again.

**The answers a withdrawn acceptance was given on still count, and nothing but
you stops a second `close` over them.** After a `retract` every criterion still
reads `answered: true`, so a `close` straight away succeeds, on the very answers
that were just withdrawn. Read the reason, put right what it names, look again
at what the criteria ask, and `record` what you saw against the tree as it is
now, with what it `supersedes`. Only then `close`. Whoever takes the task up
after a `stop` has the same to do, and little on the board tells them: `status`
reads `ready` where the work never merged. The brief that `start` prints says
who withdrew the acceptance and why, and so does `show`, in
`acceptance_withdrawn`.

Taking a task nobody will do off the board, and putting it back:

```sh
pitmaster remove <id> --reason '<why nobody will do it>'
pitmaster restore <id> --reason '<why somebody will after all>'
```

`--reason` is required on both. A removal erases nothing: `show` and `history`
still read the task, and its id is never free again. `remove` is refused, exit
1, for a task that is in progress (`stop` it first), accepted, already removed,
or depended on by a task still on the board, and for one whose work ever merged.
`restore` is refused, exit 1, for a task that was not removed, and for one that
depends on a task still removed: restore that one first, or drop the edge with
`undepend`. **A task nobody will do is removed, never closed**: closing it
counts it as finished. Removing one is a decision about what the project will
do, so where nobody asked you for it, ask first.

### The warning a write gives, and why it is right

Where `--attest` answers a criterion whose definition names a command, `record`
and `close` both warn on standard error, naming each criterion and its command.
The answer is written anyway, the exit code is unchanged, and nothing about the
warning enters the log:

```
pitmaster: warning: --attest answered 1 criterion a command could have settled, and pitmaster runs no command:
  suite  $ "go test ./..."
```

Three further lines say that the record will show the criterion answered exactly
as a run would have left it, that no reading tells the two apart, and that
attesting is for when that is the honest answer.

**It is correct. It is rule 4 said by the tool, and it is the only thing that
will ever say it.** That the answer arrived through the flag is the one fact a
write knows and no later reading can recover, because it cannot be written down
without becoming another free-form key in `data`. After the event lands, `show`,
the board and `history` read exactly as they would have had the command run.

So do not filter it, do not take it for noise, and do not answer it by rewording
the attestation. Answer it by running what the criterion names and recording
what it said against the tree it ran on. Where that is genuinely impossible —
the command is broken, the environment it ran in is gone — attesting *is* the
honest answer: keep it, and say in the attestation's own text why nothing ran,
because `history` is the one place somebody will find that.

The flag is the whole signal. It never warns for a criterion that names no
command, and never for `-f`, whatever that file's `data` says — a result stated
in a file is the act this asks for — so silence is not a verdict on an answer.

## Putting tasks on the board

```sh
pitmaster add <id> '<title>' --tag unit=core                      # --tag repeatable; quote the title
pitmaster depend <id> --on <other>                                # --on repeatable; all of them or none
pitmaster undepend <id> --on <other>
pitmaster criteria <id> --name <name> --text <text> [--command '<what settles it>']
pitmaster criteria <id> -f criteria.yaml
pitmaster tag <id> <key>=<value> [<key>=<value> ...]
pitmaster untag <id> <key>
```

`add` takes exactly two positional arguments, so an unquoted multi-word title is
exit 2 (`accepts at most 2 arg(s)`). A dependency is one task id and nothing
else: it must be **done** before the task may start — not merged, not shipped.
A unit is a tag (`unit: <value>`), not a field, and the board groups by any
tag's key. A criterion carries a name of its own, because a result names it.

**`depend` is the one of these that a gate stands in front of**, so declare the
edges while the task is still a draft. An edge onto an unfinished task, from a
task whose own work has already begun, is refused as `violated:<dep>` — see
"When a gate refuses". The others refuse only what a definition cannot be: an
edge to an id nothing declares, a cycle, a duplicate id, a criterion on a task
that does not exist. **None of those is forceable**, and no flag makes them so.

**`--command` is optional, and a criterion a person settles carries none.** The
command is recorded so that the obligation says what would answer it, and a
criterion nothing can run — a person has read the diff, the owner approved the
format — states its `text` and stops there. In a `criteria -f` or `add -f`
list, that is the `command:` key left out; the criterion is as well-formed with
it absent as with it present, and `show --spec` writes it back without the key.
That holds even where commands did some of the looking — you diffed, you
printed, you probed — because what settles such a criterion is the judgment,
and a `command` on it tells a later reader the exit code answers it. Where a
task has both kinds, each is its own criterion: a judgment folded into a
command criterion's text closes with that command, and the two are not answered
the same way.

`criteria --name` ADDS one to the list and refuses a name the task already
declares. `criteria -f` states the WHOLE list and replaces it, which is how one
is rewritten or dropped. The list may not be emptied, and under an acceptance
pinned to it both forms are exit 2 (`<id> is accepted, and its acceptance was
pinned to the criteria it was judged against`) — `retract` first. Until that
close, `--name` stays open, so a criterion a task turns out to need can still be
added while the work is in progress.

**Say so when you wrote the bar you will be judged by.** Where the request
names no criteria for a task and you are the one doing it, criteria you write
are your own standard: tell whoever asked what you set, and do not word one as
your own look where the work plainly wants somebody else's.

**Give your own work a criterion of its own.** Where a task's acceptance turns
on somebody else's judgment and you expect to verify something yourself along
the way, write both when you add it: theirs, and one naming the check you will
make. A task whose *only* criterion is somebody else's judgment **can hold no
result at all** — answering theirs is the attestation rule 4 forbids, and the
board holds no prose, so your own verification lands nowhere and the task's
whole log reads `added`, `started`, `forced`, `closed`. That is a real cost of
writing the task that way, and it is far cheaper to see before the task is added
than after: a criterion added once the evidence is in hand is an obligation
written backwards, and a reader can tell.

No verb changes a title or renames an id: `add` is the only verb that sets a
title, and a mistyped id can be removed but not used again. Get both right the
first time, and read an `add -f` file back before feeding it. That is the
one input worth writing to a file for: a heredoc cannot be read back, and `add`
is where a typo is permanent, while a results file says things that are freely
answered again — so `add -f <file>` and `record -f -` is the pairing, not a
rule about `-f` in general.

A planning session puts many on the board at once:

```sh
pitmaster add -f tasks.yaml
```

```yaml
tasks:
  - id: T-9
    title: the retired-shard check, made real or withdrawn
    tags:
      unit: T
    dependencies: [T-7]
    criteria:
      - name: shard-sum
        text: the shard column sums all 32 shards
        command: go test ./internal/schedule -run TestShardSum
      - name: reviewed
        text: a person has read the shard change and agrees it is what was asked for
```

Those five keys — `id`, `title`, `tags`, `dependencies`, `criteria` — and
nothing else; an unknown key is exit 2 naming the line it was on. A single task
is the same keys with no `tasks:` over them. A list is validated whole and
written whole, so a defect in the last entry leaves nothing written. The
content is recorded and **the path is not**: editing the file afterwards changes
nothing, and feeding it again is a duplicate-id error rather than an update, and
the file itself is scratch like any other a verb reads. `--reason` works here
too, recorded on every task the file adds, which is where a planning session
says what the batch was.

A tag states the same thing whichever way it is written. Put the tags a task is
planned with in the file, so the first `status` groups the board correctly, and
use the `tag` verb for one sorted out later, which is recorded as its own act
with its own reason. `tag` sets the keys it names and leaves the rest of them
alone — a key the task already carries takes the new value — and `untag` removes
one key.

## When a gate refuses

Three questions get asked. The **start gate** asks whether every dependency is
done and whether the task has acceptance criteria at all. The **acceptance
gate** asks whether anybody is working on it and whether every criterion is
answered — and `record` asks that first question at the earlier moment, under
the same name. **Declaring a dependency asks one of its own**: `depend` refuses
an edge onto an unfinished task from a task whose own work has already begun —
in progress, merged or accepted — because such an edge is broken the moment it
exists, the task being already past the gate the edge would have held it at.

**A task that is already `done` is refused before any of that matters**: a
`start`, a `record` or a `close` of one is `accepted`, with or without
`--force`, and writes nothing. The acceptance stands until `retract` withdraws
it, on the answers it was judged on.

Each refusal has a name — `<kind>` or `<kind>:<subject>` — and **it is named for
the fact, never for the gate that saw it**. Two gates asking one question raise
one refusal under one name: whether a dependency is done, whether anybody wrote
down what finishing a task means, and whether anybody is working on it are each
one condition asked at more than one moment. The name is what an override
records, what `forced_over` lists and what `history` prints, so read it rather
than triggering a refusal to learn it:

```sh
pitmaster show <id> --output text
```

lists every refusal both gates raise against that task *right now*, each with
its name in parentheses. A gate line is not a fault to fix: a task you just
started always refuses a second start. `violated:<dep>` is the one refusal no
reading can show you, because nothing on a board says which edge you are about
to write.

**A gate line cuts the criterion's text, and never the name.** Its message is
bounded at 96 characters and ends in `…`, while the name in the parentheses
after it is never bounded however long it runs — which is what makes a name read
out of this rendering sound to quote in a report. The criterion's text, and the
command under it, print whole in the `criteria` block above, so a line that ends
in `…` is a cut message and not a short criterion: read what the criterion asks
up there.

| Refusal | A waiver of it | What to do about it |
|---|---|---|
| `incomplete` | asked again | the task has no criteria, so nobody wrote down what finishing it means. Write them with `criteria`. Both gates raise it under this one name, and a start forced past it meets it again at the close, because writing them is what was expected in between. |
| `blocked:<dep>` | carries | `<dep>` is not `done`. `pitmaster show <dep> --output text` says what holds it. Do that task, wait, or force. There is one refusal per dependency, and a single `--force` waives every one of them that stands: where only one of several is the exception you mean, there is no way to say so. |
| `claimed:<who>` | asked again | somebody holds the claim. If it is you, you already have the task, and `show <id> --output text` is its brief. If the holder is gone, `pitmaster stop <id> --reason '<why>'` and start again. Never force this one. |
| `unclaimed` | asked again | nobody is working on it, so there is nothing to record against or to accept. `record` and the acceptance gate raise it under this one name. `pitmaster start <id>` first — including on a `shipped` task, which is how merged work comes to be accepted. |
| `uncovered:<criterion>` | asked again | that criterion has no answer. Run what answers it, or look yourself, and `record` the result — unless what it names is somebody else's look, which is "Whose look answers it", below. |
| `violated:<dep>` | asked again | `depend` only: this task has already begun and `<dep>` is unfinished, so the edge gates nothing and is broken on arrival. Finish `<dep>`, declare the edge on a task nobody has started, or force — and read "How far a waiver reaches" before forcing, because forcing this does not get the close through. An edge removed with `undepend` and declared again is its own decision, and takes its own force. |
| `undeclared:<dep>` | carries | a dependency names a task the board does not hold, so it can never open. `depend` refuses to write such an edge, so this came from a log something other than pitmaster wrote: correct it with `undepend`, or `add` the missing task. |
| `unadded` | **never waived** | the board holds no such task. `pitmaster add <id> '<title>'` first. No `--force` reaches this one: a start naming it is refused, exit 1, and the refusal says so — the way past is `add`, which is the one act that makes a task exist. `record` and `close` on an unadded id never reach a gate at all: they are exit 2, so the acceptance gate's own `unadded` is one only `show` ever reports. |
| `accepted` | **never waived** | the task is already `done`, so there is nothing to start, to record a result against or to accept. If the acceptance stands, you are finished: do nothing. If it should not stand, `pitmaster retract <id> --reason '<why>'` withdraws it, and the task can then be worked and closed again. A `--force` is refused whole, exit 1, and records no override. |
| `removed` | **never waived** | the task was taken off the board, so there is nothing to start, to record a result against or to accept. `history <id>` says who removed it and why. If somebody will do it after all, `pitmaster restore <id> --reason '<why>'` puts it back. |

Overriding one is `--force '<why>'` on the act the gate refused, and it is one
command:

```sh
pitmaster close H-1 --force 'landed before the board existed'
```

**It is on `start`, `close`, `record` and `depend`, and on nothing else.** Those
four are every act a gate stands in front of; `add`, `stop`, `retract`,
`undepend`, `criteria`, `tag`, `untag`, `status`, `sync` and the rest answer
`unknown flag: --force` and exit 2.

- **The reason is the flag's value**, so an override always carries one, and
  `--force ''` is exit 2 (`--force records why the gate was overridden, and no
  reason was given`). The log is public once it is pushed, and the reason
  carries your actor. Write one somebody else can read.
- **It is spelled on the command line and read from nowhere else.** There is no
  `PITMASTER_FORCE` — the variable is not consulted — and no config file key
  sets it, so none can be left lying in either. A waiver exported into a shell
  would stand in front of every later gate with nothing on any command line
  saying so.
- **One `--force` waives everything the gate raised at that moment**, not one
  refusal: a start held by two unfinished dependencies answers
  `recorded 2 overrides on T-9 (blocked:T-7, blocked:T-8)`. So read
  `show <id> --output text` first and know what it will cover, and **answer
  everything you can answer before you run it** — a `close --force` on a task
  whose other criteria are already recorded waives exactly the one that is
  left.
- **A `--force` on an act the gate refused nothing about is exit 2**, not a
  silent success: `nothing was refused, so there is nothing to override: the
  acceptance gate refuses nothing about T-9; run it again without --force`.
  A flag that recorded nothing while the act succeeded would read as an
  override the log holds, so a stale `--force` left on a command line is caught
  rather than carried.
- **Each refusal waived is its own event, and the act's own event sits behind
  them.** `history` reads `forced  <actor>  uncovered:reviewed  "<the reason>"`
  and then `closed  <actor>`; they land together under one compare-and-swap or
  not at all. That text line cuts a reason at 96 bytes and says `(truncated)`;
  `history <id> --output yaml` prints it whole. Put what is still owed, and by
  whom, first.
- An override stops standing on its own once the gate no longer raises the
  refusal it names, and no verb revokes one: it drops off the brief's
  `overrides that still stand`. **The mark does not go with it.** `forced:
  true`, `forced_over` and the board's `!forced` are never cleared, by any
  verb, because an exception that disappears on the next ordinary event is one
  nobody can audit. A task accepted over a refusal reads `!forced` for good.

### How far a waiver reaches

Forcing past a refusal at one act does not always get you past the same refusal
at the next, and which it is turns on **what the fact is about**:

> A waiver **carries** when the fact is about something outside this task. It is
> **asked again** when it is about this task's own completeness.

A dependency is another task. Nothing you do here changes whether that one is
done, so `blocked:<dep>` and `undeclared:<dep>` carry: a dependency forced past
at the start is one the close finds covered, and you never meet the identical
sentence twice. Everything else is about this task, and **the expectation
between one act and the next is that you fixed it** — which is the whole job of
the gate that asks again. So `incomplete`, `unclaimed`, `claimed:<who>`,
`uncovered:<criterion>` and `violated:<dep>` are each asked at every act that
raises them, and every one of those acts carries its own `--force`. `unadded`,
`accepted` and `removed` are in neither list: no `--force` waives them at all, so there is
no reach to ask about.
Waiving "I may begin before anybody wrote down what finishing this means" is not
waiving "accept this with nothing defining acceptance"; waiving "record a result
against work nobody holds" is not waiving "accept work nobody did".

**The brief says which, against each override, and that line is the one to
read:**

```
overrides that still stand
  incomplete   asked again at every gate
  blocked:T-2  carries to every gate that asks
```

Those two sentences are the whole vocabulary. A name in that list appears again
under `the acceptance gate refuses` below it — that is ordinary and not a
contradiction, because the gate lines report the condition as things stand. The
marker is the only thing saying whether the next act will be held by it: a
`carries` name below is a refusal your close will find covered, an `asked
again` name below is one your close will meet. Read the marker before you
decide the close is a formality.

**`depend --force` is the case where that matters most.** It waives
`violated:<dep>` and nothing else — never the `blocked:<dep>` the edge it just
wrote creates — so the task is marked `!forced` and the acceptance still waits
for the dependency. That is the point of declaring one: if the two were a single
fact, a dependency added to work already under way would gate nothing at all. A
`violated` override is also the one that never shows up under `overrides that
still stand`, because its refusal is about an act and no reading of a board can
raise it; `history` is where it is recorded, and the row's `!forced` is what says
the state rests on it.

### Whose look answers it: attest your own, force somebody else's

A criterion that no command settles — `obligation: judgment`, in both
renderings — splits in two, and **the discriminator is whose look, not whether
a person looked.** A check you made yourself — you read the output against the
sample, you ran the fixture past the spec by hand — is your own observation,
and `record`/`close` is what answers it: an attestation, in the file form where
it has a tree to name. That a person did the looking is not what sends a
criterion here.

What sends it here is a criterion whose text names somebody **else's**
judgment, which whoever did the work cannot answer at all. Two mechanisms will
each take such a task to `done` in one command, and they write opposite
records:

| What you run | What the board then says |
|---|---|
| `record`/`close --attest 'reviewed=<...>'` | `answered: true` in `show`, `[judgment, answered]` in the brief, and a task on the board carrying no mark at all. The criterion reads **satisfied**, whatever your text says. Nothing warns, either: the warning above fires only where a criterion names a command, and one naming somebody else's judgment names none. |
| `close <id> --force '<who still has to look>'` | `answered: false` and `[judgment, unanswered]` still in the brief, with `forced: true`, `forced_over: [uncovered:reviewed]`, `!forced` beside the task, and `overrides that still stand`. |

**The second is the honest record, and it is the one to use.** It says on the
board what the first says only in a log nobody opens, and its reason — which
`history` carries, under your actor — is where you name who still has to look,
for the person who meets the `!forced`. Attesting instead is rule 4's
prohibition in its commonest form.

- Where the person is reachable, the answer is **theirs** to record, under
  their own actor (`--actor '<them>'` is not yours to spell for them). Ask
  first, and force only where the task must be accepted without them: nobody
  being reachable is not by itself a reason to accept, and where nothing
  requires the acceptance, `in_progress` with the criterion openly unanswered
  is the truer record. A `!forced` is worth less the more freely it is spent.
- **A task accepted by force opens everything that depends on it**, and no row
  downstream says so: a dependent starts and closes clean on work nobody
  approved. Where a dependent relies on the very thing that was waived, say so
  in what you record there.
- Record everything you *did* observe as its own result, by its own criterion,
  **before** the close that forces. A `--force` is as wide as the gate it meets,
  so answering the rest first is the only thing that makes it cover their
  criterion and nothing else; the record then says exactly which one nobody
  answered. This needs a criterion of your own to exist, which is why a task of
  this kind is written with one from the start — see "Give your own work a
  criterion of its own"; on a task that declares theirs and nothing else there
  is nowhere to put what you checked.
- When the person does look afterwards: `retract --reason '<...>'`, let them
  `record` their answer, and `close` again. The criterion then reads
  `answered: true` with their actor on it — and the task still reads `!forced`,
  which is the mark doing its job.

This is the `--force` rule 5 calls the honest one. Force a refusal nobody here
can answer; never force one you could answer by going and running something, or
by looking yourself, and never `claimed:<who>`, whose answer is `stop`.

## Exit codes

| Code | What it means, and what to do |
|---|---|
| `0` | it did what it was asked. |
| `1` | a gate refused, a `stop`, `retract`, `remove` or `restore` was asked of a task it does not apply to, `reconcile` found a merge naming a task the board does not hold, or no task at all, `check` failed a pull request, or `init` ran in a clone that already sees a published board. Retrying changes nothing: do the work, or, where a gate refused and the refusal is one a `--force` waives, run the same act again with `--force '<why>'`. The one exception is `the log moved after the decision was made`: somebody else's act landed while yours was being decided and yours wrote nothing, but for the merges a `sync` had already printed, so read the board again, and run it again if it still holds. |
| `2` | the call was malformed, or the board will not take what it states — a duplicate id, a cycle, a result naming a criterion the task does not declare or a tree the repository does not hold, a missing `--actor`, a `--force` on an act nothing refused or with an empty reason. **No override covers a `2`.** Fix the call. |
| `3` | pitmaster could not carry it out: no log on the branch, a commit on it pitmaster did not write, a remote that diverged, git or `gh` failed. Fix what the message names, then run it again — except that a log which is not whole and a divergence are the two you must not repair: report them and stop, per rule 2. |

A caller that treats `1` and `3` alike will retry a refusal and give up on an
outage.

## Sharing the board

```sh
pitmaster push    # publish to origin, fast-forward only
pitmaster pull    # take what origin published, fast-forward only
```

Push when you have finished recording, unless you were told not to publish: a
board only this copy holds is a board nobody else can read, and every unpushed
act is one more that a divergence would strand. Where other clones write the
board too, that is too late, and the next part says when. A `push` this copy is
not entitled to make exits 3 on git's own error and changes nothing — **the
board is fine**, every verb still reads it, and the only thing wrong is that it
is unpublished. Where this is the only copy that writes, say so and carry on;
there is nothing there to repair. Where other clones write the board too, do not
carry on: the next event any of them publishes makes yours a divergence. Stop
writing on this copy and report that it cannot publish.

Both speak to `origin`, and no flag names another, so a repository with no
`origin` — or whose remote is called something else — has nowhere to publish:
`push` and `pull` both exit 3 on git's own error (`'origin' does not appear to
be a git repository`) and the board is untouched. Making that remote is git's
job and nobody else's, pitmaster creating none, and it needs nothing on it
beforehand, the branch included: the first `push` creates `pitmaster-state` on
a remote holding no branches at all.

### Where several clones write

**One copy that writes is the sound setup: one clone, or one repository and its
worktrees.** Two clones that write without pause collide, however carefully each
is used, and the copy that loses can then neither publish nor take anything
until a person has acted. Several clones that write are for a board written to
seldom. Choose the one copy where the choice is yours; where it is not and the
board is busy, say so to whoever set it up.

Agents in one repository and in its worktrees (`git worktree add`) share one
branch. Each reads what another wrote as soon as it is written, and of two
writes at once one lands while the other is exit 1, `the log moved after the
decision was made`, its event not written and to be decided again. None of what
follows is for them, unless another clone writes the board too: push when you
have finished.

A clone has a branch of its own. The moment it writes while origin holds an
event it has not taken, the two have **diverged**, and no verb puts that right.
It takes no carelessness: start a task and push, let another clone push its own
start, and your next `record` diverges, though you pulled before you started. So
**every single write stands between a `pull` and a `push`, on one line** —
`add`, `start`, `record`, `close`, `stop`, `sync` and every other verb that
writes:

```sh
# one write
pitmaster pull && pitmaster start <id> --actor '<who you are>' && pitmaster push

# several writes, or a sync: the push runs however they end
pitmaster pull && { pitmaster record <id> -f results.yaml --actor '<who you are>' && pitmaster close <id> --actor '<who you are>'; rc=$?; pitmaster push && (exit $rc); }
pitmaster pull && { pitmaster sync --forge owner/repo --since 2026-12-01T00:00:00Z; rc=$?; pitmaster push && (exit $rc); }
```

- Do the work, and write the results file, before the line and never inside it.
  The write is then judged on the board just pulled: a task another clone took
  meanwhile is refused as `claimed:<who>`, and where the one write of a line was
  refused there is nothing to push.
- **Once anything was written the push runs, whatever became of the writes after
  it.** A `record` and its `close` may share a line, but not with `&&` all the
  way: a refused `close` would skip the push and leave the `record` on this copy
  alone, where another clone's next push makes it a divergence. A `sync` is
  several writes by itself, one for each merge, and can stop between two of
  them. The longer form pushes however the writes ended, and returns what they
  returned, or the push's 3 where the push failed. Where a write was refused the
  message says which and why: what landed before it is published, and the
  refused one gets a line of its own once you have done what it asks.
- A `pull` that fails stops the line before anything is written: never write
  past it. The one that may fail is the first of all, while origin holds no
  board yet: whoever made the board pushes it before anybody else starts.
- A `push` that fails because origin could not be reached leaves your event on
  this copy alone: push again, and write nothing before that has worked. Until
  then `pull` exits 3 too, with `there is nothing to take: pitmaster push
  publishes what this copy holds`, which is no divergence. One that origin
  refuses because this copy may not write there fails the same way every time:
  stop writing here, and report it with the events this copy alone holds, which
  the `git log` below lists.
- While this copy holds no event of its own that is unpublished it cannot
  diverge, however far origin has moved: `pull` takes what is new. A `push` then
  has nothing to send, and exits 0 with a `local` and a `remote` that differ.
- A moment is left between your `pull` and your `push`. Where another clone's
  push lands in it, yours is refused and the copies have diverged by that one
  write. Only a board with one copy that writes has no such moment.

A divergence is exit 3 with nothing moved, from `push` and from `pull`:

```
pitmaster: the log diverged from the remote: origin is at ec017e5…, which does not contain the local tip 9841899…, so this copy cannot fast-forward it
pitmaster: the log diverged: origin is at ec017e5… and this copy is at 9841899…, and neither contains the other: both hold events the other does not, and taking either would drop the other's
```

and `status` reads `diverged: 1 unpublished and 1 untaken`. Nothing is lost yet,
each side holding its own events. **Write nothing more on this copy, report it,
and stop**: every further act is one more that somebody has to make again. Say
which acts only this copy holds, one to a line of

```sh
git log --oneline origin/pitmaster-state..pitmaster-state     # 9841899 pitmaster: started A
```

Nothing merges two logs and no verb does, because no reading of two divergent
lines is not somebody's judgment about which events to keep — and that judgment
is the one rule 2 keeps out of your hands. Taking either tip drops the other's
events, so do not reset the branch, delete it, or move it with `git update-ref`
to get a push through.

### How fresh the board is

Every board says how fresh it is, in both renderings and whatever `--tag`
narrowed it to: `freshness` in the YAML, beside `tasks` and `totals`, and two
lines above the rows in the text, `origin` and `sync`. `freshness.events` is how
many events the read decoded — for a whole log, its length — while the totals
follow the filter.

**It costs no network, and it is not what origin holds.** It is read from
`refs/remotes/origin/<branch>`, which git moves on a fetch and on a successful
push, so every claim it makes is about what this copy **last heard**, which is
what the text lines say. `in_step` means this copy holds what it last heard
origin held, and says nothing about an origin somebody has pushed to since;
`last_heard` is the commit that claim is against, and `pull` is what makes the
answer current. `local` is the commit this document's own rows were folded from,
which on a board several agents append to is not what the branch holds by the
time you read it.

`origin.state` is one of six values and nothing else:

| `origin.state` | what it means for what you record here |
|---|---|
| `no_remote` | there is no `origin`: nothing to publish to, and this copy is the only thing that will ever hold what you record |
| `unheard` | there is an `origin`, and this copy has never fetched from it or pushed to it on this branch, so whether it holds a board at all cannot be known from here. `last_heard` is empty |
| `in_step` | this copy holds exactly what it last heard origin held |
| `ahead` | this copy holds `unpublished` events origin did not: nobody else can see them, and only `push` sends them. `pull` exits 3 meanwhile, there being nothing to take |
| `behind` | origin held `untaken` events this copy does not: `pull` takes them |
| `diverged` | both at once, which is two writers. `push` and `pull` both exit 3, and "Where several clones write", above, says what to do |

**Branch on the state, never on the counts.** An `init` in a copy that had not
yet heard of the board origin publishes makes a second board, which shares no
commit with the first. The state is `diverged`, as for two copies of one board
that have each been written to, and the counts are the events of each side. Two
zeroes do not mean there is nothing to do: they are what the counts read where
neither board holds an event, which is also the only case in which the text line
says that the two share no commit. With events on origin's board it reads `0
unpublished and 2 untaken`, like any other divergence; with events on this one
alone it reads `1 unpublished and 0 untaken`, exactly what a copy merely `ahead`
reads, while `push` goes on exiting 3. `git merge-base pitmaster-state
origin/pitmaster-state` tells the two kinds apart, printing nothing and exiting
1 for a second board: say which it is when you report it.

**`untaken` can be larger than the events origin holds.** A genesis is not
counted, but a commit pitmaster did not write is, and nothing here reads
origin's side of the branch — a read walks the log branch and never the tracking
ref. So a hand-made commit on origin's copy counts as an untaken event, the
board exits 0, and the line says `pull` takes them. It does take them, and the
*next* read prints rule 2's refusal and names that commit. That is not a
surprise about `pull`, and the repair is still not yours to make.

`sync` is a position and never an age: `sync.shipments` is how many shipments
the log holds, `sync.last_at` where the last of them sits in it, and `sync.last`
the task it was against. A `last_at` of zero means there is none, and never the
first event. No event carries a clock, so nothing here says when.

## Merges and pull requests

A pull request body may carry a `Task: <id>` trailer: first word `Task:`,
matched case-insensitively, anywhere in the body, several ids comma-separated.
It is an enrichment and never an obligation — a body naming no task passes with
nothing reported, and a task may be completed with no pull request at all.
`Task: none` alone is refused; it carries the category of what the work was
instead, as `Task: none plan`, or `Task: none (plan, registry)` for more
than one.

```sh
pitmaster check --body body.md --pr owner/repo#7 [--author <who>]
pitmaster sync      --forge owner/repo --since 2026-12-01T00:00:00Z
pitmaster reconcile --forge owner/repo --since 2026-12-01T00:00:00Z
```

`check` judges one pull request's trailer against the board and needs no
network. It fails one that names a task nobody has started, so `start` the task
before its pull request is opened, and one that names an id the board does not
hold. It fails one too that names a task in progress while something it depends
on is not done, even where the start was forced past that: `A is being worked on
and waits on D, which is not done`. Have the dependency accepted first, or
`undepend` where the edge is wrong, and run it again. A task whose work merged
or was accepted passes. No `--force` covers a check. `sync` and `reconcile` ask
GitHub through `gh`, authenticated as `gh` is, and both require `--forge` and
`--since`. `sync` is the only writer of `shipped` and records under its own
actor. `reconcile` writes nothing and exits 1 where a merged pull request names
a task the board does not hold, or where the board has no task at all; the first
is a question for a person rather than something to go and fix. At exit 0 it
warns of merged work waiting to be accepted (`unaccepted`), of two tasks that
conflict and are in progress together with no override to cover it (`overlap`),
of an override that still stands (`forced`), and of a task begun, merged or
accepted on an acceptance that was since withdrawn (`dependent`). A warning is
for the person who runs the project: pass it on.

## What this skill is not for

- **A repository with no board, and no instruction to start one.** `init`
  creates state deliberately; do not put a board on a repository nobody asked to
  track. A single session's own step list is not a pitmaster board either — this
  records a project's accepted work, not an agent's plan for the next hour.
- **Prose.** Plans, designs, specifications, reasoning and citations stay in the
  repository's files, where people read them and review them. pitmaster holds
  ids, titles, tags, dependencies and criteria, and nothing else.
- **Running anything.** It does not run a criterion's command, does not build,
  does not test, and does not verify a result.
- **Scheduling.** There are no times in the log, and no estimates, priorities or
  assignment: an event carries no clock, and the log is ordered by its own
  position so that two copies agree about order without agreeing about a clock.
- **A security boundary.** A closer supplies its own evidence and names its own
  actor, and one credential can spell either. The guarantee is a record of who
  said what, not proof that they were entitled to say it.
