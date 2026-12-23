// Reads the YAML pitmaster writes, and nothing wider.
//
// pitmaster has one machine rendering, YAML, and no JSON by decision, and a
// hooks module has no YAML reader to call. What pitmaster emits is a narrow
// dialect, fixed by its one encoder: block mappings and sequences indented by
// two, one line per plain or quoted scalar (the encoder never folds a line),
// a literal block for a string holding a newline, and a key too long for one
// line written `? key` with its value under it as `: value`. This reads that
// dialect and refuses the rest of YAML by name -- flow collections, folded
// blocks, anchors, a key that is not a scalar -- so a document it cannot read
// is an error the pane reports, never a board drawn wrong.
//
// Scalars come back as text. `true`, `12` and `in_step` are the strings they
// are written as: the caller knows which key holds a count and which a title,
// and a title that reads `12` arrives quoted and comes back the same string.
// Only an absent value, `null` and `~` are null.

export type Doc = string | null | Doc[] | Map<string, Doc>

const MAX_DEPTH = 16

const ESCAPES: Record<string, string> = {
  '0': '\0',
  a: '\x07',
  b: '\b',
  t: '\t',
  '\t': '\t',
  n: '\n',
  v: '\v',
  f: '\f',
  r: '\r',
  e: '\x1b',
  ' ': ' ',
  '"': '"',
  '/': '/',
  '\\': '\\',
  N: '\u0085',
  _: '\u00a0',
  L: '\u2028',
  P: '\u2029',
}

const HEX_WIDTH: Record<string, number> = { x: 2, u: 4, U: 8 }

export function readDocument(source: string): Doc {
  const lines = source.split('\n')
  let at = 0
  // The line a value being read began on: `at` is past it by then.
  let row = 0

  const fail = (why: string, line = row): never => {
    throw new Error(`line ${line + 1}: ${why}`)
  }

  const indentOf = (line: string): number => {
    let width = 0
    while (line[width] === ' ') {
      width += 1
    }
    if (line[width] === '\t') {
      fail('a tab in the indentation', at)
    }

    return width
  }

  const isBlank = (line: string): boolean => {
    const text = line.trim()

    return text === '' || text.startsWith('#')
  }

  const skipBlank = (): void => {
    while (at < lines.length && isBlank(lines[at]!)) {
      at += 1
    }
  }

  const isDash = (text: string): boolean => text === '-' || text.startsWith('- ')

  // The quoted string starting at text[0], and the index just past it.
  const quoted = (text: string): [string, number] => {
    const mark = text[0]
    let out = ''
    let i = 1
    while (i < text.length) {
      const c = text[i]!
      if (c === mark) {
        if (mark === "'" && text[i + 1] === "'") {
          out += "'"
          i += 2
          continue
        }

        return [out, i + 1]
      }
      if (mark === "'" || c !== '\\') {
        out += c
        i += 1
        continue
      }
      const escape = text[i + 1] ?? ''
      i += 2
      const width = HEX_WIDTH[escape]
      if (width !== undefined) {
        const digits = text.slice(i, i + width)
        const code = /^[0-9a-fA-F]+$/.test(digits) && digits.length === width ? parseInt(digits, 16) : -1
        if (code < 0 || code > 0x10ffff) {
          fail(`an escape \\${escape}${digits} that names no character`)
        }
        out += String.fromCodePoint(code)
        i += width
        continue
      }
      const plain = ESCAPES[escape]
      if (plain === undefined) {
        fail(`an escape \\${escape} YAML does not have`)
      }
      out += plain
    }

    return fail('a quoted string that does not end on its line')
  }

  // A key and what follows its colon, or null when the text is not `key: ...`.
  const keyed = (text: string): [string, string] | null => {
    if (text[0] === '"' || text[0] === "'") {
      const [key, end] = quoted(text)
      if (text[end] !== ':' || (end + 1 < text.length && text[end + 1] !== ' ')) {
        return null
      }

      return [key, text.slice(end + 1).trimStart()]
    }
    for (let i = 0; i < text.length; i += 1) {
      if (text[i] === ':' && (i + 1 === text.length || text[i + 1] === ' ')) {
        return [text.slice(0, i), text.slice(i + 1).trimStart()]
      }
    }

    return null
  }

  // The encoder writes a key past its one-line limit on a line of its own.
  const isLongKey = (text: string): boolean => text === '?' || text.startsWith('? ')

  const opensMapping = (text: string): boolean => isLongKey(text) || keyed(text) !== null

  // The lines of a literal block under a node indented by `parent`.
  const block = (header: string, parent: number): string => {
    const hints = /^\|([+-]?)([1-9]?)([+-]?)$/.exec(header.trimEnd())
    if (hints === null) {
      return fail(`a block scalar header ${header} this does not read`)
    }
    const chomp = hints[1] || hints[3] || ''
    let indent = hints[2] ? parent + Number(hints[2]) : -1
    const out: string[] = []
    while (at < lines.length) {
      const line = lines[at]!
      if (line.trim() === '') {
        out.push(indent < 0 ? '' : line.slice(indent))
        at += 1
        continue
      }
      const width = indentOf(line)
      if (indent < 0) {
        if (width <= parent) {
          break
        }
        indent = width
      }
      if (width < indent) {
        break
      }
      out.push(line.slice(indent))
      at += 1
    }
    const text = out.length === 0 ? '' : `${out.join('\n')}\n`
    if (chomp === '+') {
      return text
    }
    // By index, not by a pattern anchored at the end: a backtracking matcher
    // retries that from every newline of a run, and a title can hold as long
    // a run as its author likes.
    let end = text.length
    while (end > 0 && text[end - 1] === '\n') {
      end -= 1
    }
    const stripped = text.slice(0, end)

    return chomp === '-' || stripped === '' ? stripped : `${stripped}\n`
  }

  // The scalar written after a key or a dash; `at` is already past its line.
  const scalar = (text: string, parent: number): Doc => {
    const first = text[0]
    if (first === '!') {
      const space = text.indexOf(' ')
      if (space < 0) {
        return text
      }
      const value = scalar(text.slice(space + 1).trimStart(), parent)

      return typeof value === 'string' ? `${text.slice(0, space)} ${value}` : fail('a tag on a value that is not text')
    }
    if (first === '|') {
      return block(text, parent)
    }
    if (first === '>') {
      return fail('a folded block, which pitmaster does not write')
    }
    if (first === '"' || first === "'") {
      const [value, end] = quoted(text)
      if (!isBlank(text.slice(end))) {
        fail('text after a quoted string ends')
      }

      return value
    }
    const plain = text.trimEnd()
    if (plain === '[]') {
      return []
    }
    if (plain === '{}') {
      return new Map()
    }
    if (first === '[' || first === '{') {
      return fail('a flow collection, which pitmaster does not write')
    }
    if (first === '&' || first === '*') {
      return fail('an anchor or an alias, which pitmaster does not write')
    }

    return plain === 'null' || plain === '~' ? null : plain
  }

  // What stands under a key, or a dash, that has nothing on its own line.
  const child = (parent: number, depth: number, underKey: boolean): Doc => {
    skipBlank()
    if (at >= lines.length) {
      return null
    }
    const line = lines[at]!
    const width = indentOf(line)
    if (width > parent) {
      return node(width, depth + 1)
    }
    // A sequence may sit at its key's own indentation.
    if (underKey && width === parent && isDash(line.slice(width))) {
      return sequence(width, depth + 1)
    }

    return null
  }

  const sequence = (indent: number, depth: number): Doc[] => {
    const items: Doc[] = []
    for (;;) {
      skipBlank()
      if (at >= lines.length) {
        break
      }
      const line = lines[at]!
      const width = indentOf(line)
      const text = line.slice(width)
      if (width < indent || (width === indent && !isDash(text))) {
        break
      }
      row = at
      if (width > indent) {
        fail('a line indented further than the sequence it is in')
      }
      const rest = text.slice(1).trimStart()
      if (rest === '') {
        at += 1
        items.push(child(indent, depth, false))
        continue
      }
      if (isDash(rest)) {
        fail('a sequence written inside a dash, which pitmaster does not write')
      }
      const column = width + (text.length - rest.length)
      if (opensMapping(rest)) {
        // The mapping an item opens on its dash: read it where its keys stand.
        lines[at] = ' '.repeat(column) + rest
        items.push(mapping(column, depth + 1))
        continue
      }
      at += 1
      items.push(scalar(rest, indent))
    }

    return items
  }

  const mapping = (indent: number, depth: number): Map<string, Doc> => {
    const map = new Map<string, Doc>()
    for (;;) {
      skipBlank()
      if (at >= lines.length) {
        break
      }
      const line = lines[at]!
      const width = indentOf(line)
      const text = line.slice(width)
      // The encoder ends a document on `...` when its last value is a block
      // that keeps its trailing lines.
      if (width < indent || (width === 0 && text.trimEnd() === '...')) {
        break
      }
      row = at
      if (width > indent) {
        fail('a line indented further than the mapping it is in')
      }
      let pair = isDash(text) || isLongKey(text) ? null : keyed(text)
      at += 1
      if (isLongKey(text)) {
        const key = text === '?' ? null : scalar(text.slice(1).trimStart(), indent)
        if (typeof key !== 'string') {
          return fail('a key that is not a scalar')
        }
        skipBlank()
        const under = at < lines.length && indentOf(lines[at]!) === indent ? lines[at]!.slice(indent) : ''
        if (under !== ':' && !under.startsWith(': ')) {
          return fail(`the key ${JSON.stringify(key)} with no value under it`)
        }
        at += 1
        pair = [key, under.slice(1).trimStart()]
      }
      if (pair === null) {
        return fail('a line that is not a key and its value')
      }
      const [key, rest] = pair
      if (map.has(key)) {
        fail(`the key ${JSON.stringify(key)} a second time`)
      }
      map.set(key, rest === '' ? child(indent, depth, true) : scalar(rest, indent))
    }

    return map
  }

  const node = (indent: number, depth: number): Doc => {
    if (depth > MAX_DEPTH) {
      fail(`a document nested deeper than ${MAX_DEPTH}`)
    }
    const text = lines[at]!.slice(indent)

    return isDash(text) ? sequence(indent, depth) : mapping(indent, depth)
  }

  skipBlank()
  if (at < lines.length && lines[at]!.trimEnd() === '---') {
    at += 1
    skipBlank()
  }
  if (at >= lines.length) {
    return null
  }
  const head = lines[at]!
  const width = indentOf(head)
  row = at
  let doc: Doc
  if (isDash(head.slice(width)) || opensMapping(head.slice(width))) {
    doc = node(width, 0)
  } else {
    at += 1
    doc = scalar(head.slice(width), -1)
  }
  skipBlank()
  if (at < lines.length && lines[at]!.trimEnd() === '...') {
    at += 1
    skipBlank()
  }
  if (at < lines.length) {
    fail('a line after the document ended', at)
  }

  return doc
}
