import { Router } from 'express'
import { pool } from '../db'
import { requireAuth, requireRole } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { inquirySchema, inquiryStatusSchema } from '../shared/validationSchemas'

const router = Router()

router.post('/', validate(inquirySchema), async (req, res, next) => {
  try {
    const { fullName, phone, notes } = req.body
    const { rows } = await pool.query(
      `INSERT INTO inquiries (full_name, phone, notes) VALUES ($1, $2, $3) RETURNING inquiry_id AS "id", full_name AS "fullName", phone, notes, status, created_at AS "createdAt"`,
      [fullName, phone, notes ?? null]
    )
    res.status(201).json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

router.get('/', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT inquiry_id AS "id", full_name AS "fullName", phone, notes, status, created_at AS "createdAt" FROM inquiries ORDER BY inquiry_id DESC`)
    res.json({ success: true, data: rows })
  } catch (error) { next(error) }
})

/** Admin moves a call-back request through new → contacted → closed. */
router.patch('/:id', requireAuth, requireRole('admin'), validate(inquiryStatusSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ success: false, error: { code: 'INVALID_ID', message: 'Inquiry id must be a positive integer' } })
    const { rows } = await pool.query(
      `UPDATE inquiries SET status = $1 WHERE inquiry_id = $2 RETURNING inquiry_id AS "id", full_name AS "fullName", phone, notes, status, created_at AS "createdAt"`,
      [req.body.status, id],
    )
    if (!rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Inquiry not found' } })
    res.json({ success: true, data: rows[0] })
  } catch (error) { next(error) }
})

export default router