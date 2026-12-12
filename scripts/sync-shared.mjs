import { cp, mkdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'server', 'src', 'shared')
const destination = path.join(root, 'client', 'src', 'shared')

await rm(destination, { recursive: true, force: true })
await mkdir(path.dirname(destination), { recursive: true })
await cp(source, destination, { recursive: true })

// The client build does not include vitest, so the server-only test file is excluded.
await rm(path.join(destination, 'rules', 'rules.test.ts'), { force: true })

console.log(`[shared] Synced ${path.relative(root, source)} -> ${path.relative(root, destination)}`)
