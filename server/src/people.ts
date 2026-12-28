// Signing in, and knowing who is asking.

import { createHash, randomBytes, scrypt as slowHash, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { Me, Role } from '../../shared/src/types.ts'
import type { Db } from './db.ts'

export interface Person extends Me {
  officeId: number | null
}

const scrypt = promisify(slowHash) as (password: string, salt: Buffer, length: number) => Promise<Buffer>
/** Offices and teachers sign in every day. Students stay signed in for a semester, or they would miss the first chirps. */
const hoursOf = (role: Role) => (role === 'student' ? 24 * 120 : 12)

/** Scrambles a password with random salt, so a leaked table does not leak passwords. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await scrypt(password, salt, 32)).toString('hex')}`
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(':').map((part) => Buffer.from(part, 'hex'))
  return timingSafeEqual(await scrypt(password, salt, 32), key)
}

/** Scrambles a secret, so that nobody can use what they find in our database. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

interface PersonRow {
  id: number
  name: string
  role: Role
  office_id: number | null
  office: string | null
  password: string
}

const toPerson = (row: PersonRow): Person => ({
  id: row.id,
  name: row.name,
  role: row.role,
  office: row.office,
  officeId: row.office_id,
})

// Used when the login does not exist, so that wrong logins take just as long as wrong passwords.
const nobody = hashPassword(randomBytes(8).toString('hex'))

/** Returns a new session token, or null when the login or password is wrong. */
export async function signIn(db: Db, login: string, password: string): Promise<{ token: string; hours: number; person: Person } | null> {
  const [row] = await db.query<PersonRow>(
    `select p.id, p.name, p.role, p.office_id, p.password, o.name as office
     from people p left join offices o on o.id = p.office_id
     where p.login = $1`,
    [login.trim().toLowerCase()],
  )
  const correct = await passwordMatches(password, row?.password ?? (await nobody))
  if (!row || !correct) return null

  const token = randomBytes(32).toString('hex')
  const hours = hoursOf(row.role)
  await db.query('delete from sessions where expires_at < now()')
  await db.query(
    `insert into sessions (token_hash, person_id, expires_at)
     values ($1, $2, now() + make_interval(hours => $3::int))`,
    [hashToken(token), row.id, hours],
  )
  return { token, hours, person: toPerson(row) }
}

export async function whoIs(db: Db, token: string): Promise<Person | null> {
  const [row] = await db.query<PersonRow>(
    `select p.id, p.name, p.role, p.office_id, p.password, o.name as office
     from sessions s
     join people p on p.id = s.person_id
     left join offices o on o.id = p.office_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  )
  return row ? toPerson(row) : null
}

export async function signOut(db: Db, token: string): Promise<void> {
  await db.query('delete from sessions where token_hash = $1', [hashToken(token)])
}
