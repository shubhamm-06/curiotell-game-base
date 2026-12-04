// Raw colour values (hex, rgb, hsl) are allowed only in the two token sources: tokens.css and the palette registry.
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
const root = 'src'
const allowed = ['src/kit/tokens.css', 'src/kit/palettes.js']
const bad = []
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) await walk(p)
    else if (!['.png', '.wav', '.mp3'].includes(path.extname(p)) && !allowed.includes(p.replaceAll('\\', '/'))) {
      const s = await readFile(p, 'utf8')
      if (/#[\da-f]{3,8}\b|\brgb\s*\(|\bhsl\s*\(/i.test(s)) bad.push(p)
    }
  }
}
await walk(root)
if (bad.length) { console.error('Raw color values found:', bad.join(', ')); process.exit(1) }
console.log('Token check passed: no raw colors outside tokens.css and palettes.js.')
