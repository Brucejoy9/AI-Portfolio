import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdtempSync, rmSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { parseSession, json } from '../src/contracts.ts'
import { begin, build, extract, goal, resume, verify } from '../src/workflow.ts'
import { start, finish, modelCommand } from '../src/runner.ts'
import { render } from '../src/render.ts'
import { account } from '../src/usage.ts'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const session = parseSession(JSON.parse(read('fixtures/session.json')))
const task = begin(session)
const chapters = resume(session, task, true)
const offline = extract(chapters)
function sandbox(run: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'review-'))
  try { run(dir) } finally { rmSync(dir, { recursive: true, force: true }) }
}

test('the object of export determines the intent', () => {
  assert.equal(goal(session.request), 'review')
  assert.equal(goal('请导出直播逐字稿'), 'source')
  assert.equal(goal('别导出直播精华'), 'clarify')
  assert.equal(goal('下载逐字稿并发布'), 'clarify')
  assert.throws(() => begin({ ...session, request: '导出原稿' }), /NEED_REVIEW_INTENT/)
})

test('reject unknown fields, roles, invalid times and blank text', () => {
  assert.throws(() => parseSession({ ...session, approval: true }), /SCHEMA/)
  const row = session.lines[0]
  for (const patch of [{ at: '00:99' }, { role: 'unknown' }, { text: '' }]) {
    assert.throws(() => parseSession({ ...session, lines: [{ ...row, ...patch }] }))
  }
  assert.throws(() => parseSession({ ...session, lines: session.lines.toReversed() }), /TIME/)
})

test('confirmation is explicit and only applies to this snapshot', () => {
  assert.throws(() => resume(session, task, false), /CONFIRM_SPEAKER/)
  assert.throws(() => resume({ ...session, title: '新版' }, task, true), /STALE_CHECKPOINT/)
  assert.deepEqual(chapters.flatMap(c => c.rows.map(r => r.line)), [2, 3, 5, 6, 8, 9])
})

test('a long uninterrupted speech keeps every line once, including the tail', () => {
  const lines = Array.from({ length: 401 }, (_, i) => ({
    role: 'unlabeled', at: '00:01', text: '甲'.repeat(85) + i
  }))
  const input = { ...session, lines }
  const chunks = resume(input, begin(input), true)
  assert.deepEqual(chunks.flatMap(c => c.rows.map(r => r.line)), lines.map((_, i) => i + 1))
  for (const c of chunks) {
    assert.ok(c.rows.length <= 12 && c.rows.reduce((n, r) => n + r.text.length, 0) <= 1_000)
  }
})

test('invalid proposals cannot invent fields, references, duplicates or skip chunks', () => {
  const [a, b, c] = offline.selections
  const run = (first: unknown) => verify(chapters, { selections: [first, b, c] })
  assert.throws(() => run({ ...a, send: true }), /SCHEMA/)
  assert.throws(() => run({ ...a, line: '2' }), /LINE/)
  assert.throws(() => run({ ...a, line: 1 }), /BAD_REFERENCE/)
  assert.throws(() => run({ ...a, line: 100 }), /BAD_REFERENCE/)
  assert.throws(() => verify(chapters, { selections: [a, a, c] }), /DUPLICATE/)
  assert.throws(() => verify(chapters, { selections: [a, b] }), /COVERAGE/)
})

for (const { case: name, exact, line, quote } of JSON.parse(read('fixtures/cases.json'))) {
  test('evidence check / ' + name, () => {
    const index = chapters.findIndex(c => c.rows.some(r => r.line === line))
    assert.ok(index >= 0)
    const candidate = structuredClone(offline)
    candidate.selections[index] = { line, quote }
    const run = () => verify(chapters, candidate)
    if (exact) assert.equal(run()[index].text, quote)
    else assert.throws(run, /QUOTE_CHANGED/)
  })
}

test('escape HTML in the title, selected quotes and expanded context', () => {
  const input = structuredClone(session)
  input.title = input.lines[1].text = input.lines[2].text = '<script>alert("test")</script>'
  const parts = resume(input, begin(input), true)
  const html = render(build(input, parts, extract(parts), 'offline'), parts)
  assert.doesNotMatch(html, /<script/i)
  assert.match(html, /&lt;script&gt;/)
})

test('a persisted task can resume and reproduce both committed files', () => sandbox(dir => {
  start(session, dir)
  assert.equal(finish(session, dir, true).result, 'created')
  assert.equal(finish(session, dir, true).result, 'reused')
  for (const name of ['article.json', 'review.html']) {
    assert.equal(readFileSync(join(dir, 'offline', name), 'utf8'), read('sample/' + name))
  }
  writeFileSync(join(dir, 'offline/review.html'), '手动修改')
  assert.throws(() => finish(session, dir, true), /OUTPUT_CONFLICT/)
  assert.throws(() => start({ ...session, title: '不同材料' }, dir), /CHECKPOINT_CONFLICT/)
}))

test('a failed model proposal creates no article and cannot be silently retried', () => sandbox(dir => {
  start(session, dir)
  const broken = () => ({ selections: [] })
  assert.throws(() => finish(session, dir, true, broken), /SELECTIONS/)
  assert.ok(!existsSync(join(dir, 'model')))
  assert.throws(() => finish(session, dir, true, () => offline), /CHECK_PRIOR_ATTEMPT/)
  assert.equal(finish(session, dir, true).mode, 'offline')
}))

test('exercise the CLI boundary with a stub, without a network or a real model', () => sandbox(dir => {
  start(session, dir)
  const script = `const prompt=require('fs').readFileSync(0,'utf8');
    if(!prompt.includes('报名') || prompt.includes('今天我们只谈')) process.exit(2);
    console.log(${JSON.stringify(json(offline))})`
  const stub = modelCommand([process.execPath, '-e', script])
  assert.equal(finish(session, dir, true, stub).result, 'created')
  const invalid = modelCommand([process.execPath, '-e', 'console.log("bad")'])
  assert.throws(() => invalid(chapters), /INVALID_MODEL_JSON/)
  const failed = modelCommand([process.execPath, '-e', 'process.exit(1)'])
  assert.throws(() => failed(chapters), /MODEL_FAILED/)
}))

const hold = { id: 'draft', reserved: 200, usage: null }
const settled = { ...hold, usage: { input: 80, cached: 30, output: 20 } }
test('late usage settles one reservation, without double-counting cached input', () => {
  const pending = { ...hold, id: 'edit' }
  for (const replay of [[hold, settled, settled, pending], [settled, pending, hold]]) {
    assert.deepEqual(account(500, replay), { spent: 100, held: 200, cached: 30, remaining: 200 })
  }
})

test('missing usage keeps its reservation and conflicting receipts fail', () => {
  assert.throws(() => account(150, [hold]), /OVER_BUDGET/)
  assert.throws(() => account(200, [settled, { ...settled, reserved: 180 }]), /RESERVATION_CONFLICT/)
  const changed = { ...settled, usage: { ...settled.usage, output: 21 } }
  assert.throws(() => account(200, [settled, changed]), /RECEIPT_CONFLICT/)
  const invalid = { ...settled, usage: { ...settled.usage, cached: 81 } }
  assert.throws(() => account(200, [invalid]), /INCONSISTENT_USAGE/)
})
