// Creates the table that caps how often costly endpoints (the AI search at sign-up) can be called.
// Safe to run more than once. Usage: node --env-file=.env.local scripts/create-rate-limit-table.mjs
import pg from 'pg'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  await client.query(`
    create table if not exists rate_limits (
      key text primary key,
      hits integer not null,
      "windowStart" timestamptz not null
    )
  `)
  // Only the app touches it, never Supabase's public API.
  await client.query('alter table rate_limits enable row level security')
  console.log('rate_limits lista.')
} finally {
  await client.end()
}
