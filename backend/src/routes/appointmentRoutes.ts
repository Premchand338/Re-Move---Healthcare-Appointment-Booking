import { Router } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../db'
import type { Appointment } from '../types/appointment'
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth'
import { scopeOf } from '../middleware/access'
import { validate } from '../middleware/validate'
import { appointmentCreateSchema, appointmentUpdateSchema } from '../shared/validationSchemas'


const router = Router()
const appointmentColumns = `
  appointment_id AS "id", patient_id AS "patientId", therapist_id AS "therapistId",
  service_id AS "serviceId", appointment_at AS "appointmentAt", status,
  patient_note AS "patientNote", therapist_note AS "therapistNote",
  cancelled_at AS "cancelledAt", created_at AS "createdAt", updated_at AS "updatedAt"
`
/** Read views add who/what/how-long so screens do not need extra lookups per row. */
const detailedFrom = `
  SELECT a.appointment_id AS "id", a.patient_id AS "patientId", a.therapist_id AS "therapistId",
    a.service_id AS "serviceId", a.appointment_at AS "appointmentAt", a.status,
    a.patient_note AS "patientNote", a.therapist_note AS "therapistNote",
    a.cancelled_at AS "cancelledAt", a.created_at AS "createdAt", a.updated_at AS "updatedAt",
    p.full_name AS "patientName", p.phone AS "patientPhone",
    t.full_name AS "therapistName", s.name AS "serviceName", s.duration_minutes AS "durationMinutes"
  FROM appointments a
  JOIN patients p ON p.patient_id = a.patient_id
  JOIN therapists t ON t.therapist_id = a.therapist_id
  JOIN services s ON s.service_id = a.service_id
`

function apiError(status: number, code: string, message: string): never {
  const error = new Error(message) as Error & { status: number; code: string }
  error.status = status
  error.code = code
  throw error
}

async function assertBookable(client: PoolClient, patientId: string, therapistId: string, serviceId: string) {
  const patient = await client.query('SELECT patient_id FROM patients WHERE patient_id = $1 AND active = true', [patientId])
  if (!patient.rows[0]) apiError(404, 'PATIENT_NOT_FOUND', 'Active patient not found')

  // This lock serializes bookings for one therapist, preventing concurrent overlap.
  const therapist = await client.query('SELECT therapist_id FROM therapists WHERE therapist_id = $1 AND active = true FOR UPDATE', [therapistId])
  if (!therapist.rows[0]) apiError(404, 'THERAPIST_NOT_FOUND', 'Active therapist not found')

  const service = await client.query<{ duration_minutes: number }>('SELECT duration_minutes FROM services WHERE service_id = $1 AND active = true', [serviceId])
  if (!service.rows[0]) apiError(404, 'SERVICE_NOT_FOUND', 'Active service not found')
  return service.rows[0].duration_minutes
}

async function assertSlotAvailable(client: PoolClient, therapistId: string, serviceId: string, appointmentAt: string, excludeId?: number) {
  const duration = await client.query<{ duration_minutes: number }>('SELECT duration_minutes FROM services WHERE service_id = $1', [serviceId])
  const durationMinutes = duration.rows[0]?.duration_minutes
  if (!durationMinutes) apiError(404, 'SERVICE_NOT_FOUND', 'Service not found')

  const conflict = await client.query(
    `SELECT a.appointment_id
     FROM appointments a
     JOIN services s ON s.service_id = a.service_id
     WHERE a.therapist_id = $1
       AND a.status = 'booked'
       AND ($4::bigint IS NULL OR a.appointment_id <> $4)
       AND a.appointment_at < $2::timestamptz + ($3::int * INTERVAL '1 minute')
       AND a.appointment_at + (s.duration_minutes * INTERVAL '1 minute') > $2::timestamptz
     LIMIT 1`,
    [therapistId, appointmentAt, durationMinutes, excludeId ?? null],
  )
  if (conflict.rows[0]) apiError(409, 'SLOT_CONFLICT', 'Therapist is already booked during this time')
}

type Scope = Awaited<ReturnType<typeof scopeOf>>
/** Admin: every appointment. Patient / therapist: only appointments that are theirs. */
function owns(scope: Scope, row: { patientId: string; therapistId: string }) {
  if (scope.role === 'admin') return true
  if (scope.role === 'patient') return scope.patientId !== null && String(row.patientId) === String(scope.patientId)
  return scope.therapistId !== null && String(row.therapistId) === String(scope.therapistId)
}
/** Fields each role may change on an appointment it owns. */
const EDITABLE = {
  admin: { fields: ['appointmentAt', 'status', 'patientNote', 'therapistNote'], statuses: ['booked', 'completed', 'cancelled', 'no_show'] },
  patient: { fields: ['appointmentAt', 'status', 'patientNote'], statuses: ['cancelled'] },
  therapist: { fields: ['status', 'therapistNote'], statuses: ['completed', 'no_show'] },
} as const

function parseId(value: string | string[] | undefined): number {
  const id = Number(value)
  if (Number.isSafeInteger(id) && id > 0) return id
  return apiError(400, 'INVALID_ID', 'Appointment id must be a positive integer')
}

router.post('/', requireAuth, requireRole('admin', 'patient'), validate(appointmentCreateSchema), async (req: AuthRequest, res, next) => {
  const client = await pool.connect()
  try {
    const input = req.body
    const scope = await scopeOf(req)
    if (scope.role === 'patient') {
      if (!scope.patientId) apiError(409, 'PROFILE_REQUIRED', 'Complete your patient profile before booking')
      input.patientId = scope.patientId
    }
    await client.query('BEGIN')
    await assertBookable(client, input.patientId!, input.therapistId!, input.serviceId!)
    await assertSlotAvailable(client, input.therapistId!, input.serviceId!, input.appointmentAt!)
    const { rows } = await client.query<Appointment>(
      `INSERT INTO appointments (patient_id, therapist_id, service_id, appointment_at, patient_note)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${appointmentColumns}`,
      [input.patientId, input.therapistId, input.serviceId, input.appointmentAt, input.patientNote ?? null],
    )
    await client.query('COMMIT')
    res.status(201).json({ success: true, data: rows[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally { client.release() }
})

router.get('/', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const scope = await scopeOf(req)
    const values: unknown[] = []
    const filters: string[] = []
    if (scope.role === 'patient' || scope.role === 'therapist') {
      const own = scope.role === 'patient' ? scope.patientId : scope.therapistId
      if (!own) return res.json({ success: true, data: [] })
      values.push(own)
      filters.push(`${scope.role === 'patient' ? 'a.patient_id' : 'a.therapist_id'} = $1`)
    }
    // Patients and therapists cannot widen their scope with query filters; admins may filter freely.
    const allowed = scope.role === 'admin' ? { patientId: 'a.patient_id', therapistId: 'a.therapist_id', status: 'a.status' } : { status: 'a.status' }
    for (const [key, column] of Object.entries(allowed)) {
      const value = req.query[key]
      if (typeof value === 'string' && value) {
        values.push(value)
        filters.push(`${column} = $${values.length}`)
      }
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
    const { rows } = await pool.query<Appointment>(`${detailedFrom} ${where} ORDER BY a.appointment_at`, values)
    res.json({ success: true, data: rows })
  } catch (error) { next(error) }
})

router.get('/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const scope = await scopeOf(req)
    const { rows } = await pool.query<Appointment>(`${detailedFrom} WHERE a.appointment_id = $1`, [parseId(req.params.id)])
    if (!rows[0] || !owns(scope, rows[0])) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Appointment not found' } })
    res.json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

router.patch('/:id', requireAuth, validate(appointmentUpdateSchema), async (req: AuthRequest, res, next) => {
  const client = await pool.connect()
  try {
    const id = parseId(req.params.id)
    const input = req.body
    const scope = await scopeOf(req)
    await client.query('BEGIN')
    const existing = await client.query<Pick<Appointment, 'patientId' | 'therapistId' | 'serviceId' | 'status'>>(
      'SELECT patient_id AS "patientId", therapist_id AS "therapistId", service_id AS "serviceId", status FROM appointments WHERE appointment_id = $1 FOR UPDATE', [id],
    )
    if (!existing.rows[0] || !owns(scope, existing.rows[0])) apiError(404, 'NOT_FOUND', 'Appointment not found')
    const appointment = existing.rows[0]
    const rule = EDITABLE[scope.role]
    const blocked = Object.keys(input).filter((k) => !(rule.fields as readonly string[]).includes(k))
    if (blocked.length) apiError(403, 'FORBIDDEN', `You cannot change: ${blocked.join(', ')}`)
    if (input.status !== undefined && !(rule.statuses as readonly string[]).includes(input.status)) apiError(403, 'FORBIDDEN', `You cannot set status to ${input.status}`)
    if (input.appointmentAt !== undefined) {
      if (appointment.status !== 'booked') apiError(409, 'INVALID_STATUS_TRANSITION', 'Only booked appointments can be rescheduled')
      await client.query('SELECT therapist_id FROM therapists WHERE therapist_id = $1 FOR UPDATE', [appointment.therapistId])
      await assertSlotAvailable(client, appointment.therapistId, appointment.serviceId, input.appointmentAt, id)
    }
    const columnMap: Record<string, string> = { appointmentAt: 'appointment_at', status: 'status', patientNote: 'patient_note', therapistNote: 'therapist_note' }
    const entries = Object.entries(input)
    const sets = entries.map(([key], index) => `${columnMap[key]} = $${index + 1}`)
    const values = entries.map(([, value]) => value)
    if (input.status === 'cancelled') sets.push('cancelled_at = CURRENT_TIMESTAMP')
    const { rows } = await client.query<Appointment>(
      `UPDATE appointments SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE appointment_id = $${values.length + 1} RETURNING ${appointmentColumns}`,
      [...values, id],
    )
    await client.query('COMMIT')
    res.json({ success: true, data: rows[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally { client.release() }
})

router.delete('/:id', requireAuth, requireRole('admin', 'patient'), async (req: AuthRequest, res, next) => {
  try {
    const scope = await scopeOf(req)
    const patientId = scope.role === 'patient' ? scope.patientId ?? '0' : null
    const { rows } = await pool.query<Appointment>(
      `UPDATE appointments SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE appointment_id = $1 AND status = 'booked' AND ($2::bigint IS NULL OR patient_id = $2) RETURNING ${appointmentColumns}`,
      [parseId(req.params.id), patientId],
    )
    if (!rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Booked appointment not found' } })
    res.json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

export default router
