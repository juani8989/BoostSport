// Creates the table for account ID numbers (DNI, RUT, CPF…), used to confirm it's really the
// owner when they reset a forgotten password. Only a keyed hash and the last 3 characters are
// stored, never the number itself. Safe to run more than once.
// Usage: node --env-file=.env.local scripts/create-id-numbers-table.mjs
import pg from 'pg'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  await client.query(`
    create table if not exists id_numbers (
      "userId" text primary key references "user"(id) on delete cascade,
      hash text not null,
      last3 text not null,
      "updatedAt" timestamp not null default now()
    )
  `)
  // Closed to Supabase's public API: only the app reads it.
  await client.query('alter table id_numbers enable row level security')
  console.log('id_numbers lista.')
} finally {
  await client.end()
}
