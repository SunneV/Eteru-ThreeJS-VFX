// Regenerate the standalone math subset without installing an optional
// renderer peer or changing the Three.js version of the editor.
import path from 'node:path'
import {readFile,copyFile} from 'node:fs/promises'
import {build} from 'esbuild'

const dir=path.resolve(process.argv[2]??'node_modules/nixie-fx')
const {version,name}=JSON.parse(await readFile(path.join(dir,'package.json'),'utf8'))
if(version!=='0.1.25'||name!=='nixie-fx')throw Error('Expected nixie-fx 0.1.25')
await build({stdin:{resolveDir:dir,contents:`
  export {sampleCurlNoise3} from './dist/materials.js'
  export {sampleParticleCurve,seededSigned} from './dist/index.js'
`},bundle:true,format:'esm',target:'es2022',minify:true,treeShaking:true,
  banner:{js:'/*! nixie-fx 0.1.25 | (c) 2026 Avetis Zakharyan | MIT, see nixie-fx.LICENSE.txt */'},
  outfile:'vendor/nixie-fx.js'})
await copyFile(path.join(dir,'LICENSE'),'vendor/nixie-fx.LICENSE.txt')
