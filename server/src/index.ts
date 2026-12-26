// Starts the server.

import { mkdirSync } from 'node:fs'
import { createServer, type RequestListener } from 'node:http'
import { fileURLToPath } from 'node:url'
import { makeApp } from './app.ts'
import { openDb } from './db.ts'
import { seedIfEmpty } from './seed.ts'

// On our laptops the port is written in package.json. The live host sets PORT.
const port = Number(process.argv[2] ?? process.env.PORT ?? 3000)
const url = process.env.DATABASE_URL

// The door opens first and the database second. A page that arrives early waits a
// moment instead of failing, and a second copy of Kuhu stops before it can touch
// the same database.
let ready!: (app: RequestListener) => void
const app = new Promise<RequestListener>((done) => (ready = done))
const server = createServer((req, res) => void app.then((answer) => answer(req, res)))

server.once('error', (error: NodeJS.ErrnoException) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is busy. Is Kuhu already running in another window?` : error)
  process.exit(1)
})

server.listen(port, async () => {
  const folder = fileURLToPath(new URL('../../.data/', import.meta.url))
  if (!url) mkdirSync(folder, { recursive: true })
  const db = await openDb(url, `${folder}pglite`)
  if (await seedIfEmpty(db)) console.log('Added the sample college.')
  ready(makeApp(db))
  console.log(`Kuhu's server is ready on port ${port}, using ${url ? 'Postgres' : 'the built-in database'}.`)

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      server.close()
      void db.close().finally(() => process.exit(0))
    })
  }
})
