import { check, record } from './contracts.ts'

type Receipt = { input: number; cached: number; output: number }
type Attempt = { id: string; reserved: number; usage: Receipt | null }

function count(x: unknown): number {
  check(typeof x === 'number' && Number.isSafeInteger(x) && x >= 0, 'INVALID_COUNT')
  return x
}

// In this exercise, cached tokens are a subset of input. Count them exactly once.
function parse(value: unknown): Attempt {
  record(value, ['id', 'reserved', 'usage'])
  const { id, usage } = value
  const reserved = count(value.reserved)
  check(typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id) && reserved > 0, 'ATTEMPT')
  if (usage === null) return { id, reserved, usage }
  record(usage, ['input', 'cached', 'output'])
  const input = count(usage.input), cached = count(usage.cached), output = count(usage.output)
  check(cached <= input && input + output <= reserved, 'INCONSISTENT_USAGE')
  return { id, reserved, usage: { input, cached, output } }
}

// Replay a local journal. A late receipt can settle a hold, even if events arrive out of order.
export function account(limit: number, events: readonly unknown[]) {
  const ledger = new Map<string, Attempt>()
  for (const value of events) {
    const next = parse(value)
    const prev = ledger.get(next.id)
    if (prev) {
      check(prev.reserved === next.reserved, 'RESERVATION_CONFLICT')
      if (!next.usage) continue
      if (prev.usage) check(JSON.stringify(prev.usage) === JSON.stringify(next.usage), 'RECEIPT_CONFLICT')
    }
    ledger.set(next.id, next)
  }
  let spent = 0, held = 0, cached = 0
  for (const { usage, reserved } of ledger.values()) {
    if (usage) {
      spent = count(spent + usage.input + usage.output)
      cached += usage.cached
    } else held = count(held + reserved)
  }
  const remaining = count(limit) - spent - held
  check(remaining >= 0, 'OVER_BUDGET')
  return { spent, held, cached, remaining }
}
