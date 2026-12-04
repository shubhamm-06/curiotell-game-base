// Writes every line of child-facing copy to docs/copy-review.md and .csv for review. Placeholders {price} and {left} are filled in for each pay item.
import { mkdir, writeFile } from 'node:fs/promises'
import { game } from '../src/content.js'
import { fillPlaceholders, resolveFacts, stepType } from '../src/kit/steps.js'
import { remainderFor } from '../src/kit/money.js'
await mkdir('docs', { recursive: true })
const rows = []
function add(path, question, role, text, answer = false) { rows.push({ path, question, role, text, characters: [...text].length, answer, reviewer: '' }) }
add('title', '', 'intro title', game.meta.title); add('ageLabel', '', 'age label', game.meta.ageLabel); add('introMeta', '', 'intro meta', game.introMeta); add('strings.play', '', 'action', 'Play')
const steps = game.steps ?? game.questions ?? []
const facts = (where, qn, list, kind) => list.forEach(([label, value], j) => { add(`${where}.facts.${j}.label`, qn, `${kind} fact label`, label); add(`${where}.facts.${j}.value`, qn, `${kind} fact value`, value) })
let qn = 0
steps.forEach((step, i) => {
  const type = stepType(step), where = `steps.${i}`
  if (type === 'scene') {
    step.lines.forEach((line, j) => add(`${where}.lines.${j}`, '', 'scene line', line))
    ;(step.art ?? []).forEach((part, j) => { if (part.label) add(`${where}.art.${j}.label`, '', 'picture label', part.label); if (part.money !== undefined) add(`${where}.art.${j}.money`, '', 'money shown', `₹${part.money}`) })
    facts(where, '', step.facts ?? [], 'scene')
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
  if (type === 'pay') {
    add(`${where}.line`, qn, 'pay question', step.line); add(`${where}.guide`, qn, 'guide before the pick', step.guide)
    step.items.forEach((item, j) => add(`${where}.items.${j}.label`, qn, 'item label', item.label))
    step.items.forEach((item, j) => add(`${where}.items.${j}.price`, qn, 'item price', `₹${item.price}`))
    add(`${where}.wallet`, qn, 'wallet amount', `₹${step.wallet}`)
    step.choices.forEach((value, j) => add(`${where}.choices.${j}`, qn, 'remainder choice', `₹${value}`, step.items.some(item => remainderFor(step.wallet, item.price) === value)))
    for (const name of ['ask', 'hint', 'ok', 'result', 'paidGuide']) step.items.forEach((item, j) => add(`${where}.${name}.${j}`, qn, `${name} for ${item.label}`, fillPlaceholders(step[name], { price: item.price, left: remainderFor(step.wallet, item.price) })))
    add('strings.pay', qn, 'action', 'Pay'); add('strings.compare', qn, 'action', 'Compare')
    return
  }
  if (type === 'compare') {
    add(`${where}.heading`, qn, 'compare question', step.heading); add(`${where}.compareLine`, qn, 'compare line (guide)', step.compareLine); add(`${where}.pickLabel`, qn, 'pick label', step.pickLabel)
    const pay = steps.slice(0, i).reverse().find(item => stepType(item) === 'pay')
    pay?.items.forEach((item, j) => { const values = { price: item.price, left: remainderFor(pay.wallet, item.price) }; add(`${where}.payText.${j}`, qn, `card text for ${item.label}`, fillPlaceholders(step.payText, values)); add(`${where}.leftText.${j}`, qn, `card text for ${item.label}`, fillPlaceholders(step.leftText, values)) })
    add('strings.nextStep', qn, 'action', 'Next')
    return
  }
  add(`${where}.prompt`, qn, 'question', step.prompt); add(`${where}.guide`, qn, 'guide before a tap', step.guide)
  facts(where, qn, resolveFacts(step, game.scenes), 'question')
  step.opts.forEach((option, j) => { add(`${where}.opts.${j}`, qn, 'option', typeof option === 'string' ? option : option.label, step.right.includes(j)); if (option.price) add(`${where}.opts.${j}.price`, qn, 'option price', `₹${option.price}`) })
  add(`${where}.ok`, qn, 'correct feedback', step.ok); add(`${where}.no`, qn, 'not correct feedback', step.no); add('strings.continue', qn, 'action', 'Continue')
})
add('strings.complete', '', 'end title', 'Level complete'); add('endLine', '', 'end line', game.endLine); add('strings.replay', '', 'action', 'Replay')
const headers=['id path','question number','role','text','character count','answer flag','Reviewer note'];const esc=s=>`"${String(s).replaceAll('"','""')}"`;const csv=[headers,...rows.map(r=>[r.path,r.question,r.role,r.text,r.characters,r.answer?'yes':'no',r.reviewer])].map(r=>r.map(esc).join(',')).join('\n');await writeFile('docs/copy-review.csv',csv+'\n');const amounts=[...new Set(rows.flatMap(r=>r.text.match(/₹\d+/g)||[]))];await writeFile('docs/copy-review.md',`# Copy review\n\n${headers.join(' | ')}\n${headers.map(()=>'-').join(' | ')}\n${rows.map(r=>[r.path,r.question,r.role,r.text,r.characters,r.answer?'yes':'no',''].join(' | ')).join('\n')}\n\n## Amounts used\n\n${amounts.join(', ')||'None'}\n`);console.log('Wrote docs/copy-review.csv and docs/copy-review.md')
