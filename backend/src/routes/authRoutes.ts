import { Router } from 'express'
import bcrypt from 'bcrypt'
import { pool } from '../db'
import jwt, { type SignOptions } from 'jsonwebtoken'
import { validate } from '../middleware/validate'
import { requireAuth, type AuthRequest } from '../middleware/auth'
import { loginSchema, registerSchema } from '../shared/validationSchemas'

const router = Router()



router.post('/register', validate(registerSchema), async (req, res, next) => {
  const client = await pool.connect()
  try {
    // Public sign-up always creates a patient. Admin and therapist logins are created by an admin (see scripts/createAdmin.ts).
    const { email, password, fullName, phone } = req.body
    const role = 'patient'
    const exists = await client.query('SELECT 1 FROM users WHERE lower(email) = lower($1)', [email])
    if (exists.rows[0]) return res.status(409).json({ success: false, error: { code: 'EMAIL_TAKEN', message: 'An account with this email already exists. Please log in.' } })
    if (phone && (await client.query('SELECT 1 FROM patients WHERE phone = $1', [phone])).rows[0]) {
      return res.status(409).json({ success: false, error: { code: 'PHONE_TAKEN', message: 'This mobile number is already registered. Please log in.' } })
    }
    const passwordHash = await bcrypt.hash(password, 10)
    await client.query('BEGIN')
    const { rows } = await client.query<{ user_id: string; email: string; role: string }>(
      `INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING user_id, email, role`,
      [email, passwordHash, role]
    )
    // Name and phone given at sign-up become the patient profile, so booking does not ask again.
    if (fullName && phone) {
      await client.query(`INSERT INTO patients (full_name, phone, email, user_id, active) VALUES ($1, $2, $3, $4, true)`, [fullName, phone, email, rows[0]!.user_id])
    }
    await client.query('COMMIT')
    res.status(201).json({ success: true, data: rows[0] })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally {
    client.release()
  }
})

/** The signed-in user's own profile (patients: their patient record). */
router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const { userId, role } = req.user!
    const user = (await pool.query<{ email: string }>('SELECT email FROM users WHERE user_id = $1', [userId])).rows[0]
    if (!user) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Login required' } })
    const patient = role === 'patient'
      ? (await pool.query('SELECT patient_id AS "id", full_name AS "fullName", phone FROM patients WHERE user_id = $1 AND active = true ORDER BY patient_id LIMIT 1', [userId])).rows[0] ?? null
      : null
    res.json({ success: true, data: { email: user.email, role, patient } })
  } catch (error) { next(error) }
})

router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body
    const { rows } = await pool.query(`SELECT * FROM users WHERE lower(email) = lower($1) ORDER BY user_id LIMIT 1`, [email])
    const user = rows[0]
    if (!user) return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email ya password galat hai' } })

    const isValid = await bcrypt.compare(password, user.password_hash)
    if (!isValid) return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email ya password galat hai' } })

       const options: SignOptions = { expiresIn: '7d' }
       const token = jwt.sign({ userId: user.user_id, role: user.role }, process.env.JWT_SECRET!, options)
       res.json({ success: true, data: { token, role: user.role } })
  } catch (error) { next(error) }
})

export default router