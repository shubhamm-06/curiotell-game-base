// Validates src/content.js and every preview sample against the limits in src/kit/schema.js.
// Every message names the step and the limit and says what to do.
//   npm run validate:content                      validate content.js and the samples
//   npm run validate:content -- --self-test       run every deliberately bad case, expect its message, then expect the fix to pass
//   VALIDATE_BAD=<name> npm run validate:content  run one bad case through this command (exits with 1). Add VALIDATE_FIXED=1 for the fixed version.
import { game } from '../src/content.js'
import { validateGame, validateSteps } from '../src/kit/schema.js'
import { samples, sampleScenes, sampleStep } from '../src/preview/samples.js'
import { cases, valid } from './validate-cases.mjs'

const clone = value => structuredClone(value)
const messages = issues => issues.map(issue => issue.message)

if (process.argv.includes('--self-test')) {
  const rows = []
  let broken = 0
  for (const c of cases) {
    const bad = clone(game); c.bad(bad)
    const found = messages(validateGame(bad))
    const caught = found.find(m => m.includes(c.expect))
    const fixed = clone(bad); c.fix(fixed)
    const after = messages(validateGame(fixed))
    const ok = Boolean(caught) && after.length === 0
    if (!ok) broken++
    rows.push({ case: c.name, 'fails as expected': caught ? 'yes' : `NO (got: ${found[0] ?? 'nothing'})`, 'passes after fix': after.length === 0 ? 'yes' : `NO (${after[0]})` })
  }
  for (const v of valid) {
    const g = clone(game); v.make(g)
    const found = messages(validateGame(g))
    if (found.length) broken++
    rows.push({ case: `valid: ${v.name}`, 'fails as expected': 'n/a', 'passes after fix': found.length === 0 ? 'yes' : `NO (${found[0]})` })
  }
  console.table(rows)
  if (broken) { console.error(`Validator self-test: ${broken} case(s) did not behave. See the table.`); process.exitCode = 1 }
  else console.log(`Validator self-test passed: ${cases.length} bad cases fail with the expected message and pass after the fix, ${valid.length} valid edge cases pass.`)
} else {
  let target = game
  const bad = process.env.VALIDATE_BAD
  if (bad) {
    const c = cases.find(item => item.name === bad)
    if (!c) { console.error(`Unknown VALIDATE_BAD. Choose one of: ${cases.map(item => item.name).join(', ')}`); process.exit(2) }
    target = clone(game); c.bad(target); if (process.env.VALIDATE_FIXED) c.fix(target)
  }
  const issues = validateGame(target)
  // Samples are steps in the same shape as content.js, so they obey the same limits.
  for (const name of Object.keys(samples)) {
    const kinds = samples[name].type === 'question' || !samples[name].type ? ['amount', 'cards', 'list'] : [null]
    for (const kind of kinds) issues.push(...validateSteps([sampleStep(name, kind ?? undefined)], sampleScenes, () => `Sample "${name}"${kind ? ` (${kind})` : ''}`))
  }
  if (issues.length) {
    for (const issue of issues) console.error(issue.message)
    console.error(`\n${issues.length} content problem${issues.length === 1 ? '' : 's'}. Fix them in src/content.js or src/preview/samples.js.`)
    process.exitCode = 1
  } else console.log(`Content is valid (${target.steps?.length ?? target.questions?.length} steps, ${Object.keys(samples).length} samples).`)
}
