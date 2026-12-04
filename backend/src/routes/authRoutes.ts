import { Router } from 'express'
import bcrypt from 'bcrypt'
import { pool } from '../db'
import jwt, { type SignOptions } from 'jsonwebtoken'
import { validate } from '../middleware/validate'
import { loginSchema, registerSchema } from '../shared/validationSchemas'

const router = Router()



router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    // Public sign-up always creates a patient. Admin and therapist logins are created by an admin (see scripts/createAdmin.ts).
    const { email, password } = req.body
    const role = 'patient'
    const exists = await pool.query('SELECT 1 FROM users WHERE lower(email) = lower($1)', [email])
    if (exists.rows[0]) return res.status(409).json({ success: false, error: { code: 'EMAIL_TAKEN', message: 'An account with this email already exists. Please log in.' } })
    const passwordHash = await bcrypt.hash(password, 10)
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING user_id, email, role`,
      [email, passwordHash, role]
    )
    res.status(201).json({ success: true, data: rows[0] })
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