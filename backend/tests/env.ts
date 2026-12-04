import { inject } from 'vitest'

// Must run before src/db.ts is imported: the pool reads DATABASE_URL once.
process.env.DATABASE_URL = inject('dbUrl')
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-000'
process.env.CORS_ALLOWED_ORIGINS = 'http://localhost:3000'
