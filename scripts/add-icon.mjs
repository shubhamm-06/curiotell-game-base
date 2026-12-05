import { readFile, writeFile } from 'node:fs/promises'

const requested = process.argv[2]?.trim().toLowerCase()
if (!requested || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requested)) {
  console.error('Usage: npm run icon:add -- <phosphor-icon-name>')
  process.exit(1)
}
const name = requested.endsWith('-bold') ? requested.slice(0, -5) : requested
const packageData = JSON.parse(await readFile('node_modules/@iconify-json/ph/icons.json', 'utf8'))
if (!packageData.icons?.[`${name}-bold`]) {
  console.error(`Phosphor bold icon not found: ${name}`)
  process.exit(1)
}
const component = name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')
const namesPath = 'src/kit/icon-names.js'
const registryPath = 'src/kit/icons.jsx'
const namesSource = await readFile(namesPath, 'utf8')
const registrySource = await readFile(registryPath, 'utf8')
if (namesSource.includes(`'${name}'`) || registrySource.includes(`'${name}':`)) {
  console.error(`Icon already registered: ${name}`)
  process.exit(1)
}
const updatedNames = namesSource.replace(/\](?=(?:\r?\n)?$)/, `,'${name}']`)
const updatedRegistry = registrySource.replace(
  /(const registry = \{[\s\S]*?)(\r?\n)\}/,
  (_, registry, newline) => `import ${component} from '~icons/ph/${name}-bold?raw'${newline}${registry}, '${name}': ${component}${newline}}`
)
if (updatedNames === namesSource || updatedRegistry === registrySource) {
  console.error(`Could not register ${name} in ${updatedNames === namesSource ? namesPath : registryPath}. Neither file was written.`)
  process.exit(1)
}
await Promise.all([writeFile(namesPath, updatedNames), writeFile(registryPath, updatedRegistry)])
console.log(`Registered ${name} in the icon name list and component registry.`)
