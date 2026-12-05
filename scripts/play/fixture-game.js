// A small game for check:play. It has every step type and every question kind, a question with 3 facts and 4 options,
// picture cards with 2, 3 and 4 options (prices up to ₹1,000), and scenes with notes and coins up to ₹1,000.
// The text is neutral on purpose: it only has to be realistic in length. It is validated with the same schema as a real game before it is played.
// Step 6 (index 5) is the one question without retry: check:play takes a not quite tap on it.
export const game = {
  meta: { id: 'play-fixture', title: 'Play check fixture', ageLabel: 'Ages X to Y', storage: { done: 'curiotell.play-fixture.done.v1', audio: 'curiotell.play-fixture.audio.v1' } },
  tier: '1',
  introMeta: 'Every step type and question kind.',
  endLine: 'Every step type was played.',
  illustration: 'placeholder',
  scenes: { shared: { facts: [['Fact one', '₹1,000'], ['Fact two', '20'], ['Fact three', '30']] } },
  steps: [
    { type: 'scene', scene: 'shared', art: [{ img: 'placeholder', label: 'Picture' }, { money: 1000 }, { money: 5 }], lines: ['Scene line goes here.', 'A second scene line goes here.'], guide: 'Guide line goes here. Say what to do.' },
    { type: 'learn', term: 'Term', text: 'Definition goes here.', guide: 'Guide line goes here. Say what to do.', example: { icon: 'lightbulb', text: 'Example goes here.' } },
    { kind: 'amount', prompt: 'Amount question goes here?', guide: 'Guide line goes here. Say what to tap.', facts: [['Fact one', '₹1,000'], ['Fact two', '20'], ['Fact three', '30']], opts: [{ label: '₹10' }, { label: '₹1,000' }, { label: '₹55' }, { label: '₹115' }], right: [1], ok: 'Right answer line goes here.', no: 'Not quite line goes here.' },
    { kind: 'cards', retry: true, prompt: 'Cards question goes here?', guide: 'Guide line goes here. Say what to tap.', opts: [{ img: 'placeholder', label: 'Option A' }, { img: 'placeholder', label: 'Option B' }, { img: 'placeholder', label: 'Option C' }], right: [0], ok: 'Right answer line goes here.', no: 'Try again line goes here.' },
    { kind: 'list', prompt: 'List question goes here?', guide: 'Guide line goes here. Say what to tap.', opts: [{ icon: 'star', label: 'Option A' }, { img: 'placeholder', label: 'Option B' }, { icon: 'target', label: 'Option C' }, { icon: 'tag', label: 'Option D' }], right: [1], ok: 'Right answer line goes here.', no: 'Not quite line goes here.' },
    { kind: 'cards', prompt: 'Cards with prices goes here?', guide: 'Guide line goes here. Say what to tap.', opts: [{ img: 'placeholder', label: 'Option A', price: 1000 }, { img: 'placeholder', label: 'Option B', price: 600 }, { img: 'placeholder', label: 'Option C', price: 45 }, { img: 'placeholder', label: 'Option D', price: 7 }], right: [2], ok: 'Right answer line goes here.', no: 'Not quite line goes here.' },
    { type: 'scene', lines: ['Scene line goes here.'], art: [{ money: 1000 }] },
    { kind: 'cards', retry: true, prompt: 'Two cards with prices go here?', guide: 'Guide line goes here. Say what to tap.', opts: [{ img: 'placeholder', label: 'Option A', price: 1000 }, { img: 'placeholder', label: 'Option B', price: 25 }], right: [1], ok: 'Right answer line goes here.', no: 'Try again line goes here.' },
    { kind: 'cards', prompt: 'Three cards with prices go here?', guide: 'Guide line goes here. Say what to tap.', opts: [{ img: 'placeholder', label: 'Option A', price: 1000 }, { img: 'placeholder', label: 'Option B', price: 250 }, { img: 'placeholder', label: 'Option C', price: 9 }], right: [0], ok: 'Right answer line goes here.', no: 'Not quite line goes here.' }
  ]
}
