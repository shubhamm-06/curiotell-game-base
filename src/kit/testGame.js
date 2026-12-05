// Fixture steps for the unit tests of the state logic. Tests use this, not src/content.js, so they keep working in any game.
export const steps = [
  { type: 'scene', lines: ['Scene line.'] },
  { kind: 'cards', retry: true, prompt: 'Question with retry?', guide: 'Guide line.', opts: [{ img: 'placeholder', label: 'Option A', price: 5 }, { img: 'placeholder', label: 'Option B', price: 8 }], right: [0], ok: 'Right line.', no: 'Try again line.' },
  { kind: 'amount', prompt: 'Question without retry?', guide: 'Guide line.', opts: [{ label: 'Option A' }, { label: 'Option B' }], right: [1], ok: 'Right line.', no: 'Not quite line.' },
  { type: 'learn', term: 'Term', text: 'Definition line.' },
  { kind: 'list', prompt: 'Last question?', guide: 'Guide line.', opts: [{ label: 'Option A' }, { label: 'Option B' }], right: [0], ok: 'Right line.', no: 'Not quite line.' }
]
