// Validates src/content.js against the limits in src/kit/schema.js.
// Every message names the step and the limit and says what to do.
//   npm run validate:content                      validate content.js
//   npm run validate:content -- --self-test       run every deliberately bad case on a fixed fixture game (validate-cases.mjs), expect its message, then expect the fix to pass
//   VALIDATE_BAD=<name> npm run validate:content  run one bad case through this command (exits with 1). Add VALIDATE_FIXED=1 for the fixed version.
import { game } from '../src/content.js'
import { validateGame } from '../src/kit/schema.js'
import { cases, fixture, valid } from './validate-cases.mjs'

const clone = value => structuredClone(value)
const messages = issues => issues.map(issue => issue.message)

if (process.argv.includes('--self-test')) {
  const rows = []
  for (const c of cases) {
    const bad = clone(fixture); c.bad(bad)
    const found = messages(validateGame(bad))
    const caught = found.find(m => m.includes(c.expect))
    const fixed = clone(bad); c.fix(fixed)
    const after = messages(validateGame(fixed))
    if (!caught || after.length) rows.push({ case: c.name, 'fails as expected': caught ? 'yes' : `NO (got: ${found[0] ?? 'nothing'})`, 'passes after fix': after.length === 0 ? 'yes' : `NO (${after[0]})` })
  }
  for (const v of valid) {
    const g = clone(fixture); v.make(g)
    const found = messages(validateGame(g))
    if (found.length) rows.push({ case: `valid: ${v.name}`, 'fails as expected': 'n/a', 'passes after fix': `NO (${found[0]})` })
  }
  if (rows.length) {
    console.table(rows)
    process.exitCode = 1
  } else {
    console.log(`Validator self-test passed: ${cases.length} bad cases and ${valid.length} valid edge cases.`)
  }
} else {
  let target = game
  const bad = process.env.VALIDATE_BAD
  if (bad) {
    const c = cases.find(item => item.name === bad)
    if (!c) { console.error(`Unknown VALIDATE_BAD. Choose one of: ${cases.map(item => item.name).join(', ')}`); process.exit(2) }
    target = clone(fixture); c.bad(target); if (process.env.VALIDATE_FIXED) c.fix(target)
  }
  const issues = validateGame(target)
  if (issues.length) {
    for (const issue of issues) console.error(issue.message)
    console.error(`\n${issues.length} content problem${issues.length === 1 ? '' : 's'}. Fix them in src/content.js.`)
    process.exitCode = 1
  } else console.log(`Content is valid (${target.steps.length} steps).`)
}
