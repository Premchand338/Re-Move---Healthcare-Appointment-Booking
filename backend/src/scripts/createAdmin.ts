/**
 * Creates an admin login (public sign-up can only create patients).
 *
 *   ADMIN_EMAIL=owner@clinic.in ADMIN_PASSWORD='long-secret' npm run create-admin
 *   ADMIN_EMAIL=owner@clinic.in npm run create-admin -- --promote   (make an existing account admin)
 *
 * Reads DATABASE_URL from the environment or backend/.env. The password is taken from an
 * environment variable so it does not end up in shell history as an argument.
 */
import bcrypt from 'bcrypt'
import { pool } from '../db'

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  const promote = process.argv.includes('--promote')
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Set ADMIN_EMAIL to a valid email.')

  const existing = await pool.query<{ user_id: string; role: string }>('SELECT user_id, role FROM users WHERE lower(email) = $1', [email])
  if (existing.rows[0]) {
    if (!promote) throw new Error(`${email} already exists (role: ${existing.rows[0].role}). Re-run with --promote to make it admin.`)
    await pool.query(`UPDATE users SET role = 'admin' WHERE user_id = $1`, [existing.rows[0].user_id])
    console.log(`${email} is now an admin.`)
    return
  }
  if (!password || password.length < 12) throw new Error('Set ADMIN_PASSWORD (at least 12 characters).')
  await pool.query(`INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'admin')`, [email, await bcrypt.hash(password, 10)])
  console.log(`Admin ${email} created.`)
}

main()
  .catch((e: Error) => { console.error(e.message); process.exitCode = 1 })
  .finally(() => pool.end())
