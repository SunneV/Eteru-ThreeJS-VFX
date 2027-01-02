import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {effects} from '../../src/catalog/collection.js'
import {defaultState} from '../../src/api/state.js'
import {readCombat,planCombat} from '../../src/api/index.js'
import {diagnostic} from '../../mcp/diagnostics.mjs'

const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const descriptions=read(new URL('descriptions.pl.json',import.meta.url))
const battles=read(new URL('scenes.json',import.meta.url))
// These original presets already moved in the reference capture.
const animated=new Set([335,538,820,822,823,842,844,845,849])
// Compare a reroll of the same seed on both sides. A canonical seed
// deliberately preserves the authored pose in these older collections.
const rerolls=new Set([3836,3986,4270,4403,4406,4412,4422,4423,4429,4439,4448,4451,4460,4471,4481,4485,4489,4493,4641,4642,4645,4653,4662,4761,4762,4763,4764,4765,4766,4857,4859])
const framingAndLoops=new Set([1841,1842,1843,1844,1845,1846,1847,1848,1849,1850,2891,4933])

export const reviewDir=()=>resolve(process.env.VFX_REVIEW||'build/review')
export function publish(dir,name,data){
  const file=join(dir,name)
  const temp=file+'.'+process.pid+'.tmp'
  writeFileSync(temp,JSON.stringify(data,null,2)+'\n')
  renameSync(temp,file)
}
export const readStatus=dir=>read(join(dir,'status.json'))

function preview(effect){
  const {kind,id,short:name,element,shieldMode:defaultMode,wardBreak,wardShape,spread}=effect
  const space=kind==='spacefield'||kind==='spaceweapon'
  const state=defaultState(id)
  const old=space?'space':kind==='bastion'?'powered':animated.has(id)?'animated':'still'
  const modes=['default']
  if(!space)modes.push('before')
  if(defaultMode)modes.push(...['powered','impact','absorb','break','raise'].filter(m=>m!==defaultMode))
  if(wardBreak)modes.push('implode','cleave')
  if(wardShape)modes.push('peony')
  if(space&&spread!==undefined)modes.push('focus','spread')
  return {id,name,kind,old,element,defaultMode,modes,seconds:state.duration/(state.rate*state.energy)}
}
export function catalog(){
  const wards=effects.filter(e=>e.wardBreak||['spacefield','spaceweapon'].includes(e.kind))
  const extra=effects.filter(e=>rerolls.has(e.id)||framingAndLoops.has(e.id)).map(e=>({
    ...preview(e),old:'tuned',seed:rerolls.has(e.id)?e.id+1:e.id
  }))
  const scenes=battles.map(b=>{
    const combat=readCombat(new URLSearchParams(b.query))
    return {...b,old:'combat',modes:['default'],seconds:planCombat(combat).duration}
  })
  return [...wards.map(preview),...scenes,...extra]
}
export function prepare(dir){
  for(const key of ['agents','media'])mkdirSync(join(dir,key),{recursive:true})
  const list=catalog()
  const status=existsSync(join(dir,'status.json'))?readStatus(dir):{}
  publish(dir,'list.json',list)
  publish(dir,'status.json',{title:'Tarcze i kosmos',detail:'Nagranie w przygotowaniu',revision:1,
    ...status,descriptions:{...descriptions,...status.descriptions}})
  return list
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const dir=reviewDir(),list=prepare(dir)
  diagnostic('Review')('Prepared',list.length,'previews in',dir)
}
