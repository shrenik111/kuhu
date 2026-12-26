// "npm run reset" clears the database on this laptop. The sample college comes
// back the next time the server starts. It never touches the live database.

import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

rmSync(fileURLToPath(new URL('../../.data/pglite', import.meta.url)), { recursive: true, force: true })
console.log('Cleared. Start the site again to get fresh sample data.')
