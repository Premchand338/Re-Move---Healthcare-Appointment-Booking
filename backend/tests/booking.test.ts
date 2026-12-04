import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { pool } from '../src/db'
import { addDays, todayIST } from '../src/utils/slot'
import { api, patientFor, resetDb, service, therapist, user } from './helpers'

beforeEach(resetDb)
afterAll(() => pool.end())

const tomorrow = () => addDays(todayIST(), 1)
const body = (therapistId: string, extra: Record<string, unknown> = {}) => ({
  bodyPart: 'knee', painDuration: 'Subacute', painScale: 5, aggravatingFactor: 'Stairs', primaryGoal: 'Walk without pain', therapistId, appointmentSlot: '6:30 PM', appointmentDate: tomorrow(), ...extra,
})
const book = (auth: string, b: object) => api().post('/assessments/submit-with-booking').set('authorization', auth).send(b)

describe('sign-up', () => {
  it('creates the login and the patient profile together, then /auth/me returns it', async () => {
    const res = await api().post('/auth/register').send({ email: 'asha@example.test', password: 'long-enough-1', fullName: 'Asha Patil', phone: '9820012345' })
    expect(res.status).toBe(201)
    const login = await api().post('/auth/login').send({ email: 'asha@example.test', password: 'long-enough-1' })
    const me = await api().get('/auth/me').set('authorization', `Bearer ${login.body.data.token}`)
    expect(me.body.data).toMatchObject({ email: 'asha@example.test', role: 'patient', patient: { fullName: 'Asha Patil', phone: '9820012345' } })
  })
  it('refuses a mobile number that is already registered', async () => {
    await api().post('/auth/register').send({ email: 'a@example.test', password: 'long-enough-1', fullName: 'A', phone: '9820012345' })
    const res = await api().post('/auth/register').send({ email: 'b@example.test', password: 'long-enough-1', fullName: 'B', phone: '9820012345' })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('PHONE_TAKEN')
    expect((await pool.query("select 1 from users where email = 'b@example.test'")).rows).toHaveLength(0)
  })
})

describe('assessment + booking', () => {
  it('books for a patient whose user id differs from their patient id (the old bug)', async () => {
    const me = await user('me@example.test', 'patient') // user id 1
    await patientFor(null, 'Walk In One')
    await patientFor(null, 'Walk In Two')
    const mine = await patientFor(me.userId, 'Me Patient') // patient id 3
    expect(Number(mine)).not.toBe(me.userId)
    await service()
    const res = await book(me.auth, body(await therapist()))
    expect(res.status).toBe(201)
    const a = (await pool.query('select patient_id from assessments')).rows[0]
    expect(String(a.patient_id)).toBe(String(mine))
  })

  it('stores the chosen India date and time as UTC', async () => {
    const me = await user('me@example.test', 'patient')
    await patientFor(me.userId, 'Me Patient')
    await service()
    const date = addDays(todayIST(), 3)
    const res = await book(me.auth, body(await therapist(), { appointmentDate: date, appointmentSlot: '6:30 PM' }))
    expect(res.status).toBe(201)
    expect(new Date(res.body.data.appointmentAt).toISOString()).toBe(`${date}T13:00:00.000Z`)
  })

  it('creates the profile on a first booking from the name and mobile given, and asks for them if missing', async () => {
    const me = await user('new@example.test', 'patient')
    await service()
    const t = await therapist()
    const missing = await book(me.auth, body(t))
    expect(missing.status).toBe(409)
    expect(missing.body.error.code).toBe('PROFILE_REQUIRED')
    const ok = await book(me.auth, body(t, { fullName: 'New Patient', phone: '9820099999' }))
    expect(ok.status).toBe(201)
    const p = (await pool.query('select full_name, phone from patients where user_id = $1', [me.userId])).rows[0]
    expect(p).toEqual({ full_name: 'New Patient', phone: '9820099999' })
  })

  it('two different new patients can both book (no empty-phone collision)', async () => {
    await service()
    const t = await therapist()
    const a = await user('a@example.test', 'patient'), b = await user('b@example.test', 'patient')
    expect((await book(a.auth, body(t, { fullName: 'A', phone: '9820000001', appointmentSlot: '10:00 AM' }))).status).toBe(201)
    expect((await book(b.auth, body(t, { fullName: 'B', phone: '9820000002', appointmentSlot: '11:00 AM' }))).status).toBe(201)
  })

  it('rejects past or far-future dates, overlapping slots and missing services clearly', async () => {
    const me = await user('me@example.test', 'patient')
    await patientFor(me.userId, 'Me Patient')
    const t = await therapist()
    const noService = await book(me.auth, body(t))
    expect(noService.status).toBe(409)
    expect(noService.body.error.code).toBe('NO_SERVICE')
    await service()
    expect((await book(me.auth, body(t, { appointmentDate: todayIST() }))).body.error.code).toBe('INVALID_DATE')
    expect((await book(me.auth, body(t, { appointmentDate: addDays(todayIST(), 90) }))).body.error.code).toBe('INVALID_DATE')
    expect((await book(me.auth, body(t))).status).toBe(201)
    const again = await book(me.auth, body(t))
    expect(again.status).toBe(409)
    expect(again.body.error.code).toBe('SLOT_CONFLICT')
  })

  it('only accepts a time the therapist offers, when they list slots', async () => {
    const me = await user('me@example.test', 'patient')
    await patientFor(me.userId, 'Me Patient')
    await service()
    const t = await therapist()
    await pool.query(`update therapists set available_slots = '{"9:00 AM","6:30 PM"}' where therapist_id = $1`, [t])
    expect((await book(me.auth, body(t, { appointmentSlot: '3:00 PM' }))).body.error.code).toBe('INVALID_SLOT')
    expect((await book(me.auth, body(t, { appointmentSlot: '18:30' }))).status).toBe(201)
  })

  it('admins and therapists cannot use the patient booking route', async () => {
    const admin = await user('admin@example.test', 'admin')
    await service()
    expect((await book(admin.auth, body(await therapist()))).status).toBe(403)
  })
})
