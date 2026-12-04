import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { pool } from '../src/db'
import { api, appointment, patientFor, resetDb, service, therapist, user } from './helpers'

beforeEach(resetDb)
afterAll(() => pool.end())

describe('S1 · sign-up cannot create staff accounts', () => {
  it('ignores or rejects a role in the sign-up body and creates a patient', async () => {
    const res = await api().post('/auth/register').send({ email: 'evil@example.test', password: 'long-enough-1', role: 'admin' })
    expect(res.status).toBe(400) // strict schema: unknown "role" field is rejected outright
    const ok = await api().post('/auth/register').send({ email: 'new@example.test', password: 'long-enough-1' })
    expect(ok.status).toBe(201)
    expect(ok.body.data.role).toBe('patient')
  })
  it('requires 8+ character passwords and unique emails (case-insensitive)', async () => {
    expect((await api().post('/auth/register').send({ email: 'a@example.test', password: 'x' })).status).toBe(400)
    expect((await api().post('/auth/register').send({ email: 'Dup@Example.test', password: 'long-enough-1' })).status).toBe(201)
    const dup = await api().post('/auth/register').send({ email: 'dup@example.test', password: 'long-enough-2' })
    expect(dup.status).toBe(409)
    expect(dup.body.error.code).toBe('EMAIL_TAKEN')
  })
  it('logs in regardless of email case', async () => {
    await api().post('/auth/register').send({ email: 'case@example.test', password: 'long-enough-1' })
    const res = await api().post('/auth/login').send({ email: 'CASE@example.test', password: 'long-enough-1' })
    expect(res.status).toBe(200)
    expect(res.body.data.role).toBe('patient')
  })
})

describe('S2 · patient data needs a login and ownership', () => {
  it('anonymous callers get 401 on every patient and appointment endpoint', async () => {
    const pid = await patientFor(null)
    const aid = await appointment(pid, await therapist(), await service())
    const calls: [string, Promise<{ status: number }>][] = [
      ['GET /patients', api().get('/patients')], ['GET /patients/:id', api().get(`/patients/${pid}`)], ['PATCH /patients/:id', api().patch(`/patients/${pid}`).send({ fullName: 'X' })], ['DELETE /patients/:id', api().delete(`/patients/${pid}`)],
      ['GET /appointments', api().get('/appointments')], ['GET /appointments/:id', api().get(`/appointments/${aid}`)], ['PATCH /appointments/:id', api().patch(`/appointments/${aid}`).send({ status: 'cancelled' })], ['DELETE /appointments/:id', api().delete(`/appointments/${aid}`)],
    ]
    for (const [label, call] of calls) expect((await call).status, label).toBe(401)
  })

  it('a patient sees only their own record and appointments', async () => {
    const me = await user('me@example.test', 'patient'), other = await user('other@example.test', 'patient')
    const mine = await patientFor(me.userId, 'Me Patient'), theirs = await patientFor(other.userId, 'Other Patient')
    const t = await therapist(), s = await service()
    const myAppt = await appointment(mine, t, s, '2030-01-10T05:00:00Z'), theirAppt = await appointment(theirs, t, s, '2030-01-11T05:00:00Z')

    expect((await api().get('/patients').set('authorization', me.auth)).status).toBe(403)
    expect((await api().get(`/patients/${mine}`).set('authorization', me.auth)).status).toBe(200)
    expect((await api().get(`/patients/${theirs}`).set('authorization', me.auth)).status).toBe(404)
    expect((await api().patch(`/patients/${theirs}`).set('authorization', me.auth).send({ fullName: 'Hacked' })).status).toBe(404)

    const list = await api().get('/appointments').set('authorization', me.auth)
    expect(list.body.data.map((a: { id: string }) => a.id)).toEqual([myAppt])
    const widened = await api().get(`/appointments?patientId=${theirs}`).set('authorization', me.auth)
    expect(widened.body.data.map((a: { id: string }) => a.id)).toEqual([myAppt])
    expect((await api().get(`/appointments/${theirAppt}`).set('authorization', me.auth)).status).toBe(404)
    expect((await api().delete(`/appointments/${theirAppt}`).set('authorization', me.auth)).status).toBe(404)
    expect((await api().patch(`/appointments/${theirAppt}`).set('authorization', me.auth).send({ status: 'cancelled' })).status).toBe(404)
  })

  it('a patient may only cancel their own booking, never mark it completed or write therapist notes', async () => {
    const me = await user('me@example.test', 'patient')
    const mine = await patientFor(me.userId, 'Me Patient')
    const a = await appointment(mine, await therapist(), await service())
    expect((await api().patch(`/appointments/${a}`).set('authorization', me.auth).send({ status: 'completed' })).status).toBe(403)
    expect((await api().patch(`/appointments/${a}`).set('authorization', me.auth).send({ therapistNote: 'x' })).status).toBe(403)
    const ok = await api().patch(`/appointments/${a}`).set('authorization', me.auth).send({ status: 'cancelled' })
    expect(ok.status).toBe(200)
    expect(ok.body.data.status).toBe('cancelled')
  })

  it('a patient cannot book on behalf of someone else', async () => {
    const me = await user('me@example.test', 'patient'), other = await user('other@example.test', 'patient')
    const mine = await patientFor(me.userId, 'Me Patient'), theirs = await patientFor(other.userId, 'Other Patient')
    const res = await api().post('/appointments').set('authorization', me.auth).send({ patientId: theirs, therapistId: await therapist(), serviceId: await service(), appointmentAt: '2030-02-01T05:00:00.000Z' })
    expect(res.status).toBe(201)
    expect(String(res.body.data.patientId)).toBe(String(mine))
  })

  it('a therapist sees only their own appointments and can complete them', async () => {
    const tu = await user('t@example.test', 'therapist')
    const mineT = await therapist(tu.userId), otherT = await therapist()
    const p = await patientFor(null), s = await service()
    const a1 = await appointment(p, mineT, s, '2030-01-10T05:00:00Z'), a2 = await appointment(p, otherT, s, '2030-01-10T07:00:00Z')
    const list = await api().get('/appointments').set('authorization', tu.auth)
    expect(list.body.data.map((a: { id: string }) => a.id)).toEqual([a1])
    expect((await api().patch(`/appointments/${a2}`).set('authorization', tu.auth).send({ status: 'completed' })).status).toBe(404)
    expect((await api().patch(`/appointments/${a1}`).set('authorization', tu.auth).send({ status: 'completed', therapistNote: 'Good progress' })).status).toBe(200)
    expect((await api().patch(`/appointments/${a1}`).set('authorization', tu.auth).send({ appointmentAt: '2030-03-01T05:00:00.000Z' })).status).toBe(403)
  })

  it('admin keeps full access', async () => {
    const admin = await user('admin@example.test', 'admin')
    await patientFor(null)
    const res = await api().get('/patients').set('authorization', admin.auth)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
  })

  it('services can only be edited or removed by an admin', async () => {
    const s = await service(), p = await user('p@example.test', 'patient')
    expect((await api().patch(`/services/${s}`).send({ price: 1 })).status).toBe(401)
    expect((await api().patch(`/services/${s}`).set('authorization', p.auth).send({ price: 1 })).status).toBe(403)
    expect((await api().delete(`/services/${s}`).set('authorization', p.auth)).status).toBe(403)
    expect((await api().get('/services')).status).toBe(200) // the public catalogue stays public
  })
})

describe('S4 · clear error messages', () => {
  it('a missing related record is not reported as "patient cannot be deleted"', async () => {
    const admin = await user('admin@example.test', 'admin')
    const res = await api().post('/appointments').set('authorization', admin.auth).send({ patientId: '999', therapistId: '999', serviceId: '999', appointmentAt: '2030-02-01T05:00:00.000Z' })
    expect(res.status).toBe(404)
    expect(JSON.stringify(res.body)).not.toMatch(/cannot be deleted/)
  })
})
