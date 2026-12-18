import { readFileSync } from 'node:fs'
import { check, parseSession } from './contracts.ts'
import { begin, resume, verify, extract } from './workflow.ts'

const data = (name: string) => JSON.parse(readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), 'utf8'))
const input = parseSession(data('session'))
const chapters = resume(input, begin(input), true)

// Deliberately weak baseline: compare the multiset of digit strings, ignoring order and units.
const numbers = (s: string) => JSON.stringify((s.match(/[\d,]+/g) ?? []).sort())
const label = (ok: boolean) => ok ? '通过' : '拒绝'
console.log('| 样本 | 仅比数字 | 整行核对 |')
console.log('| --- | --- | --- |')
for (const { line, quote, exact, case: name } of data('cases')) {
  const candidate = extract(chapters)
  const index = chapters.findIndex(c => c.rows.some(r => r.line === line))
  check(index >= 0, 'FIXTURE')
  candidate.selections[index] = { line, quote }
  const baseline = numbers(input.lines[line - 1].text) === numbers(quote)
  let passed = true
  try {
    verify(chapters, candidate)
  } catch (e) {
    if (!(e instanceof Error) || e.message !== 'QUOTE_CHANGED') throw e
    passed = false
  }
  check(exact === passed, 'UNEXPECTED_RESULT')
  console.log(`| ${name} | ${label(baseline)} | ${label(passed)} |`)
}
