import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

describe('debug spawn', () => {
  it('inner node --test status', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ocae-spawn-debug-'))
    await fs.mkdir(path.join(root, 'src'), { recursive: true })
    await fs.mkdir(path.join(root, 'test'), { recursive: true })
    await fs.writeFile(path.join(root, 'src', 'add.mjs'), 'export function add(a, b) { return a - b }\n', 'utf8')
    await fs.writeFile(path.join(root, 'test', 'add.test.mjs'), `import { test } from 'node:test'
import assert from 'node:assert/strict'
import { add } from '../src/add.mjs'
test('add returns sum', () => { assert.equal(add(2, 3), 5) })
`, 'utf8')
    const result = spawnSync(process.execPath, ['--test', 'test/add.test.mjs'], { cwd: root, encoding: 'utf8', timeout: 120000, shell: false, maxBuffer: 4 * 1024 * 1024 })
    console.log('STATUS:', result.status, 'ERROR:', result.error?.message || null)
    console.log('STDOUT:', String(result.stdout).slice(0, 300).replace(/\n/g, ' | '))
    console.log('NODE_TEST_CONTEXT:', process.env.NODE_TEST_CONTEXT)
    await fs.rm(root, { recursive: true, force: true })
  })
})
