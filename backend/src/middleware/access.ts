import { pool } from '../db'
import type { AuthRequest } from './auth'

export type HttpError = Error & { status: number; code: string }

export function httpError(status: number, code: string, message: string): HttpError {
  return Object.assign(new Error(message), { status, code })
}

/** The active patient record linked to a login, or null. */
export async function patientIdForUser(userId: number | string): Promise<string | null> {
  const { rows } = await pool.query<{ patient_id: string }>('SELECT patient_id FROM patients WHERE user_id = $1 AND active = true ORDER BY patient_id LIMIT 1', [userId])
  return rows[0]?.patient_id ?? null
}

/** The active therapist record linked to a login, or null. */
export async function therapistIdForUser(userId: number | string): Promise<string | null> {
  const { rows } = await pool.query<{ therapist_id: string }>('SELECT therapist_id FROM therapists WHERE user_id = $1 AND active = true ORDER BY therapist_id LIMIT 1', [userId])
  return rows[0]?.therapist_id ?? null
}

/**
 * Who the caller is in clinic terms. Admins see everything; patients and therapists only their own rows.
 * Throws 401 if the request is not authenticated (use after requireAuth).
 */
export async function scopeOf(req: AuthRequest): Promise<{ role: 'admin' } | { role: 'patient'; patientId: string | null } | { role: 'therapist'; therapistId: string | null }> {
  const user = req.user
  if (!user) throw httpError(401, 'UNAUTHORIZED', 'Login required')
  if (user.role === 'admin') return { role: 'admin' }
  if (user.role === 'patient') return { role: 'patient', patientId: await patientIdForUser(user.userId) }
  if (user.role === 'therapist') return { role: 'therapist', therapistId: await therapistIdForUser(user.userId) }
  throw httpError(403, 'FORBIDDEN', 'You do not have permission to do this')
}
