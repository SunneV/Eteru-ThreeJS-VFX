// Classic kinds (IDs 1-1000). Each row lists the kinds a trait applies to;
// the rows merge into one descriptor per kind. The records themselves are
// the legacy catalog (catalog/legacy.js).
import {defineKind,definePack} from '../../core/registry.js'
import {particles} from './particles.js'
import {magic} from './magic.js'
import {vortex} from './vortex.js'
import {updatedRecipe} from './restoration.js'
import {period} from './period.js'
import {classicContacts} from './contacts.js'
import {inferno} from '../cinema/inferno.js'
import {hydro} from '../cinema/hydro.js'
import {storm} from '../cinema/storm.js'
import {combustion} from '../cinema/combustion.js'
import {wetLens} from '../../packs/current/index.js'

const names=`dust splash ripple steps shards leaves sparks motes quake trail wind wave waterfall mist burst rain snow
  smoke vortex bolt beam rainbow aurora meteor projectile eclipse stars crack fireflies web fountain flame flag
  crystals slash aura runes orb vines implosion nova shield laser wall heal portal`
// Every classic kind derives its take from the emitter period.
const rows=[[names,{period}]]
const set=(kinds,fields)=>rows.push([kinds,fields])

// Rendering. Classic kinds have a stylized renderer (`basic`, default magic)
// and, for the cinematic and natural looks, a detailed one.
set('dust steps splash ripple smoke rain snow mist wind leaves motes fireflies waterfall fountain wave flame sparks burst shards stars',{basic:particles})
set('vortex',{basic:vortex,detailed:inferno})
set('flame smoke burst dust sparks mist',{detailed:combustion})
set('splash ripple rain snow waterfall fountain wave',{detailed:hydro})
set('bolt portal laser beam orb',{detailed:storm})
set('portal',{detailedWhen:config=>config.realm})
set('splash ripple fountain wave waterfall',{wetLens})
// Reviewed recipes swap in a newer renderer for their main layer.
set('meteor wind steps vortex flame shield',{upgrade:updatedRecipe})
set('steps',{loopRestart:true})
for(const [kind,contacts] of Object.entries(classicContacts))set(kind,{contacts})

// Catalog clean-up. Track residues already include their detail; hearths
// drop smoke and sparks; looping shields hold a static field.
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
export default definePack({key:'classic',label:'Classic',kinds:classicKinds,fallback:defineKind({kind:'*',basic:magic})})
