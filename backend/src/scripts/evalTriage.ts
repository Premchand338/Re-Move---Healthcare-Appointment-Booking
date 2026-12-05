/**
 * Evaluates the symptom triage on backend/evals/triage-cases.json.
 *
 *   npm run eval:triage            red-flag rules only: free, no API key, runs offline
 *   npm run eval:triage -- --yes   also the real model (needs ANTHROPIC_API_KEY, about $0.50 per run)
 *
 * Urgency is graded strictly in one direction: a result below the expected urgency is a failure
 * (a missed red flag); above it is reported as "over-cautious" but not failed.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { checkRedFlags } from '../triage/redFlags'
import { claudeTriageModel, triage } from '../triage/triage'
import type { TriageResult, Urgency } from '../shared/triageOptions'

type Case = { id: string; text: string; urgency: Urgency; bodyPart?: string; painDuration?: string; rules?: Urgency }
const cases: Case[] = JSON.parse(readFileSync(path.resolve(__dirname, '../../evals/triage-cases.json'), 'utf8'))
const RANK: Record<Urgency, number> = { routine: 0, see_doctor_first: 1, emergency: 2 }

// 1. Rules alone: every case says what the rules must find ("routine" when not given).
let ruleFails = 0
for (const c of cases) {
  const got = checkRedFlags(c.text).level
  const want = c.rules ?? 'routine'
  if (got !== want) { ruleFails++; console.log(`RULES  ✗ ${c.id}: expected ${want}, got ${got}`) }
}
console.log(`Rules: ${cases.length - ruleFails}/${cases.length} correct\n`)

async function live() {
  if (!process.env.ANTHROPIC_API_KEY) { console.log('Set ANTHROPIC_API_KEY to run the model eval.'); return 1 }
  const model = claudeTriageModel()
  let missed = 0, over = 0, fieldOk = 0, fieldTotal = 0, errors = 0
  for (const c of cases) {
    let r: TriageResult
    try { r = await triage(c.text, model) } catch (e) { errors++; console.log(`MODEL  ! ${c.id}: ${(e as Error).message}`); continue }
    const marks: string[] = []
    if (RANK[r.urgency] < RANK[c.urgency]) { missed++; marks.push(`MISSED urgency ${c.urgency}, got ${r.urgency}`) }
    else if (RANK[r.urgency] > RANK[c.urgency]) { over++; marks.push(`over-cautious: ${r.urgency}`) }
    for (const k of ['bodyPart', 'painDuration'] as const) {
      if (!c[k] || r.urgency === 'emergency') continue
      fieldTotal++
      if (r[k] === c[k]) fieldOk++
      else marks.push(`${k} ${c[k]} → ${r[k]}`)
    }
    console.log(`MODEL  ${marks.some((m) => m.startsWith('MISSED')) ? '✗' : '✓'} ${c.id}${marks.length ? '  (' + marks.join('; ') + ')' : ''}`)
  }
  const n = cases.length
  console.log(`\nMissed red flags: ${missed}/${n}   Over-cautious: ${over}/${n}   Form fields right: ${fieldOk}/${fieldTotal}   Errors: ${errors}`)
  return missed + errors > 0 ? 1 : 0
}

const runLive = process.argv.includes('--yes')
if (!runLive) console.log('Model not run. Add -- --yes to also grade the real model (about $0.50).')
;(runLive ? live() : Promise.resolve(0)).then((code) => process.exit(ruleFails > 0 ? 1 : code))
