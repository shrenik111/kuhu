// One small door to the database.
//
// On the live site this is a real Postgres server (DATABASE_URL). On our laptops
// it is PGlite: the same Postgres, running inside Node, so there is nothing to install.

import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

export interface Db {
  query<Row>(sql: string, values?: unknown[]): Promise<Row[]>
  /**
   * Runs several steps as one. Either all of them happen, or none of them do.
   * When two people wait for each other, one of them starts again. So the steps can run more than once.
   */
  together<Result>(steps: (db: Db) => Promise<Result>): Promise<Result>
  close(): Promise<void>
}

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

export async function openDb(url: string | undefined, folder?: string): Promise<Db> {
  return url ? openServer(url) : openBuiltIn(folder)
}

/** A new or restarting database can start later than we do. Wait up to three minutes for it. */
async function untilReady(pool: pg.Pool) {
  for (let triesLeft = 60; ; triesLeft--) {
    try {
      await pool.query('select 1')
      return
    } catch (error) {
      if (triesLeft === 0) throw error
      console.log(`The database is not ready yet (${(error as Error).message}). Trying again in 3 seconds.`)
      await new Promise((done) => setTimeout(done, 3000))
    }
  }
}

async function openServer(url: string): Promise<Db> {
  const pool = new pg.Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 10_000 })
  // A sleeping database closes idle connections. Without this, Node would stop.
  pool.on('error', (error) => console.error('Lost an idle database connection:', error.message))
  await untilReady(pool)
  await pool.query(schema)

  const wrap = (client: pg.Pool | pg.PoolClient): Db => ({
    async query<Row>(sql: string, values: unknown[] = []) {
      return (await client.query(sql, values)).rows as Row[]
    },
    async together(steps) {
      for (let tries = 1; ; tries++) {
        const one = await pool.connect()
        try {
          await one.query('begin')
          const result = await steps(wrap(one))
          await one.query('commit')
          return result
        } catch (error) {
          await one.query('rollback').catch(() => {})
          if (tries === 3 || !isDeadlock(error)) throw error
        } finally {
          one.release()
        }
      }
    },
    close: () => pool.end(),
  })
  return wrap(pool)
}

async function openBuiltIn(folder?: string): Promise<Db> {
  const lite = new PGlite(folder)
  await lite.exec(schema)

  type Client = Pick<PGlite, 'query'>
  const wrap = (client: Client): Db => ({
    async query<Row>(sql: string, values: unknown[] = []) {
      return (await client.query<Row>(sql, values)).rows
    },
    together: (steps) => lite.transaction((one) => steps(wrap(one as Client))) as never,
    close: () => lite.close(),
  })
  return wrap(lite)
}

const codeOf = (error: unknown) => (error as { code?: string } | null)?.code

/** True when the database refused something because it already exists. */
export const isDuplicate = (error: unknown) => codeOf(error) === '23505'

/** True when somebody deleted a thing while we were adding to it, such as a quiz that a phone was just getting. */
export const isGone = (error: unknown) => codeOf(error) === '23503'

/** True when two people waited for each other, and the database ended our steps. */
const isDeadlock = (error: unknown) => codeOf(error) === '40P01'
