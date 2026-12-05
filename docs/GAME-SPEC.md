# Game spec

Fill this in for each game before building it. See [AUTHORING.md](AUTHORING.md)
for fields and limits. Supply the exact child-facing text for every screen.

- Stage (`rough` or `final`)
- Game ID (`meta.id`)
- Title (`meta.title`)
- Age label (`meta.ageLabel`)
- Tier (`tier`)
- Intro line (`introMeta`)
- End line (`endLine`)
- Intro picture (`illustration`)

## Game logic

In a few lines, explain what the child learns, what they do, which choices are
right and why, and what happens after a not quite answer.

## Screens

The fields above cover the intro and end. Add one block per item in `steps`,
in play order. Copy the block for the screen you need and omit optional fields
you do not use. Put picture filenames without `.png` in `art[].img` or
`opts[].img`. Use `placeholder` in the rough stage.

```js
// Scene
{ type: 'scene', lines: [], guide: '', art: [], facts: [], scene: '' }

// Learn
{ type: 'learn', term: '', text: '', guide: '', example: { icon: '', text: '' } }

// Question (choose amount, cards or list)
{
  kind: '',
  prompt: '',
  opts: [], // Include the exact labels and any img, icon or price fields for this kind.
  right: [], // Zero-based option indexes.
  guide: '',
  ok: '',
  no: '',
  retry: false,
  facts: [],
  scene: ''
}
```

If steps use shared facts, specify them under `scenes` and use the matching
`scene` ID in each step. Review the screens against the
[design principles](DESIGN-RULES.md#design-principles).

## Sound changes

None by default. For any change, list the event and its sound file.
