// Palette registry. A palette is data: one entry below. Hex values are allowed in this file and in tokens.css only.
// Every other colour (tints, ledges, borders, picked, correct and not correct fills, icon colours, hint cloud, bubble, disabled state)
// is derived from these anchors by the rules in tokens.css and kit.css. Do not add derived colours here.
//
// Entry format:
//   id: lowercase id used by content.js (`palette: 'candy'`), the `?palette=` URL parameter and `data-palette` on the root element
//   name, description: shown in the Playground
//   suggestedTheme: optional 'light' or 'dark'. The Playground hints at it. It is never forced.
//   light, dark: the anchors. page, surface, line, ink, muted, tier1, tier2, tier3, gold, goldLedge, correct, notCorrect.
//     The dark set uses the lighter dark variants of the tier colours.
//
// To add a palette, add one entry. Nothing else changes.
// "slate" is the default and is defined in tokens.css (the entry here mirrors those values for the Playground and the checks, and
// `npm run check:palettes` fails if the two differ). `builtin: true` means no anchor CSS is generated for it.
export const DEFAULT_PALETTE = 'slate'

export const PALETTES = [
  {
    id: 'slate', name: 'Soft Slate', description: 'Current. Calm and neutral.', builtin: true,
    light: { page: '#FAFBFC', surface: '#FFFFFF', line: '#E3E7EE', ink: '#1D2433', muted: '#5E6675', tier1: '#F75C03', tier2: '#2274A5', tier3: '#D90368', gold: '#F1C40F', goldLedge: '#B08E00', correct: '#00A650', notCorrect: '#F75C03' },
    dark: { page: '#2D3748', surface: '#3A465A', line: '#4C5A70', ink: '#E6EBF2', muted: '#B0BBCB', tier1: '#E08A5C', tier2: '#5E9AC0', tier3: '#C4678F', gold: '#E6C36A', goldLedge: '#A08436', correct: '#5FB88A', notCorrect: '#E08A5C' }
  },
  {
    id: 'candy', name: 'Candy Pop', description: 'Sweet pink, playful purple.',
    light: { page: '#FFF6FA', surface: '#FFFFFF', line: '#F2D4E4', ink: '#2B1A44', muted: '#6B5782', tier1: '#FF6B35', tier2: '#3D7BFF', tier3: '#D62FA0', gold: '#FFCA28', goldLedge: '#C79100', correct: '#12A874', notCorrect: '#E8631F' },
    dark: { page: '#241A33', surface: '#33264D', line: '#4A3A6B', ink: '#F6ECFF', muted: '#C9B8E6', tier1: '#FF9B73', tier2: '#7FA8FF', tier3: '#F27BC6', gold: '#FFD45E', goldLedge: '#B8902A', correct: '#5FE0B0', notCorrect: '#FFA066' }
  },
  {
    id: 'jungle', name: 'Jungle Quest', description: 'Leafy, adventure feel.',
    light: { page: '#F4FAF0', surface: '#FFFFFF', line: '#D9E8D0', ink: '#1B2F22', muted: '#4F6657', tier1: '#E8710A', tier2: '#177E9E', tier3: '#B83280', gold: '#F2C230', goldLedge: '#A87F00', correct: '#2E9E4F', notCorrect: '#D9640F' },
    dark: { page: '#16261C', surface: '#22382B', line: '#365142', ink: '#E8F5E9', muted: '#B2CDB8', tier1: '#F5A55C', tier2: '#5FC0DD', tier3: '#E079B5', gold: '#F0CC5A', goldLedge: '#A07F1E', correct: '#6FD98A', notCorrect: '#F59A5A' }
  },
  {
    // light muted was #4B6B7A (4.46:1 on the tier 3 tint, the end screen credit line). #496978 gives 4.59:1.
    id: 'ocean', name: 'Ocean Splash', description: 'Fresh aqua and coral.',
    light: { page: '#F0FAFD', surface: '#FFFFFF', line: '#D3EAF2', ink: '#12303F', muted: '#496978', tier1: '#FF6F59', tier2: '#0E7FB8', tier3: '#C2287F', gold: '#FFC83D', goldLedge: '#B88700', correct: '#0F9D74', notCorrect: '#E8602C' },
    dark: { page: '#0F2230', surface: '#183347', line: '#2A4B63', ink: '#E4F4FB', muted: '#A9CADB', tier1: '#FF9A86', tier2: '#5FB8E8', tier3: '#E179B4', gold: '#F7D060', goldLedge: '#A98A28', correct: '#4FD6AE', notCorrect: '#FF9A66' }
  },
  {
    id: 'space', name: 'Space Arcade', description: 'Neon night, game-like.', suggestedTheme: 'dark',
    light: { page: '#F3F1FF', surface: '#FFFFFF', line: '#DAD4F5', ink: '#1E1B4B', muted: '#5B5791', tier1: '#F97316', tier2: '#4F6BFF', tier3: '#C026D3', gold: '#FACC15', goldLedge: '#A16207', correct: '#16A34A', notCorrect: '#EA580C' },
    dark: { page: '#0F0B2E', surface: '#1B1650', line: '#322B7A', ink: '#F1EEFF', muted: '#B7B0F0', tier1: '#FFA94D', tier2: '#7C9BFF', tier3: '#F08CFF', gold: '#FFD84D', goldLedge: '#A8841E', correct: '#4ADE80', notCorrect: '#FF9B54' }
  }
]
