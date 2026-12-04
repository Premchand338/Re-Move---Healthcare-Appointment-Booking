import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { pool } from '../src/db'
import { api, appointment, patientFor, resetDb, service, therapist, user } from './helpers'

beforeEach(resetDb)
afterAll(() => pool.end())

describe('appointment read views', () => {
  it('include patient, therapist and service names, and stay scoped for patients', async () => {
    const admin = await user('admin@example.test', 'admin'), me = await user('me@example.test', 'patient')
    const mine = await patientFor(me.userId, 'Asha Patil'), other = await patientFor(null, 'Ravi Kumar')
    const t = await therapist(), s = await service()
    await appointment(mine, t, s, '2030-01-10T05:00:00Z')
    await appointment(other, t, s, '2030-01-10T07:00:00Z')

    const all = await api().get('/appointments').set('authorization', admin.auth)
    expect(all.body.data).toHaveLength(2)
    expect(all.body.data[0]).toMatchObject({ patientName: 'Asha Patil', therapistName: 'Dr Test', serviceName: 'Initial Consultation', durationMinutes: 45 })

    const own = await api().get('/appointments').set('authorization', me.auth)
    expect(own.body.data.map((a: { patientName: string }) => a.patientName)).toEqual(['Asha Patil'])
    const filtered = await api().get('/appointments?status=booked').set('authorization', admin.auth)
    expect(filtered.body.data).toHaveLength(2)
  })
})

describe('inquiries', () => {
  it('admin can move an inquiry to contacted or closed; others cannot; bad values are rejected', async () => {
    const admin = await user('admin@example.test', 'admin'), p = await user('p@example.test', 'patient')
    const created = await api().post('/inquiries').send({ fullName: 'Caller', phone: '9820011111', notes: 'Back pain' })
    const id = created.body.data.id
    expect((await api().patch(`/inquiries/${id}`).send({ status: 'contacted' })).status).toBe(401)
    expect((await api().patch(`/inquiries/${id}`).set('authorization', p.auth).send({ status: 'contacted' })).status).toBe(403)
    expect((await api().patch(`/inquiries/${id}`).set('authorization', admin.auth).send({ status: 'done' })).status).toBe(400)
    const ok = await api().patch(`/inquiries/${id}`).set('authorization', admin.auth).send({ status: 'contacted' })
    expect(ok.status).toBe(200)
    expect(ok.body.data.status).toBe('contacted')
    expect((await api().patch('/inquiries/999').set('authorization', admin.auth).send({ status: 'closed' })).status).toBe(404)
  })
})

describe('services admin view', () => {
  it('lists deactivated services for admins only, and they can be switched back on', async () => {
    const admin = await user('admin@example.test', 'admin'), p = await user('p@example.test', 'patient')
    const s = await service()
    await api().delete(`/services/${s}`).set('authorization', admin.auth)
    expect((await api().get('/services')).body.data).toHaveLength(0)
    expect((await api().get('/services/all').set('authorization', p.auth)).status).toBe(403)
    const all = await api().get('/services/all').set('authorization', admin.auth)
    expect(all.body.data).toEqual([expect.objectContaining({ id: s, active: false })])
    expect((await api().patch(`/services/${s}`).set('authorization', admin.auth).send({ active: true })).status).toBe(200)
    expect((await api().get('/services')).body.data).toHaveLength(1)
  })
})
