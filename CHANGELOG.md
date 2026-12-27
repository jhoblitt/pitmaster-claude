## [1.3.1](https://github.com/jhoblitt/pitmaster-claude/compare/v1.3.0...v1.3.1) (2026-12-27)

### Bug Fixes

* **skill:** say that a retract asks for every answer again ([3b89b58](https://github.com/jhoblitt/pitmaster-claude/commit/3b89b585a9f8edf48bb9f5650f4ad6f39f3bd9b8))


## What's Changed
* fix(skill): say that a retract asks for every answer again by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/18

## [1.3.0](https://github.com/jhoblitt/pitmaster-claude/compare/v1.2.1...v1.3.0) (2026-12-26)

### Features

* **panel:** say why a conflict blocks a task, and what merged work holds up ([1be4ce3](https://github.com/jhoblitt/pitmaster-claude/commit/1be4ce305b4bedac950639e39181bca07fc21128))
* **skill:** start what `pitmaster next` lists, and declare conflicts ([c837889](https://github.com/jhoblitt/pitmaster-claude/commit/c837889c5056134390bee3057177b1cec076be8f))

### Bug Fixes

* **skill:** correct and complete what the skill says of pitmaster ([b3d4964](https://github.com/jhoblitt/pitmaster-claude/commit/b3d4964910d981b7a94c74e0c579ea29e35e6cb5))


## What's Changed
* feat: start what pitmaster next lists, and show what holds work up by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/17

## [1.2.1](https://github.com/jhoblitt/pitmaster-claude/compare/v1.2.0...v1.2.1) (2026-12-24)

### Documentation

* **skill:** describe remove and restore ([0f93736](https://github.com/jhoblitt/pitmaster-claude/commit/0f93736f169002e14b9eea8b6606a549b91738fb))


## What's Changed
* docs(skill): describe remove and restore by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/15

## [1.2.0](https://github.com/jhoblitt/pitmaster-claude/compare/v1.1.0...v1.2.0) (2026-12-23)

### Features

* **board:** draw every group at one scale when one outgrows its row ([ae8e45e](https://github.com/jhoblitt/pitmaster-claude/commit/ae8e45e07131fd5fb0e4a05e9f2ab0bd95ee91b2))

### Bug Fixes

* **board:** leave a removed task out of the groups and count it apart ([0b0b840](https://github.com/jhoblitt/pitmaster-claude/commit/0b0b840e363e60927b932bd4634d24135ead2d64))


## What's Changed
* feat(board): scale the group rows to fit, and count removed tasks apart by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/14

## [1.1.0](https://github.com/jhoblitt/pitmaster-claude/compare/v1.0.3...v1.1.0) (2026-12-23)

### Features

* **board:** add a side panel that keeps the board in view ([01729b4](https://github.com/jhoblitt/pitmaster-claude/commit/01729b42c8ed1b69c0643978a77aa72dc2eecd6d))


## What's Changed
* feat(board): add a side panel that keeps the board in view by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/13

## [1.0.3](https://github.com/jhoblitt/pitmaster-claude/compare/v1.0.2...v1.0.3) (2026-12-21)

### Documentation

* **skill:** describe the init refusal and the accepted refusal ([1fa1a0f](https://github.com/jhoblitt/pitmaster-claude/commit/1fa1a0faebbbcc13cd68fe6c321aaac5f0b2f5b9))
* **skill:** record on a task already done is refused as accepted ([154cd35](https://github.com/jhoblitt/pitmaster-claude/commit/154cd35001656a9bcd6495533bd88f5a850acedf))


## What's Changed
* docs(skill): describe the init refusal and the accepted refusal by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/12

## [1.0.2](https://github.com/jhoblitt/pitmaster-claude/compare/v1.0.1...v1.0.2) (2026-12-21)

### Documentation

* **skill:** close the gaps a trial of the --force rule found ([f18eac1](https://github.com/jhoblitt/pitmaster-claude/commit/f18eac1af3c2ca98a6ae3c185e268caf8e135351))


## What's Changed
* docs(skill): close the gaps a trial of the --force rule found by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/11

## [1.0.1](https://github.com/jhoblitt/pitmaster-claude/compare/v1.0.0...v1.0.1) (2026-12-21)

### Documentation

* **skill:** no --force reaches unadded, so it is in neither list ([f776e57](https://github.com/jhoblitt/pitmaster-claude/commit/f776e5763e93934369e8d08c1c2c506fb141b24b))


## What's Changed
* docs(skill): no --force reaches unadded, so it is in neither list by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/10

## [1.0.0](https://github.com/jhoblitt/pitmaster-claude/compare/v0.1.3...v1.0.0) (2026-12-21)

### ⚠ BREAKING CHANGES

* **skill:** an override is --force <reason> on the act, not a force verb

### Bug Fixes

* **skill:** an override is --force <reason> on the act, not a force verb ([adb26af](https://github.com/jhoblitt/pitmaster-claude/commit/adb26afec2613becca25f20b783ce0dbdcc7a751))
* **skill:** name a refusal for the fact, not for the gate that saw it ([93a12f6](https://github.com/jhoblitt/pitmaster-claude/commit/93a12f6166545769031647d90a336a89daab4c39))

### Documentation

* an override is a flag on the act, and the skill says how far one reaches ([17e0074](https://github.com/jhoblitt/pitmaster-claude/commit/17e0074629ca7298a8864db4885c4c2bc6bbb1d5))
* say that the skill carries the freshness report ([426f58c](https://github.com/jhoblitt/pitmaster-claude/commit/426f58cb49e1804dd3efe89cee376788c2ca2696))
* **skill:** rule 5 forbids the reflex, not the flag ([b4737f0](https://github.com/jhoblitt/pitmaster-claude/commit/b4737f0a107526970b70257acf265c1a8587798c))
* **skill:** say how far a waiver reaches, and what declaring an edge refuses ([7a156bc](https://github.com/jhoblitt/pitmaster-claude/commit/7a156bc38cd0d6cb31fbadef10f44a70c6458e03))


## What's Changed
* The force verb is a --force flag, and a waiver's reach now depends on the fact by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/9
* chore(deps): bump the github-actions group with 3 updates by @dependabot[bot] in https://github.com/jhoblitt/pitmaster-claude/pull/5

## [0.1.3](https://github.com/jhoblitt/pitmaster-claude/compare/v0.1.2...v0.1.3) (2026-12-21)

### Documentation

* **skill:** a gate line cuts the criterion's text, and never the name ([8c981f7](https://github.com/jhoblitt/pitmaster-claude/commit/8c981f718d4c2bcc56b241e3135505626e18d5ff))
* **skill:** say how fresh a board is, and what its counts cannot say ([0de2ca7](https://github.com/jhoblitt/pitmaster-claude/commit/0de2ca76cb71f15bcc9e5cef3196eef76a03e1ae))
* **skill:** say that --attest repeats ([49daefc](https://github.com/jhoblitt/pitmaster-claude/commit/49daefceed9586790d8126c5984c0ea13bc44346))


## What's Changed
* docs(skill): freshness, what a gate line cuts, and a repeatable flag by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/8

## [0.1.2](https://github.com/jhoblitt/pitmaster-claude/compare/v0.1.1...v0.1.2) (2026-12-21)

### Documentation

* **readme:** name the two things the skill now settles for an agent ([b5bd77e](https://github.com/jhoblitt/pitmaster-claude/commit/b5bd77ec6efa92338aa602cecc6ae8f670f40b1f))
* **skill:** say that shipped is a state some tasks never enter ([c900497](https://github.com/jhoblitt/pitmaster-claude/commit/c900497a49924ca87cb281b71b332ea4141b74c5))
* **skill:** say what kind of obligation each criterion is ([c9f3f96](https://github.com/jhoblitt/pitmaster-claude/commit/c9f3f96cdffdc258c28a1d7af392e13fc656f046))
* **skill:** the warning a write gives is right, and say what to do about it ([d0f8411](https://github.com/jhoblitt/pitmaster-claude/commit/d0f84115898eb6163035e402fa00457cd48b95bf))


## What's Changed
* docs(skill): the obligation word, the --attest warning, and shipped by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/7

## [0.1.1](https://github.com/jhoblitt/pitmaster-claude/compare/v0.1.0...v0.1.1) (2026-12-18)

### Bug Fixes

* **plugin:** describe the verbs and gates the tool actually has ([03f4ed3](https://github.com/jhoblitt/pitmaster-claude/commit/03f4ed3b3ff9dc95ac57ce43b4021ec3d2486811))
* **skill:** close a criterion only a person can settle with force ([d91154f](https://github.com/jhoblitt/pitmaster-claude/commit/d91154f3fd8ddc2345eed7ced4df0140e39453f2))
* **skill:** make the never-rules say who observed, and which force they forbid ([3324675](https://github.com/jhoblitt/pitmaster-claude/commit/3324675e04c54a6e2b2bd26c65a7841a54766a63))
* **skill:** name the key for the worktree check, and give the actor a shape ([6490a8c](https://github.com/jhoblitt/pitmaster-claude/commit/6490a8cd08da746fb881ed84608a9b72ce7f4a17))
* **skill:** plan a criterion of your own beside somebody else's judgment ([da4832a](https://github.com/jhoblitt/pitmaster-claude/commit/da4832a1e25aa9c88f47f6ba22d50ada4783930a))
* **skill:** put the discriminator in the heading: whose look, not whether ([af42f92](https://github.com/jhoblitt/pitmaster-claude/commit/af42f9289d0b5fce30273e5b7d600418d6790ada))
* **skill:** rewrite the pitmaster skill against the tool as it is ([4704f08](https://github.com/jhoblitt/pitmaster-claude/commit/4704f088d83a0649983f27be5cacd50bc102d9d5))
* **skill:** say that a re-recorded result names the tree it supersedes ([3dbc6b9](https://github.com/jhoblitt/pitmaster-claude/commit/3dbc6b9fd7a9215bb3ac23484803275b1ad7c39f))
* **skill:** say that a verb's input file is scratch, and three smaller things ([6e89f74](https://github.com/jhoblitt/pitmaster-claude/commit/6e89f74da949b68fc1b0b001b541ab790cd65ef0))
* **skill:** say which form of a result can name a tree ([3b1c87b](https://github.com/jhoblitt/pitmaster-claude/commit/3b1c87b1ad3a01e469d67a2a8e358ed402b5fc01))
* **skill:** state the surfaces it was leaving an agent to guess at ([6085e11](https://github.com/jhoblitt/pitmaster-claude/commit/6085e1123911137fe8a9156557bba6d329074232))

### Documentation

* **readme:** describe the skill the plugin now ships ([7c419bf](https://github.com/jhoblitt/pitmaster-claude/commit/7c419bf523a46b2dca9baff7e44e365bc8074727))
* **readme:** say what the skill now states rather than defers ([8640fc3](https://github.com/jhoblitt/pitmaster-claude/commit/8640fc33a149f5ed22f2d2b1f8141ec0709a571f))


## What's Changed
* fix(skill): rewrite the pitmaster skill against the tool as it is by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/6

## [0.1.0](https://github.com/jhoblitt/pitmaster-claude/compare/v0.0.0...v0.1.0) (2026-12-10)

### Features

* add the pitmaster plugin and its marketplace ([b6ccdca](https://github.com/jhoblitt/pitmaster-claude/commit/b6ccdca3975a89a92d8269977f2e6f8e178a2d0e))

### Bug Fixes

* **ci:** make the notes script executable and seed the 0.x line ([da92031](https://github.com/jhoblitt/pitmaster-claude/commit/da92031c4041845e8562a491d10887f8429745df))
* **ci:** omit previous_tag_name when the tag is not on the remote yet ([13e6138](https://github.com/jhoblitt/pitmaster-claude/commit/13e613827db9ecbf52775baabbbea5136b3b0617))


## What's Changed
* chore: initialise the repository by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/1
* fix(ci): make the notes script executable and seed the 0.x line by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/3
* chore(deps): bump the github-actions group with 6 updates by @dependabot[bot] in https://github.com/jhoblitt/pitmaster-claude/pull/2
* fix(ci): omit previous_tag_name when the tag is not on the remote yet by @jhoblitt in https://github.com/jhoblitt/pitmaster-claude/pull/4

## New Contributors
* @jhoblitt made their first contribution in https://github.com/jhoblitt/pitmaster-claude/pull/1
* @dependabot[bot] made their first contribution in https://github.com/jhoblitt/pitmaster-claude/pull/2
