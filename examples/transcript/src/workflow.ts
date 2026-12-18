import { check, json, parseProposal, parseSession, sha } from './contracts.ts'
import type { Chapter, Evidence, Proposal, Session } from './contracts.ts'

// The request is a tiny grammar. Never route on the verb “export” alone.
export function goal(request: string): 'review' | 'source' | 'clarify' {
  const text = request.replace(/[，。！\s]/g, '')
  if (/^请?(?:下载|导出)(?:这场)?(?:直播)?的?(?:原稿|逐字稿)$/.test(text)) return 'source'
  if (/^请?(?:整理|导出)(?:这场)?直播的?(?:精华|摘要)(?:保留原文依据)?$/.test(text)) return 'review'
  return 'clarify'
}

export function begin(input: unknown) {
  const session = parseSession(input)
  check(goal(session.request) === 'review', 'NEED_REVIEW_INTENT')
  check(session.lines.some(row => row.role === 'unlabeled'), 'NO_SPEAKER_LINES')
  return {
    version: 1, source: sha(json(session)), status: 'awaiting-speaker',
    question: '本场所有无标签行是否来自同一主讲？主持和观众发言将被排除。'
  } as const
}

export function resume(input: unknown, snapshot: unknown, confirmed: boolean): Chapter[] {
  const session = parseSession(input)
  check(json(snapshot) === json(begin(session)), 'STALE_CHECKPOINT')
  check(confirmed, 'CONFIRM_SPEAKER')
  // Keep original line numbers, even when host or audience rows are removed.
  const chapters: Chapter[] = []
  let current: Chapter | undefined
  let size = 0
  session.lines.forEach((row, i) => {
    if (row.role !== 'unlabeled') {
      current = undefined
      return
    }
    if (!current || size + row.text.length > 1_000 || current.rows.length === 12) {
      current = { index: chapters.length + 1, rows: [] }
      chapters.push(current)
      size = 0
    }
    current.rows.push({ line: i + 1, at: row.at, text: row.text })
    size += row.text.length
  })
  return chapters
}

// One tool per chunk. The offline selector keeps the opening line, including caveats.
export function extract(chapters: Chapter[]): Proposal {
  return { selections: chapters.map(({ rows }) => ({ line: rows[0].line, quote: rows[0].text })) }
}

export function verify(chapters: Chapter[], raw: unknown): Evidence[] {
  const { selections } = parseProposal(raw)
  check(selections.length === chapters.length, 'COVERAGE')
  const seen = new Set<number>()
  return selections.map(({ line, quote }, i) => {
    check(!seen.has(line), 'DUPLICATE')
    seen.add(line)
    const source = chapters[i].rows.find(row => row.line === line)
    check(source, 'BAD_REFERENCE')
    // Strict extraction. Detects swaps and missing conditions without guessing semantics.
    check(source.text === quote, 'QUOTE_CHANGED')
    return source
  })
}

export function build(session: Session, chapters: Chapter[], raw: unknown, mode: 'offline' | 'model') {
  const quotes = verify(chapters, raw)
  return {
    format: 1, title: session.title, source: sha(json(session)), mode,
    status: 'needs-human-review', request: session.request,
    steps: ['identify-goal', 'confirm-speaker', 'segment', 'select', 'verify'],
    lines: session.lines.length, eligible: chapters.reduce((n, c) => n + c.rows.length, 0),
    chunks: chapters.length, quotes
  }
}
export type Article = ReturnType<typeof build>
