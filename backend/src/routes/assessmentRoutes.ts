import { Router } from 'express'
import { pool } from '../db'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { httpError, scopeOf } from '../middleware/access'
import { addDays, BOOKING_WINDOW_DAYS, istToUtcIso, parseSlot, todayIST } from '../utils/slot'
import { assessmentBookingSchema, assessmentCreateSchema } from '../shared/validationSchemas'

const router = Router()

const assessmentColumns = `
  assessment_id AS "id", patient_id AS "patientId",
  body_part AS "bodyPart", triggers, sensation, duration,
  goals, care_preference AS "carePreference", created_at AS "createdAt"
`

// POST /assessments - Create standalone assessment
/** Admin: any assessment. Patient: only their own. Anything else looks like "not found". */
async function assertCanSeeAssessment(req: AuthRequest, assessmentId: unknown) {
  const id = Number(assessmentId)
  if (!Number.isSafeInteger(id) || id < 1) throw httpError(400, 'INVALID_ID', 'Assessment id must be a positive integer')
  const scope = await scopeOf(req)
  const { rows } = await pool.query<{ patient_id: string }>('SELECT patient_id FROM assessments WHERE assessment_id = $1', [id])
  const ok = rows[0] && (scope.role === 'admin' || (scope.role === 'patient' && scope.patientId !== null && String(rows[0].patient_id) === String(scope.patientId)))
  if (!ok) throw httpError(404, 'NOT_FOUND', 'Assessment not found')
  return id
}

router.post('/', requireAuth, requireRole('patient', 'admin'), validate(assessmentCreateSchema), async (req: AuthRequest, res, next) => {
  try {
    const { bodyPart, triggers, sensation, duration, goals, carePreference } = req.body
    let { patientId } = req.body
    const scope = await scopeOf(req)
    if (scope.role === 'patient') {
      if (!scope.patientId) throw httpError(409, 'PROFILE_REQUIRED', 'Complete your patient profile first')
      patientId = scope.patientId
    }
    const { rows } = await pool.query(
      `INSERT INTO assessments (patient_id, body_part, triggers, sensation, duration, goals, care_preference)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${assessmentColumns}`,
      [patientId, bodyPart, triggers, sensation, duration, goals, carePreference]
    )
    res.status(201).json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

// POST /assessments/submit-with-booking — a patient's assessment and first appointment in one transaction.
router.post('/submit-with-booking', requireAuth, requireRole('patient'), validate(assessmentBookingSchema), async (req: AuthRequest, res, next) => {
  const client = await pool.connect()
  try {
    const { bodyPart, painDuration, painScale, aggravatingFactor, primaryGoal, notes, therapistId, appointmentSlot, appointmentDate, fullName, phone } = req.body
    const userId = req.user!.userId

    // 1. When: an India date + slot, stored as UTC. Default (older clients) is tomorrow in India.
    const today = todayIST()
    const date = appointmentDate ?? addDays(today, 1)
    if (date <= today || date > addDays(today, BOOKING_WINDOW_DAYS)) throw httpError(400, 'INVALID_DATE', `Choose a date between tomorrow and ${BOOKING_WINDOW_DAYS} days from now`)
    const appointmentAt = istToUtcIso(date, appointmentSlot)
    if (!appointmentAt) throw httpError(400, 'INVALID_SLOT', 'Choose a valid time')

    await client.query('BEGIN')

    // 2. Therapist: active, locked so two bookings for the same therapist cannot interleave.
    const therapist = await client.query<{ available_slots: string[] | null }>('SELECT available_slots FROM therapists WHERE therapist_id = $1 AND active = true FOR UPDATE', [therapistId])
    if (!therapist.rows[0]) throw httpError(404, 'THERAPIST_NOT_FOUND', 'Selected therapist is not available')
    const offered = therapist.rows[0].available_slots ?? []
    if (offered.length && !offered.some((s) => parseSlot(s) === parseSlot(appointmentSlot))) throw httpError(400, 'INVALID_SLOT', 'This therapist does not offer that time')

    // 3. Service: the consultation, else any active service. Never guess an id.
    const service = await client.query<{ service_id: string; duration_minutes: number }>(
      `SELECT service_id, duration_minutes FROM services WHERE active = true ORDER BY (name ILIKE '%consultation%') DESC, service_id LIMIT 1`,
    )
    if (!service.rows[0]) throw httpError(409, 'NO_SERVICE', 'Online booking is not open yet. Please call the clinic.')
    const { service_id: serviceId, duration_minutes: durationMinutes } = service.rows[0]

    // 4. Patient profile linked to this login: reuse it, or create it from the name and phone given.
    let patientId = (await client.query<{ patient_id: string }>('SELECT patient_id FROM patients WHERE user_id = $1 AND active = true ORDER BY patient_id LIMIT 1', [userId])).rows[0]?.patient_id
    if (!patientId) {
      if (!fullName || !phone) throw httpError(409, 'PROFILE_REQUIRED', 'Add your name and mobile number to book')
      const email = (await client.query<{ email: string }>('SELECT email FROM users WHERE user_id = $1', [userId])).rows[0]?.email ?? null
      const taken = await client.query('SELECT 1 FROM patients WHERE phone = $1', [phone])
      if (taken.rows[0]) throw httpError(409, 'PHONE_TAKEN', 'This mobile number is already registered. Log in with that account or call the clinic.')
      patientId = (await client.query<{ patient_id: string }>(
        `INSERT INTO patients (full_name, email, user_id, phone, active) VALUES ($1, $2, $3, $4, true) RETURNING patient_id`,
        [fullName, email, userId, phone],
      )).rows[0]!.patient_id
    }

    // 5. Slot still free for the whole visit.
    const conflict = await client.query(
      `SELECT 1 FROM appointments a JOIN services s ON s.service_id = a.service_id
       WHERE a.therapist_id = $1 AND a.status = 'booked'
         AND a.appointment_at < $2::timestamptz + ($3::int * INTERVAL '1 minute')
         AND a.appointment_at + (s.duration_minutes * INTERVAL '1 minute') > $2::timestamptz
       LIMIT 1`,
      [therapistId, appointmentAt, durationMinutes],
    )
    if (conflict.rows[0]) throw httpError(409, 'SLOT_CONFLICT', 'This time slot is no longer available. Please select another.')

    // 6. Assessment belongs to the patient record (not the login id).
    const assessment = await client.query<{ assessment_id: string }>(
      `INSERT INTO assessments (patient_id, body_part, triggers, sensation, duration, goals, care_preference)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING assessment_id`,
      [patientId, bodyPart, [aggravatingFactor], `Pain ${painScale}/10`, painDuration, [primaryGoal], 'Insurance'],
    )
    const appointment = await client.query<{ appointment_id: string; appointment_at: string }>(
      `INSERT INTO appointments (patient_id, therapist_id, service_id, appointment_at, patient_note)
       VALUES ($1, $2, $3, $4, $5) RETURNING appointment_id, appointment_at`,
      [patientId, therapistId, serviceId, appointmentAt, notes ?? null],
    )
    await client.query('COMMIT')
    res.status(201).json({
      success: true,
      data: { assessmentId: assessment.rows[0]!.assessment_id, appointmentId: appointment.rows[0]!.appointment_id, appointmentAt: appointment.rows[0]!.appointment_at },
    })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally {
    client.release()
  }
})


router.get('/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = await assertCanSeeAssessment(req, req.params.id)
    const { rows } = await pool.query(
      `SELECT ${assessmentColumns} FROM assessments WHERE assessment_id = $1`,
      [id]
    )
    if (!rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Assessment not found' } })
    res.json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

router.get('/:id/matches', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = await assertCanSeeAssessment(req, req.params.id)
    const assessment = await pool.query(`SELECT body_part FROM assessments WHERE assessment_id = $1`, [id])
    if (!assessment.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Assessment not found' } })

    const bodyPart = assessment.rows[0].body_part

    const { rows } = await pool.query(
      `SELECT
         therapist_id AS "therapistId", full_name AS "fullName", specialization,
         rating, review_count AS "reviewCount", price_per_session AS "pricePerSession",
         CASE WHEN $1 = ANY(treats_body_parts) THEN 100 ELSE 40 END AS "matchScore"
       FROM therapists
       WHERE active = true
       ORDER BY "matchScore" DESC, rating DESC NULLS LAST
       LIMIT 5`,
      [bodyPart]
    )
    res.json({ success: true, data: rows })
  } catch (error) { next(error) }
})

export default router