import { createHash } from 'node:crypto'

export type Role = 'host' | 'audience' | 'unlabeled'
export type Line = { at: string; role: Role; text: string }
export type Session = { title: string; request: string; lines: Line[] }
export type Evidence = { line: number; at: string; text: string }
export type Selection = { line: number; quote: string }
export type Chapter = { index: number; rows: Evidence[] }
export type Proposal = { selections: Selection[] }

export function check(ok: unknown, code: string): asserts ok {
  if (!ok) throw new Error(code)
}

export function record(value: unknown, keys: string[]): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value), 'SCHEMA')
  check(Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key)), 'SCHEMA')
}

function field(value: unknown, limit: number): string {
  check(typeof value === 'string' && value.trim().length && value.length <= limit, 'TEXT')
  return value
}

export function parseSession(value: unknown): Session {
  record(value, ['title', 'request', 'lines'])
  check(Array.isArray(value.lines) && value.lines.length > 0 && value.lines.length <= 10_000, 'LINES')
  let previous = ''
  const lines = value.lines.map((row): Line => {
    record(row, ['at', 'role', 'text'])
    const { at, role } = row
    check(typeof at === 'string' && /^\d\d:[0-5]\d$/.test(at) && at >= previous, 'TIME')
    previous = at
    check(role === 'host' || role === 'audience' || role === 'unlabeled', 'ROLE')
    return { at, role, text: field(row.text, 1_000) }
  })
  return { title: field(value.title, 80), request: field(value.request, 100), lines }
}

export function parseProposal(value: unknown): Proposal {
  record(value, ['selections'])
  check(Array.isArray(value.selections) && value.selections.length > 0 &&
    value.selections.length <= 10_000, 'SELECTIONS')
  return { selections: value.selections.map(item => {
    record(item, ['line', 'quote'])
    check(typeof item.line === 'number' && Number.isSafeInteger(item.line) && item.line > 0, 'LINE')
    return { line: item.line, quote: field(item.quote, 1_000) }
  }) }
}

export function sha(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

export function json(value: unknown): string {
  return JSON.stringify(value, null, 2) + '\n'
}
