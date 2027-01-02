// Module boundaries (spec §8) mapped onto today's folders. Every static
// import in src/ is checked against the rule of the importing layer.
// `node scripts/layers.mjs` lists the violations; ratchet.mjs counts them.
import {readFileSync,readdirSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
// Layer of a file below src/. `root` is the composition: src/kinds.js
// registers the plain lists src/packs/index.js and src/effects/index.js and
// may be imported by anyone who needs the registry. Today's src/effects
// (classic, collections, ballistics, shared cinema renderers) is one legacy
// pack; every src/packs/<p> is a pack of its own.
const roots=new Set(['kinds.js','loaders.js','runtime.js','packs/index.js','packs/runtime.js','effects/index.js','effects/runtime.js','blocks/index.js','blocks/runtime.js'])
export function layerOf(name){
  const [top,sub]=name.split('/')
  if(roots.has(name))return {layer:'root'}
  if(top==='core'||top==='engine'||top==='shared'||top==='i18n')return {layer:'core'}
  if(top==='effects')return {layer:'packs',unit:top}
  if(top==='packs')return {layer:'packs',unit:top+'/'+sub}
  if(top==='blocks'||top==='actors'||top==='stage')return {layer:top}
  if(top==='catalog'||top==='export'||top==='ui'||top==='api'||top==='mcp')return {layer:top}
  return {layer:'other'}
}
// What each layer must not import. Packs may import core and their own folder.
const banned={
  core:['ui','export','api','packs','mcp','blocks','actors','stage'],
  blocks:['ui','export','api','packs','catalog','mcp'],
  actors:['ui','export','api','packs','catalog','mcp'],
  stage:['ui','export','api','packs','catalog','mcp'],
  packs:['ui','export','api','catalog','mcp'],
  catalog:['ui','export','api','packs','mcp','three'],
  export:['ui','api','packs','mcp'],
  ui:['packs','mcp'],
  api:['ui','mcp']
}
function sources(dir){
  return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const full=path.join(dir,e.name)
    return e.isDirectory()?sources(full):e.name.endsWith('.js')?[full]:[]
  })
}
const imports=text=>[...text.matchAll(/^\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)].map(m=>m[1]||m[2])
export function violations(base=root){
  const src=path.join(base,'src'),out=[]
  for(const file of sources(src)){
    const name=path.relative(src,file).replaceAll('\\','/')
    const from=layerOf(name),rule=banned[from.layer]
    if(!rule)continue
    for(const spec of imports(readFileSync(file,'utf8'))){
      let to
      if(spec==='three'||spec.startsWith('three/'))to={layer:'three'}
      else if(spec.startsWith('.')){
        const target=path.relative(src,path.resolve(path.dirname(file),spec)).replaceAll('\\','/')
        if(target.startsWith('..'))continue
        to=layerOf(target)
      }else continue
      const crossPack=from.layer==='packs'&&to.layer==='packs'&&to.unit!==from.unit
      if(rule.includes(to.layer)&&!(from.layer==='packs'&&to.layer==='packs'&&!crossPack)||crossPack)
        out.push({file:'src/'+name,spec,from:from.layer,to:to.layer})
    }
  }
  return out
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
  const list=violations()
  const pairs={}
  for(const v of list)pairs[v.from+' → '+v.to]=(pairs[v.from+' → '+v.to]||0)+1
  if(process.argv.includes('--list'))for(const v of list)console.log(v.file+'  '+v.spec)
  for(const [k,n] of Object.entries<number>(pairs).sort((a,b)=>b[1]-a[1]))console.log(String(n).padStart(5)+'  '+k)
  console.log(list.length+' layer violations')
}
