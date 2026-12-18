import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { start, finish, modelCommand } from './runner.ts'

const output = fileURLToPath(new URL('../out/', import.meta.url))
const [action, ...args] = process.argv.slice(2)
try {
  const input: unknown = JSON.parse(readFileSync(new URL('../fixtures/session.json', import.meta.url), 'utf8'))
  if (action === 'start' || action === 'demo') console.log(start(input, output))
  if (action === 'demo') console.log('演示脚本模拟对虚构材料的单人确认。')
  if (action === 'demo' || action === 'confirm' || action === 'confirm-model') {
    const model = action === 'confirm-model' ? modelCommand(args) : undefined
    const result = finish(input, output, true, model)
    console.log(JSON.stringify(result))
    console.log(`out/${result.mode}/review.html`)
  } else if (action !== 'start') {
    throw new Error('Use start, confirm, demo or confirm-model <program> [args...]')
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'FAILED')
  process.exitCode = 1
}
