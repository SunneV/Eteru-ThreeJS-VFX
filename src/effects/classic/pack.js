// Classic kinds (IDs 1-1000): light descriptors (no renderers).
import {defineKind,definePack} from '../../core/registry.js'
import {period} from './period.js'
import {classicContacts} from './contacts.js'
import {portalRows} from '../../core/controls.js'

const names=`dust splash ripple steps shards leaves sparks motes quake trail wind wave waterfall mist burst rain snow
  smoke vortex bolt beam rainbow aurora meteor projectile eclipse stars crack fireflies web fountain flame flag
  crystals slash aura runes orb vines implosion nova shield laser wall heal portal`
const rows=[[names,{period}]]
const set=(kinds,fields)=>rows.push([kinds,fields])

for(const [kind,contacts] of Object.entries(classicContacts))set(kind,{contacts})
set('portal',{controls:{title:'Portal',fields:portalRows}})
set('portal',{search:{families:['gates']}})
set('shield',{search:{families:['bastion']}})
set('bolt',{search:{families:['electric']}})
set('flame',{search:{families:['fire']}})
set('meteor',{score:{marks:s=>s.loop?null:[[0],[.17],[.37],[.83]]}})
set('nova',{score:{marks:()=>[[0],[.24],[.58],[.87]]}})
set('quake',{score:{marks:()=>[[0],[.3],[.58],[.89]]}})
set('steps',{score:{ending:'The remaining prints fade from the surface.'}})
set('projectile',{score:{ending:'The last trail thins and disappears.'}})
set('meteor burst slash nova quake',{score:{trim:true}})
set('burst',{score:{debris:true}})
set('burst',{phases:[[0,'Ignition'],[.09,'Explosion'],[.31,'Shards'],[.65,'Smoke']]})
set('projectile',{phases:[[0,'Start'],[.18,'Flight'],[.66,'Impact'],[.83,'Trail']]})
set('meteor',{phases:[[0,'Ignition'],[.17,'Descent'],[.61,'Impact'],[.86,'Echo']]})
set('dust smoke',{controls:{measure:'plume'}})
set('splash ripple wave waterfall fountain',{controls:{measure:'water'}})
set('steps meteor projectile portal',{controls:{rigid:true}})
set('leaves motes wind mist rain snow stars fireflies orb',{controls:{measure:'field'}})
set('sparks burst flame',{controls:{measure:'fire'}})
set('trail slash',{controls:{measure:'sweep'}})
set('vortex',{controls:{measure:'vortex'}})
set('bolt beam laser wall',{controls:{measure:'discharge'}})
set('crystals aura runes vines heal',{controls:{measure:'aura'}})
set('shield',{controls:{rigid:true,steady:true}})
set('steps',{normalize:e=>{e.mods=[]}})
set('flame',{normalize:e=>{if(![405,420].includes(e.id))e.mods=e.mods.filter(k=>k!=='smoke'&&k!=='sparks')}})
set('shield',{normalize:e=>{if(e.loop)e.shieldMode='still'}})
set('portal',{defaults:{realm:2,depth:1,aperture:1}})

const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
function merge(a,b){
  const out={...a}
  for(const [k,v] of Object.entries(b))out[k]=plain(v)&&plain(a[k])?{...a[k],...v}:v
  return out
}
const table=new Map()
for(const [kinds,fields] of rows)for(const kind of kinds.trim().split(/\s+/))table.set(kind,merge(table.get(kind)??{kind},fields))

export const classicKinds=[...table.values()].map(defineKind)
export default definePack({key:'classic',label:'Classic',kinds:classicKinds})
