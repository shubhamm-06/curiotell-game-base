import { mkdir,writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
const names=process.argv.slice(2);if(!names.length){console.error('Provide one or more Fluent Emoji asset names.');process.exit(1)}
await mkdir('src/pictures',{recursive:true})
for(const name of names){const file=name.toLowerCase().replaceAll(' ','_'),url=`https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/${encodeURIComponent(name)}/3D/${file}_3d.png`;const response=await fetch(url);if(!response.ok){console.error(`Could not fetch ${name}: ${response.status} ${response.statusText} (${url})`);process.exit(1)}await writeFile(`src/pictures/${basename(file)}.png`,Buffer.from(await response.arrayBuffer()));console.log(`Saved ${name}`)}
