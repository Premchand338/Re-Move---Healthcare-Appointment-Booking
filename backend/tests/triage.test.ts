import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { perUser, setTriageModel } from '../src/routes/triageRoutes'
import { checkRedFlags } from '../src/triage/redFlags'
import type { ModelTriage, TriageModel } from '../src/triage/triage'
import { TriageUnavailable } from '../src/triage/triage'
import { api, resetDb, user } from './helpers'

const routine: ModelTriage = {
  bodyPart: 'knee', painDuration: 'subacute', painScale: 6,
  aggravatingFactor: 'Going down stairs or slopes', primaryGoal: 'Get back to running or sport',
  urgency: 'routine', redFlags: [], noteForPhysio: 'Knee pain on stairs for 3 weeks after football.',
}
/** A fake model that records whether it was called. */
function fake(out: Partial<ModelTriage> | Error = {}) {
  const calls: string[] = []
  const model: TriageModel = {
    async run(text) {
      calls.push(text)
      if (out instanceof Error) throw out
      return { ...routine, ...out }
    },
  }
  return { model, calls }
}

describe('red-flag rules', () => {
  it.each([
    ['Back pain and I cannot control my bladder since yesterday', 'emergency'],
    ['kamar dard ke saath peshab par control nahi hai', 'emergency'],
    ['numbness in my groin and both legs feel weak', 'emergency'],
    ['shoulder pain with chest pain when climbing stairs', 'emergency'],
    ['seene mein dard aur left haath mein dard', 'emergency'],
    ['fell from the stairs and now I cannot stand on my ankle', 'emergency'],
    ['my speech is slurred and my face looks droopy', 'emergency'],
    ['knee pain with fever since 3 days', 'see_doctor_first'],
    ['kamar dard aur bukhar bhi hai', 'see_doctor_first'],
    ['neck pain with tingling in my right hand', 'see_doctor_first'],
    ['back pain at night, wakes me up, lost 6 kg without dieting', 'see_doctor_first'],
    ['knee pain on stairs, no fever, no numbness', 'routine'],
    ['ghutne mein dard, bukhar nahi hai', 'routine'],
    ['lower back stiffness after sitting at my desk all day', 'routine'],
  ])('%s -> %s', (text, level) => {
    expect(checkRedFlags(text).level).toBe(level)
  })
})

describe('POST /triage', () => {
  let auth: string
  beforeEach(async () => {
    await resetDb()
    auth = (await user('p@example.test', 'patient')).auth
  })
  afterEach(() => setTriageModel(null))
  // User ids restart with every test, so clear their counters too.
  beforeEach(() => { perUser.resetKey('user:1'); perUser.resetKey('user:2') })

  it('needs a login', async () => {
    setTriageModel(fake().model)
    expect((await api().post('/triage').send({ text: 'knee pain on stairs for weeks' })).status).toBe(401)
  })

  it('reports whether AI help is switched on', async () => {
    const off = await api().get('/triage/status')
    expect(off.body.data.enabled).toBe(Boolean(process.env.ANTHROPIC_API_KEY))
    setTriageModel(fake().model)
    expect((await api().get('/triage/status')).body.data.enabled).toBe(true)
  })

  it('rejects text that is too short or too long', async () => {
    setTriageModel(fake().model)
    expect((await api().post('/triage').set('Authorization', auth).send({ text: 'pain' })).status).toBe(400)
    expect((await api().post('/triage').set('Authorization', auth).send({ text: 'x'.repeat(801) })).status).toBe(400)
  })

  it('fills the form from the model for a routine description', async () => {
    const { model } = fake()
    setTriageModel(model)
    const res = await api().post('/triage').set('Authorization', auth).send({ text: 'seedhi utarte waqt ghutne mein dard, 3 hafte se' })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ urgency: 'routine', reasons: [], bodyPart: 'knee', painDuration: 'subacute', painScale: 6 })
  })

  it('skips the model for an emergency and fills nothing', async () => {
    const { model, calls } = fake()
    setTriageModel(model)
    const res = await api().post('/triage').set('Authorization', auth).send({ text: 'lower back pain, cannot control my bladder' })
    expect(res.body.data).toMatchObject({ urgency: 'emergency', bodyPart: null, reasons: ['Loss of bladder or bowel control'] })
    expect(calls).toHaveLength(0)
  })

  it('lets the rules raise the urgency even when the model says routine', async () => {
    setTriageModel(fake({ urgency: 'routine' }).model)
    const res = await api().post('/triage').set('Authorization', auth).send({ text: 'knee pain and fever for two days' })
    expect(res.body.data.urgency).toBe('see_doctor_first')
    expect(res.body.data.reasons).toContain('Fever with the pain')
  })

  it('keeps a raised urgency from the model', async () => {
    setTriageModel(fake({ urgency: 'see_doctor_first', redFlags: ['Pain after recent surgery'] }).model)
    const res = await api().post('/triage').set('Authorization', auth).send({ text: 'knee pain two weeks after my operation' })
    expect(res.body.data).toMatchObject({ urgency: 'see_doctor_first', reasons: ['Pain after recent surgery'] })
  })

  it('drops an out-of-range pain score', async () => {
    setTriageModel(fake({ painScale: 14 }).model)
    const res = await api().post('/triage').set('Authorization', auth).send({ text: 'very bad shoulder pain when lifting' })
    expect(res.body.data.painScale).toBeNull()
  })

  it('says so when the model cannot help', async () => {
    setTriageModel(fake(new TriageUnavailable('We could not read that description.', 422, 'TRIAGE_UNREADABLE')).model)
    const res = await api().post('/triage').set('Authorization', auth).send({ text: 'something something hurts a lot' })
    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('TRIAGE_UNREADABLE')
  })

  it('limits each user to 5 uses per 10 minutes', async () => {
    setTriageModel(fake().model)
    const { auth: other } = await user('q@example.test', 'patient')
    const statuses = []
    for (let i = 0; i < 6; i++) statuses.push((await api().post('/triage').set('Authorization', other).send({ text: 'knee pain on stairs for weeks' })).status)
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429])
  })
})

it('frontend and backend use the same form options', () => {
  const root = path.resolve(__dirname, '..', '..')
  expect(readFileSync(path.join(root, 'shared/triageOptions.ts'), 'utf8')).toBe(readFileSync(path.join(root, 'backend/src/shared/triageOptions.ts'), 'utf8'))
})
