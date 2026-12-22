import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { runPipeline } from './runtime/pipeline/pipeline.mjs'
import { createTask } from './runtime/contracts/index.mjs'

describe('debug', () => {
  it('controlled failure', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ocae-obs-min-'))
    await fs.mkdir(path.join(root, 'src'), { recursive: true })
    await fs.mkdir(path.join(root, 'test'), { recursive: true })
    const buildExecutor = async () => {
      await fs.writeFile(path.join(root, 'src', 'add.mjs'), 'export function add(a, b) { return a - b }\n', 'utf8')
      await fs.writeFile(path.join(root, 'test', 'add.test.mjs'), `import { test } from 'node:test'
import assert from 'node:assert/strict'
import { add } from '../src/add.mjs'
test('add returns sum', () => { assert.equal(add(2, 3), 5) })
`, 'utf8')
      return { changed_files: ['src/add.mjs', 'test/add.test.mjs'], errors: [] }
    }
    const task = createTask({ run_id: `obs-min-${Date.now()}`, task: 'implement add with passing test', repository: root })
    const result = await runPipeline({
      taskInput: task,
      repoRoot: root,
      nativePlan: { plan: { targets: [{ path: 'src/add.mjs', description: 'add' }], acceptance_criteria: ['add(2,3) returns 5'], required_tests: ['node --test test/add.test.mjs'], risks: [], build_scope: { files: ['src/add.mjs', 'test/add.test.mjs'] } } },
      buildExecutor,
      verifyChecks: [
        { command: process.execPath, args: ['--check', 'src/add.mjs'], cwd: root },
        { command: process.execPath, args: ['--test', 'test/add.test.mjs'], cwd: root },
      ],
    })
    console.log('DECISION:', result.decision.decision, result.decision.reason_code)
    console.log('PASSED:', result.verification.verification.passed, 'SIG:', result.verification.verification.failure_signature)
    console.log('CHECKS:', JSON.stringify(result.verification.verification.checks.map((c) => ({ cmd: c.command, passed: c.passed, exit_code: c.exit_code, sig: c.failure_signature, error: c.error }))))
    console.log('EVENTS:', JSON.stringify(result.events.filter((e) => e.phase === 'VERIFY' || e.phase === 'BUILD').map((e) => ({ phase: e.phase, attempt: e.attempt, status: e.status }))))
    await fs.rm(root, { recursive: true, force: true })
  })
})
