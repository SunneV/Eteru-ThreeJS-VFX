// Architecture ratchet: each metric may only go down. Ceilings live in
// ratchet.json. `node scripts/ratchet.mjs` checks, `--lower` writes the
// lower current values back (it never raises a ceiling).
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {violations} from './layers.mjs'

export const root=fileURLToPath(new URL('../',import.meta.url))
export const ceilingsFile=path.join(root,'ratchet.json')
const central=['src/engine/','src/ui/','src/catalog/','src/export/','src/shared/']
const kindTest=/\bkind\s*(?:===|==|!==|!=)\s*['"`]|['"`][\w-]*['"`]\s*(?:===|==|!==|!=)\s*[\w.]*\bkind\b/g
const count=(text,re)=>text.match(re)?.length??0

// Each metric names what it counts. Text is read with LF line ends, so the
// numbers do not depend on the checkout's line-ending setting.
export const metrics={
  kindCentral:'`kind === \'name\'` comparisons in src/engine, ui, catalog, export and shared',
  kindOutsidePacks:'`kind === \'name\'` comparisons anywhere in src/ except src/packs/',
  kindLists:'`[...].includes(x.kind)` lists in src/engine, ui, catalog, export and shared',
  idLiterals:'numeric preset-ID conditions in src/ (id === 621, has(410, …), [4,155].includes)',
  glslPresetLiterals:'numeric preset tests on the GLSL code uniform in src/',
  glslHelperCopies:'local polar, hsh and frost helpers outside src/core/glsl/',
  base64Bytes:'bytes of src/ files that embed data:image/…;base64',
  glslHashCopies:'src/ files defining GLSL `float hash(`',
  glslSatCopies:'src/ files defining GLSL `float sat(`',
  lcgCopies:'src/ files with the LCG multiplier 1664525',
  shaderMaterialSites:'`new ShaderMaterial(` sites in src/',
  recordKeys:'record keys outside the declared schema',
  layerViolations:'imports that cross a layer boundary (scripts/layers.mjs --list)'
}

function sources(dir){
  return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const full=path.join(dir,e.name)
    return e.isDirectory()?sources(full):e.name.endsWith('.js')?[full]:[]
  })
}
export async function measure(base=root){
  const files=sources(path.join(base,'src')).map(file=>({
    name:path.relative(base,file).replaceAll('\\','/'),
    text:readFileSync(file,'utf8').replaceAll('\r\n','\n')
  }))
  const value=Object.fromEntries(Object.keys(metrics).map(name=>[name,0]))
  for(const {name,text} of files){
    const kinds=count(text,kindTest)
    if(central.some(dir=>name.startsWith(dir))){
      value.kindCentral+=kinds
      value.kindLists+=count(text,/\]\s*\.includes\(\s*[\w.]*\bkind\s*\)/g)
    }
    if(!name.startsWith('src/packs/'))value.kindOutsidePacks+=kinds
    value.glslPresetLiterals+=count(text,/\bcode\s*(?:[!=]=|[<>]=?)\s*\d+/g)
    if(!name.startsWith('src/core/glsl/')){
      value.glslHelperCopies+=count(text,/\bfloat\s+(?:hsh|frost)\s*\(|\bvec2\s+polar\s*\(float\s+(\w+)\)\s*\{\s*return\s+vec2\(cos\(\1\),sin\(\1\)\)/g)
    }
    value.idLiterals+=count(text,/\bid\s*(===|==|!==|>=|<=|>|<)\s*[0-9]{2,4}|has\([0-9]|\[[0-9]{2,4}(,[0-9]{2,4})+\]\.includes/g)
    if(/data:image\/[\w.+-]+;base64/.test(text))value.base64Bytes+=Buffer.byteLength(text)
    if(text.includes('float hash('))value.glslHashCopies++
    if(text.includes('float sat('))value.glslSatCopies++
    if(text.includes('1664525'))value.lcgCopies++
    value.shaderMaterialSites+=count(text,/\bnew\s+(?:T\.)?ShaderMaterial\s*\(/g)
  }
  const {effects}=await import(pathToFileURL(path.join(base,'src/catalog/collection.js')).href)
  const {undeclaredRecordKeys}=await import(pathToFileURL(path.join(base,'src/core/document/schema.js')).href)
  const undeclared=new Set()
  for(const e of effects)for(const k of undeclaredRecordKeys(e))undeclared.add(e.kind+':'+k)
  value.recordKeys=undeclared.size
  value.layerViolations=violations(base).length
  return value
}
export const readCeilings=()=>JSON.parse(readFileSync(ceilingsFile,'utf8'))
export function judge(value,ceilings){
  return Object.keys(metrics).map(key=>({key,value:value[key],ceiling:ceilings[key],
    over:!(key in ceilings)||value[key]>ceilings[key]}))
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const value=await measure(),ceilings=readCeilings(),rows=judge(value,ceilings)
  const pad=(s,n)=>String(s).padEnd(n)
  for(const r of rows)console.log(pad(r.key,23)+pad(r.value?.toLocaleString('en-US'),12)+pad('≤ '+(r.ceiling?.toLocaleString('en-US')??'—'),14)+
    (r.ceiling===undefined?'missing':r.over?'OVER':r.value<r.ceiling?'lower: --lower':'ok'))
  if(process.argv.includes('--lower')){
    const next={...ceilings}
    for(const r of rows)if(r.ceiling===undefined||r.value<r.ceiling)next[r.key]=r.ceiling===undefined?r.value:Math.min(r.ceiling,r.value)
    writeFileSync(ceilingsFile,JSON.stringify(next,null,2)+'\n')
    console.log('ratchet.json updated')
  }
  const over=rows.filter(r=>r.over&&r.ceiling!==undefined)
  const missing=rows.filter(r=>r.ceiling===undefined)
  if(missing.length&&!process.argv.includes('--lower'))console.error('Missing ceilings: '+missing.map(r=>r.key).join(', ')+' (record with --lower)')
  if(over.length)console.error('Ratchet failed: '+over.map(r=>r.key).join(', ')+' went up. Remove the new cases instead of raising a ceiling.')
  process.exitCode=over.length||missing.length&&!process.argv.includes('--lower')?1:0
}
