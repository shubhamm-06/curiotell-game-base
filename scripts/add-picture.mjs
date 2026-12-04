// Adds one picture from 3dicons.co (CC0). Run at build time, never at runtime.
//   npm run picture -- <3dicons-slug> <output-name>
//   npm run picture -- wallet purse        writes src/pictures/purse.png
// The slug is the icon name on 3dicons.co. If two icons share a name, use the full id from the icon page address (for example 17125d-star).
// Style is "color", angle is "dynamic". The file comes from the same download the website's Download button uses (a 500px PNG).
import { mkdir, writeFile } from 'node:fs/promises'

const SITE = 'https://3dicons.co'
const TYPE = 'dynamic-color'
const SIZE = 500
const [slug, outName] = process.argv.slice(2)
const fail = message => { console.error(message); process.exit(1) }
if (!slug || !outName || process.argv.length > 4) fail('Usage: npm run picture -- <3dicons-slug> <output-name>   (for example: npm run picture -- wallet purse)')
if (!/^[a-z0-9_]+$/.test(outName)) fail(`Output name "${outName}" must use lowercase letters, digits and underscores only.`)

async function get(url, what) {
  const response = await fetch(url, { headers: { 'user-agent': 'curiotell-game-kit picture script' } })
  if (!response.ok) fail(`Could not fetch ${what}: ${response.status} ${response.statusText} (${url.split('?')[0]})`)
  return response
}

async function findId() {
  if (/^[0-9a-f]{6}-[a-z0-9-]+$/.test(slug)) return slug
  const html = await (await get(`${SITE}/explore`, 'the icon list')).text()
  const found = [...new Set([...html.matchAll(/\/icons\/([0-9a-f]{6}-[a-z0-9-]+)/g)].map(match => match[1]))]
  const matches = found.filter(id => id.slice(7) === slug)
  if (matches.length === 1) return matches[0]
  if (matches.length > 1) fail(`More than one icon is called "${slug}": ${matches.join(', ')}. Run again with one of these ids.`)
  fail(`No icon called "${slug}" on ${SITE}/explore.${found.filter(id => id.includes(slug)).length ? ` Similar: ${found.filter(id => id.includes(slug)).join(', ')}` : ''}`)
}

const id = await findId()
const page = await (await get(`${SITE}/icons/${id}`, `the page for ${id}`)).text()
const uuid = page.match(/app\.3dicons\.co\/\?icon=([0-9a-f-]{36})/)?.[1]
if (!uuid) fail(`The page for ${id} no longer shows an icon id. The site may have changed.`)

const info = await (await get(`${SITE}/api/icon/download/${uuid}?copy=false&type=${TYPE}&size=${SIZE}`, 'the download link')).json()
const url = info?.data?.[0]?.src?.url
if (!url) fail(`The site gave no download link for ${id}.`)
const bytes = Buffer.from(await (await get(url, 'the picture file')).arrayBuffer())
if (bytes.length < 24 || bytes.readUInt32BE(0) !== 0x89504e47) fail(`The file for ${id} is not a PNG. Nothing was saved.`)
const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20)
if (width < 480 || width > 560 || height < 480 || height > 560) fail(`The file for ${id} is ${width}x${height}px, not about 512px. Nothing was saved.`)

await mkdir('src/pictures', { recursive: true })
await writeFile(`src/pictures/${outName}.png`, bytes)
console.log(`Saved src/pictures/${outName}.png (${width}x${height}, ${Math.round(bytes.length / 1024)} KB) from ${SITE}/icons/${id}`)
