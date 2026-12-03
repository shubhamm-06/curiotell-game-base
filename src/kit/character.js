import { createAvatar } from '@dicebear/core'
import * as style from '@dicebear/adventurer'

// All characters use the DiceBear "Adventurer" style so they look like one family.
// Option names and values come from the installed package schema (node_modules/@dicebear/adventurer).
// Adventurer has no clothing or background colour, so the fixed options are hair, hair colour and skin tone.
// To add a character, add one entry here. Nothing else needs to change.
export const CHARACTERS = [
  { id: 'mira', name: 'Mira', seed: 'mira', options: { hair: ['long15'], hairColor: ['ab2a18'], skinColor: ['f2d3b1'] } },
  { id: 'kabir', name: 'Kabir', seed: 'kabir', options: { hair: ['short03'], hairColor: ['0e0e0e'], skinColor: ['9e5622'] } },
  { id: 'anaya', name: 'Anaya', seed: 'anaya', options: { hair: ['long13'], hairColor: ['562306'], skinColor: ['ecad80'] } },
  { id: 'veer', name: 'Veer', seed: 'veer', options: { hair: ['short01'], hairColor: ['e5d7a3'], skinColor: ['f2d3b1'] } },
  { id: 'zoya', name: 'Zoya', seed: 'zoya', options: { hair: ['long19'], hairColor: ['592454'], skinColor: ['763900'] } },
  { id: 'dev', name: 'Dev', seed: 'dev', options: { hair: ['short10'], hairColor: ['6a4e35'], skinColor: ['ecad80'] } }
]
export const DEFAULT_CHARACTER_ID = 'mira'

// The key "oops" is kept for the not-quite-right moment, but the face is a curious, encouraging one.
export const EXPRESSIONS = {
  ask: { eyes: ['variant24'], eyebrows: ['variant09'], mouth: ['variant01'] },
  happy: { eyes: ['variant19'], eyebrows: ['variant10'], mouth: ['variant26'] },
  oops: { eyes: ['variant24'], eyebrows: ['variant08'], mouth: ['variant02'] }
}

const plain = { hairProbability: 100, glassesProbability: 0, earringsProbability: 0, featuresProbability: 0 }
const byId = Object.fromEntries(CHARACTERS.map(c => [c.id, c]))
const memo = new Map()
const warned = new Set()

/** Returns the registry entry for an id. Unknown ids fall back to the default and warn once. */
export function getCharacter(id) {
  if (!id) return byId[DEFAULT_CHARACTER_ID]
  if (byId[id]) return byId[id]
  if (!warned.has(id)) { warned.add(id); console.warn(`[CurioTell] Unknown character "${id}", using "${DEFAULT_CHARACTER_ID}".`) }
  return byId[DEFAULT_CHARACTER_ID]
}

/**
 * @param {{id?:string,seed?:string,options?:Record<string,unknown>}} [character] game.character from content.js
 * @returns {{ask:string,happy:string,oops:string}} one transparent SVG data URI per expression
 */
export function createFaces(character = {}) {
  const entry = getCharacter(character.id)
  const base = { ...plain, ...entry.options, ...(character.options || {}), seed: character.seed || entry.seed }
  const key = JSON.stringify(base)
  if (!memo.has(key)) memo.set(key, Object.fromEntries(Object.entries(EXPRESSIONS).map(([name, face]) => [name, createAvatar(style, { ...base, ...face }).toDataUri()])))
  return memo.get(key)
}
