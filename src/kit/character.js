import { createAvatar } from '@dicebear/core'
import * as style from '@dicebear/adventurer'

// One guide character, Mira, in the DiceBear "Adventurer" style (CC BY 4.0, credit on the end screen, see credits.js).
// Option names and values come from the installed package schema (node_modules/@dicebear/adventurer).
const MIRA = { hair: ['long15'], hairColor: ['ab2a18'], skinColor: ['f2d3b1'], hairProbability: 100, glassesProbability: 0, earringsProbability: 0, featuresProbability: 0, seed: 'mira' }

// The key "oops" is kept for the not-quite-right moment, but the face is a curious, encouraging one.
export const EXPRESSIONS = {
  ask: { eyes: ['variant24'], eyebrows: ['variant09'], mouth: ['variant01'] },
  happy: { eyes: ['variant19'], eyebrows: ['variant10'], mouth: ['variant26'] },
  oops: { eyes: ['variant24'], eyebrows: ['variant08'], mouth: ['variant02'] }
}

let faces
/** @returns {{ask:string,happy:string,oops:string}} one transparent SVG data URI per expression */
export function createFaces() {
  faces ??= Object.fromEntries(Object.entries(EXPRESSIONS).map(([name, face]) => [name, createAvatar(style, { ...MIRA, ...face }).toDataUri()]))
  return faces
}
