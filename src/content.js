// A game is a flat list of steps. Edit this file to make a new Adventure. Run `npm run validate:content` after every edit.
// Game fields: id, title, tier, optional theme, optional palette (an id from src/kit/palettes.js, default slate) and character ({id} from src/kit/character.js: mira, kabir, anaya, veer, zoya, dev; default mira),
// introMeta, endLine, ageLabel, illustration, optional scenes, and steps (3 to 10 question steps, 16 steps in all).
// scenes: a dictionary of balances reused across steps, { id: { facts: [[label (16), value (10)], ...] } } with up to 3 facts.
// Step types (the `type` field):
//   question (default): kind, prompt (90 chars), optional scene id and facts, opts (2 to 4; label max 24; icon optional and listed in icon-names.js;
//     img required for cards and optional for list), right (valid indexes), ok and no (80 chars each). Older content may keep type as the chip label.
//   scene: lines (1 or 2 lines, 80 chars each), plus scene id or facts. Setup text lives here, never in a question.
//   learn: term (24), text (90), optional example { icon, text (80) }. One term per step.
// A beat with a setup, a definition and a question becomes a scene, a learn and a question step. See docs/AUTHORING.md.
export const game = {
 id:'money-adventure', title:'Money Adventure', tier:'2', introMeta:'Make smart choices as you explore.', endLine:'Great choices build money skills.', ageLabel:'Ages 8 to 11', illustration:'purse', character:{id:'mira'},
 scenes:{ wallet:{ facts:[['Wallet','₹80'],['Account','₹120']] } },
 steps:[
  {type:'scene',scene:'wallet',lines:['You have ₹80 in your wallet and ₹120 in your account.']},
  {type:'learn',term:'Saving',text:'Saving means keeping some money for later.',example:{icon:'piggy-bank',text:'You keep ₹20 of your pocket money for next month.'}},
  {kind:'amount',type:'Choose the correct answer',scene:'wallet',prompt:'Which choice keeps money for later?',opts:[{label:'Spend'},{label:'Save'},{label:'Share'}],right:[1],ok:'Saving keeps money for later.',no:'Think about the goal.'},
  {kind:'cards',type:'Choose the correct answer',prompt:'Which place sells fresh fruit?',opts:[{img:'convenience_store',label:'Small shop'},{img:'purse',label:'A wallet'}],right:[0],ok:'A small shop can sell fresh fruit.',no:'A wallet holds money, not fruit.'},
  {kind:'list',type:'Match the following · 1 of 2',prompt:'Which item is a need for school?',opts:[{icon:'book-open',label:'Notebook'},{icon:'gift',label:'Toy'}],right:[0],ok:'A notebook helps with schoolwork.',no:'A toy is fun, but it is not schoolwork.'}
 ]
}
