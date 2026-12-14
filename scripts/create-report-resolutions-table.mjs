// Remembers what an admin decided about reported content, so a report already handled stops
// showing up as pending. Safe to run more than once.
// Usage: node --env-file=.env.local scripts/create-report-resolutions-table.mjs
import pg from 'pg'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  await client.query(`
    create table if not exists report_resolutions (
      "targetId" text primary key,
      action text not null,
      "resolvedBy" text not null,
      "resolvedAt" timestamp not null default now()
    )
  `)
  await client.query('alter table report_resolutions enable row level security')
  console.log('report_resolutions lista.')
} finally {
  await client.end()
}
