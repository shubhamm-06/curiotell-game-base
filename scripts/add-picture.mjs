// Adds one picture from 3dicons.co (CC0). Run at build time, never at runtime.
//   npm run picture -- <3dicons-slug> <output-name>
//   npm run picture -- trophy trophy        writes src/pictures/trophy.png
// The slug is the icon name on 3dicons.co. If two icons share a name, use the full id from the icon page address (for example 17125d-star).
// Style is "color" and the angle is always "front", so every picture faces the child straight on. The type is "front-color".
// There is no fallback to another angle: an icon with no front version fails with a clear message. The file comes from the same download
// the website's Download button uses (a 500px PNG).
import { mkdir, writeFile } from 'node:fs/promises'

const SITE = 'https://3dicons.co'
const TYPE = 'front-color'
const SIZE = 500
const [slug, outName] = process.argv.slice(2)
const fail = message => { console.error(message); process.exit(1) }
if (!slug || !outName || process.argv.length > 4) fail('Usage: npm run picture -- <3dicons-slug> <output-name>   (for example: npm run picture -- trophy trophy)')
if (!/^[a-z0-9_]+$/.test(outName)) fail(`Output name "${outName}" must use lowercase letters, digits and underscores only.`)

async function get(url, what) {
  const response = await fetch(url, { headers: { 'user-agent': 'curiotell-game picture script' } })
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

const response = await fetch(`${SITE}/api/icon/download/${uuid}?copy=false&type=${TYPE}&size=${SIZE}`, { headers: { 'user-agent': 'curiotell-game picture script' } })
if (response.status === 400) fail(`The icon ${id} has no front-color version on ${SITE}. Pick another icon. Do not use another angle: every picture must face front.`)
if (!response.ok) fail(`Could not fetch the download link: ${response.status} ${response.statusText}`)
const source = (await response.json())?.data?.[0]?.src
if (!source?.url) fail(`The site gave no download link for ${id}.`)
if (!/\/front\/size\/\d+\/color\.png$/.test(source.path ?? '')) fail(`The site returned "${source.path}" for ${id}, not a front-color picture. Nothing was saved.`)
const bytes = Buffer.from(await (await get(source.url, 'the picture file')).arrayBuffer())
if (bytes.length < 24 || bytes.readUInt32BE(0) !== 0x89504e47) fail(`The file for ${id} is not a PNG. Nothing was saved.`)
const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20)
if (width < 480 || width > 560 || height < 480 || height > 560) fail(`The file for ${id} is ${width}x${height}px, not about 512px. Nothing was saved.`)

await mkdir('src/pictures', { recursive: true })
await writeFile(`src/pictures/${outName}.png`, bytes)
console.log(`Saved src/pictures/${outName}.png (${width}x${height}, ${Math.round(bytes.length / 1024)} KB, front-color) from ${SITE}/icons/${id}`)
