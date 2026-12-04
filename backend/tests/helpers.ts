import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import app from '../src/app'
import { pool } from '../src/db'

export const api = () => request(app)

/** Empties every table and restarts ids, so each test starts from a known state. */
export async function resetDb() {
  await pool.query('TRUNCATE appointments, assessments, inquiries, patients, therapists, services, users RESTART IDENTITY CASCADE')
}

const hash = bcrypt.hashSync('irrelevant-password', 4)
let seq = 0
const phone = () => String(9800000000 + ++seq)
export async function user(email: string, role: 'admin' | 'patient' | 'therapist') {
  const { rows } = await pool.query<{ user_id: string }>(`INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING user_id`, [email, hash, role])
  const userId = Number(rows[0]!.user_id)
  return { userId, auth: `Bearer ${jwt.sign({ userId, role }, process.env.JWT_SECRET!)}` }
}

export async function patientFor(userId: number | null, name = 'Test Patient') {
  const { rows } = await pool.query<{ patient_id: string }>(`INSERT INTO patients (full_name, phone, email, user_id, active) VALUES ($1, $4, $2, $3, true) RETURNING patient_id`, [name, `${name.replace(/\s/g, '').toLowerCase()}@example.test`, userId, phone()])
  return rows[0]!.patient_id
}

export async function therapist(userId: number | null = null) {
  const { rows } = await pool.query<{ therapist_id: string }>(`INSERT INTO therapists (full_name, phone, specialization, active, user_id) VALUES ('Dr Test', $2, 'Knee', true, $1) RETURNING therapist_id`, [userId, phone()])
  return rows[0]!.therapist_id
}

export async function service() {
  const { rows } = await pool.query<{ service_id: string }>(`INSERT INTO services (name, duration_minutes, price, active) VALUES ('Initial Consultation', 45, 1200, true) RETURNING service_id`)
  return rows[0]!.service_id
}

export async function appointment(patientId: string, therapistId: string, serviceId: string, at = '2030-01-10T05:00:00Z') {
  const { rows } = await pool.query<{ appointment_id: string }>(`INSERT INTO appointments (patient_id, therapist_id, service_id, appointment_at) VALUES ($1, $2, $3, $4) RETURNING appointment_id`, [patientId, therapistId, serviceId, at])
  return rows[0]!.appointment_id
}
