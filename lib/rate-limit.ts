import { pool } from '@/lib/db'

/**
 * Counts one use of `key` and says whether it is still within `limit` uses per `windowSeconds`.
 * Kept in the database so every server instance shares the same count.
 */
export async function withinLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const { rows } = await pool.query<{ hits: number }>(
    `insert into rate_limits (key, hits, "windowStart") values ($1, 1, now())
     on conflict (key) do update set
       hits = case when rate_limits."windowStart" < now() - make_interval(secs => $2) then 1 else rate_limits.hits + 1 end,
       "windowStart" = case when rate_limits."windowStart" < now() - make_interval(secs => $2) then now() else rate_limits."windowStart" end
     returning hits`,
    [key, windowSeconds],
  )
  return rows[0].hits <= limit
}
