import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Client } from 'pg'
import type { TestProject } from 'vitest/node'

/** Boots a throwaway PostgreSQL (or uses TEST_DATABASE_URL in CI), creates the schema with the real init script. */
export default async function setup(project: TestProject) {
  let url = process.env.TEST_DATABASE_URL
  let stop = async () => {}
  if (!url) {
    const { default: EmbeddedPostgres } = await import('embedded-postgres')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'removepg-'))
    const port = 55500 + Math.floor(Math.random() * 400)
    const pg = new EmbeddedPostgres({ databaseDir: path.join(dir, 'data'), user: 'postgres', password: 'postgres', port, persistent: false, initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: () => {} })
    await pg.initialise()
    await pg.start()
    url = `postgres://postgres:postgres@127.0.0.1:${port}/postgres`
    stop = async () => { await pg.stop().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true }) }
  }
  const root = path.resolve(import.meta.dirname, '..')
  execFileSync(process.execPath, [path.join(root, 'node_modules/tsx/dist/cli.mjs'), 'src/scripts/initDatabase.ts'], { cwd: root, env: { ...process.env, DATABASE_URL: url }, stdio: 'ignore' })
  const c = new Client({ connectionString: url })
  await c.connect()
  for (const f of fs.readdirSync(path.join(root, 'migrations')).sort()) await c.query(fs.readFileSync(path.join(root, 'migrations', f), 'utf8'))
  await c.end()
  project.provide('dbUrl', url)
  return stop
}

declare module 'vitest' {
  export interface ProvidedContext { dbUrl: string }
}
