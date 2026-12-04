import { Router } from 'express'
import { pool } from '../db'
import type { Patient } from '../types/patient'
import { assertNoActiveAppointments } from '../utils/appointmentGuard'
import { requireAuth, requireRole } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { patientCreateSchema, patientUpdateSchema } from '../shared/validationSchemas'
import type { AuthRequest } from '../middleware/auth'
import { httpError, patientIdForUser, scopeOf } from '../middleware/access'
const router = Router()

const patientColumns = `
  patient_id AS "id", full_name AS "fullName", phone, email,
  date_of_birth AS "dateOfBirth", address,
  emergency_contact AS "emergencyContact",
  active,
  created_at AS "createdAt", updated_at AS "updatedAt"
`

function parseId(id: string | string[] | undefined): number {
  const parsed = Number(id)
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    const error = new Error('Patient id must be a positive integer') as Error & { status: number; code: string }
    error.status = 400
    error.code = 'INVALID_ID'
    throw error
  }
  return parsed
}

/** Admin: any patient. Patient: only their own record (404 otherwise, so ids cannot be probed). */
async function assertCanAccess(req: AuthRequest, id: number) {
  const scope = await scopeOf(req)
  if (scope.role === 'admin') return
  if (scope.role === 'patient' && scope.patientId !== null && Number(scope.patientId) === id) return
  throw httpError(404, 'NOT_FOUND', 'Patient not found')
}

/** Admin creates any patient; a patient may create only their own profile, once. */
router.post('/', requireAuth, requireRole('admin', 'patient'), validate(patientCreateSchema), async (req: AuthRequest, res, next) => {
  try {
    const input = req.body
    const userId = req.user?.role === 'patient' ? req.user.userId : null
    if (userId !== null && (await patientIdForUser(userId))) throw httpError(409, 'PROFILE_EXISTS', 'Your patient profile already exists')

    const { rows } = await pool.query<Patient>(
      `INSERT INTO patients (full_name, phone, email, date_of_birth, address, emergency_contact, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${patientColumns}`,
      [input.fullName, input.phone, input.email ?? null, input.dateOfBirth ?? null, input.address ?? null, input.emergencyContact ?? null, userId],
    )
    res.status(201).json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

router.get('/', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const { rows } = await pool.query<Patient>(`SELECT ${patientColumns} FROM patients WHERE active = true ORDER BY patient_id`)
    res.json({ success: true, data: rows })
  } catch (error) { next(error) }
})

router.get('/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = parseId(req.params.id)
    await assertCanAccess(req, id)
    const { rows } = await pool.query<Patient>(`SELECT ${patientColumns} FROM patients WHERE patient_id = $1 AND active = true`, [id])
    if (!rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Patient not found' } })
    res.json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

router.patch('/:id', requireAuth, validate(patientUpdateSchema), async (req: AuthRequest, res, next) => {
  try {
    const id = parseId(req.params.id)
    await assertCanAccess(req, id)
    const input = req.body
    const columns = Object.entries(input)

    if (columns.length === 0) {
      const error = new Error('At least one field is required to update') as Error & { status: number; code: string }
      error.status = 400
      error.code = 'VALIDATION_ERROR'
      throw error
    }

    const sqlColumns: Record<string, string> = {
      fullName: 'full_name', phone: 'phone', email: 'email', dateOfBirth: 'date_of_birth', address: 'address', emergencyContact: 'emergency_contact',
      // primaryIssue: 'primary_issue',
      // painArea: 'pain_area',
      // painDuration: 'pain_duration',
      // painSeverity: 'pain_severity',
    }
    const sets = columns.map(([key], index) => `${sqlColumns[key]} = $${index + 1}`)
    const values = columns.map(([, value]) => value)
    const { rows } = await pool.query<Patient>(
      `UPDATE patients SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE patient_id = $${values.length + 1} RETURNING ${patientColumns}`,
      [...values, id],
    )
    if (!rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Patient not found' } })
    res.json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

router.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    await assertNoActiveAppointments('patient_id', id)
    const { rows } = await pool.query<Patient>(
      `UPDATE patients SET active = false, updated_at = CURRENT_TIMESTAMP
       WHERE patient_id = $1 AND active = true
       RETURNING patient_id`,
      [id],
    )
    if (!rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Patient not found or already inactive' } })
    res.status(204).send()
  } catch (error) { next(error) }
})

export default router
