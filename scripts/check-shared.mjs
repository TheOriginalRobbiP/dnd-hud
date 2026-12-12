import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'server', 'src', 'shared')
const destination = path.join(root, 'client', 'src', 'shared')
const ignore = new Set(['rules/rules.test.ts'])

async function listFiles(dir, prefix = '') {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const relative = path.posix.join(prefix, entry.name)
    if (entry.isDirectory()) files.push(...(await listFiles(path.join(dir, entry.name), relative)))
    else if (!ignore.has(relative)) files.push(relative)
  }
  return files.sort()
}

async function hash(file) {
  return createHash('sha256').update(await readFile(file)).digest('hex')
}

const sourceFiles = await listFiles(source)
const destinationFiles = await listFiles(destination)
const allFiles = [...new Set([...sourceFiles, ...destinationFiles])].sort()

const problems = []
for (const file of allFiles) {
  const inSource = sourceFiles.includes(file)
  const inDestination = destinationFiles.includes(file)
  if (!inSource || !inDestination) {
    problems.push(`${file}: missing from ${inSource ? 'client' : 'server'}`)
    continue
  }
  const [a, b] = await Promise.all([hash(path.join(source, file)), hash(path.join(destination, file))])
  if (a !== b) problems.push(`${file}: contents differ`)
}

if (problems.length > 0) {
  console.error('[shared] Client vendored copy is out of sync with server/src/shared:')
  for (const problem of problems) console.error(`  - ${problem}`)
  console.error('[shared] Run: npm run sync:shared')
  process.exit(1)
}

console.log(`[shared] OK — ${sourceFiles.length} files match.`)
