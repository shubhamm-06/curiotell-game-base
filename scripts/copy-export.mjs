// Writes every line of child-facing copy to docs/copy-review.md and .csv for review. Both files are git ignored.
import { mkdir, writeFile } from 'node:fs/promises'
import { game } from '../src/content.js'
import { resolveFacts, stepType } from '../src/kit/steps.js'
await mkdir('docs', { recursive: true })
const rows = []
function add(path, question, role, text, answer = false) { rows.push({ path, question, role, text, characters: [...text].length, answer, reviewer: '' }) }
add('title', '', 'intro title', game.meta.title); add('ageLabel', '', 'age label', game.meta.ageLabel); add('introMeta', '', 'intro meta', game.introMeta); add('strings.play', '', 'action', 'Play')
const facts = (where, qn, list, kind) => list.forEach(([label, value], j) => { add(`${where}.facts.${j}.label`, qn, `${kind} fact label`, label); add(`${where}.facts.${j}.value`, qn, `${kind} fact value`, value) })
let qn = 0
game.steps.forEach((step, i) => {
  const type = stepType(step), where = `steps.${i}`
  if (type === 'scene') {
    step.lines.forEach((line, j) => add(`${where}.lines.${j}`, '', 'scene line', line))
    ;(step.art ?? []).forEach((part, j) => { if (part.label) add(`${where}.art.${j}.label`, '', 'picture label', part.label); if (part.money !== undefined) add(`${where}.art.${j}.money`, '', 'money shown', `₹${part.money}`) })
    facts(where, '', resolveFacts(step, game.scenes), 'scene')
    add(`${where}.guide`, '', 'guide line', step.guide ?? 'Read the story. Then tap Start. (default)')
    return
  }
  if (type === 'learn') {
    add(`${where}.term`, '', 'new word', step.term); add(`${where}.text`, '', 'definition', step.text)
    if (step.example) add(`${where}.example`, '', 'example', step.example.text)
    add(`${where}.guide`, '', 'guide line', step.guide ?? 'Read the new word. Then tap Got it. (default)')
    return
  }
  qn++
  add(`${where}.prompt`, qn, 'question', step.prompt); add(`${where}.guide`, qn, 'guide before a tap', step.guide)
  facts(where, qn, resolveFacts(step, game.scenes), 'question')
  step.opts.forEach((option, j) => { add(`${where}.opts.${j}`, qn, 'option', option.label, step.right.includes(j)); if (option.price) add(`${where}.opts.${j}.price`, qn, 'option price', `₹${option.price}`) })
  add(`${where}.ok`, qn, 'right feedback', step.ok); add(`${where}.no`, qn, 'not quite feedback', step.no); add('strings.continue', qn, 'action', 'Continue')
})
add('strings.complete', '', 'end title', 'Level complete'); add('endLine', '', 'end line', game.endLine); add('strings.replay', '', 'action', 'Replay')
const headers = ['id path', 'question number', 'role', 'text', 'character count', 'answer flag', 'Reviewer note']
const esc = value => `"${String(value).replaceAll('"', '""')}"`
const csv = [headers, ...rows.map(r => [r.path, r.question, r.role, r.text, r.characters, r.answer ? 'yes' : 'no', r.reviewer])].map(r => r.map(esc).join(',')).join('\n')
await writeFile('docs/copy-review.csv', csv + '\n')
const amounts = [...new Set(rows.flatMap(r => r.text.match(/₹[\d,]+/g) || []))]
const table = rows.map(r => [r.path, r.question, r.role, r.text, r.characters, r.answer ? 'yes' : 'no', ''].join(' | ')).join('\n')
await writeFile('docs/copy-review.md', `# Copy review\n\n${headers.join(' | ')}\n${headers.map(() => '-').join(' | ')}\n${table}\n\n## Amounts used\n\n${amounts.join(', ') || 'None'}\n`)
console.log('Wrote docs/copy-review.csv and docs/copy-review.md')
