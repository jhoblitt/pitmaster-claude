# pitmaster-claude

Claude Code plugin for [pitmaster](https://github.com/jhoblitt/pitmaster):
tracking task state in a git-backed event log, so a task is done because its
acceptance obligations were checked rather than because its pull requests
merged.

[![workflow-lint](https://github.com/jhoblitt/pitmaster-claude/actions/workflows/workflow-lint.yml/badge.svg)](https://github.com/jhoblitt/pitmaster-claude/actions/workflows/workflow-lint.yml)

## Install

```
/plugin marketplace add jhoblitt/pitmaster-claude
/plugin install pitmaster@pitmaster-claude
```

The plugin drives the `pitmaster` binary; install it separately from
[jhoblitt/pitmaster](https://github.com/jhoblitt/pitmaster).

## Usage

The skill fires when task state comes up: registering or claiming a task,
recording what acceptance checked, marking one done, or asking what is in
flight, ready or blocked. Its one standing rule is that status is read from
the tool rather than derived by hand.

## Status

Pre-release. The plugin version stays at `0.0.0` until pitmaster implements
the verbs the skill describes.

## License

Apache-2.0
