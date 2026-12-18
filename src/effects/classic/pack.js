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
import {arrowAnchor,meteorMove} from './camera.js'
import {drawNature} from '../../engine/flat/nature.js'
import {portalFlat} from '../../engine/flat/portal.js'
import {portalRows} from '../../core/controls.js'
import {inferno} from '../cinema/inferno.js'
import {hydro} from '../cinema/hydro.js'
import {storm} from '../cinema/storm.js'
import {combustion} from '../cinema/combustion.js'
import {wetLens} from '../../packs/current/index.js'
import {atmosphere,supportsAtmosphere} from '../cinema/atmosphere.js'
import {transport} from '../cinema/transport.js'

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

// Camera. Stage shots use a named rig profile (engine/lenses.js); falling
// subjects tilt down, rising ones up; calm kinds answer contacts in place.
set('dust',{camera:{rig:'dust'}})
set('splash ripple',{camera:{rig:'surface'}})
set('steps',{camera:{rig:'trail'}})
set('shards crystals',{camera:{rig:'crystal'}})
set('leaves wind flag',{camera:{rig:'wind'}})
set('sparks motes stars fireflies',{camera:{rig:'particles'}})
set('quake crack',{camera:{rig:'ground'}})
set('trail slash',{camera:{rig:'edge'}})
set('wave',{camera:{rig:'sea'}})
set('waterfall',{camera:{rig:'cascade'}})
set('mist rain snow',{camera:{rig:'weather'}})
set('burst nova',{camera:{rig:'blast'}})
set('smoke',{camera:{rig:'smoke'}})
set('vortex',{camera:{rig:'vortex'}})
set('bolt beam laser',{camera:{rig:'beam'}})
set('rainbow aurora eclipse',{camera:{rig:'sky'}})
set('meteor',{camera:{rig:'meteor'}})
set('projectile',{camera:{rig:'flight'}})
set('web shield wall',{camera:{rig:'field'}})
set('fountain',{camera:{rig:'jet'}})
set('flame',{camera:{rig:'flame'}})
set('aura heal',{camera:{rig:'aura'}})
set('runes',{camera:{rig:'sigil'}})
set('orb implosion',{camera:{rig:'orbit'}})
set('vines',{camera:{rig:'growth'}})
set('portal',{camera:{rig:'portal'}})
set('waterfall meteor',{camera:{slope:-1}})
set('fountain smoke',{camera:{slope:1}})
set('trail',{camera:{centre:-.79}})
set('meteor',{camera:{move:meteorMove}})
set('projectile',{camera:{follow:arrowAnchor,anchor:'Flight anchor'}})
set('shield rain snow motes smoke mist wave',{camera:{calm:true}})

// 2D fallback. Nature kinds share one painter, the rest draw spell strokes;
// the portal plate already contains the ground sigil.
set('smoke vortex flame burst mist dust rain snow wind leaves steps fountain waterfall splash ripple wave',{flat:drawNature})
set('portal',{flat:portalFlat,covers:['runes']})
set('portal',{controls:{title:'Portal',fields:portalRows}})

// Look. Key light strength of the cinematic looks, hot (flickering, fiery)
// kinds and the close camera of ground prints.
set('flame meteor',{look:{hot:true,fiery:true}})
set('burst',{look:{fiery:true,light:19}})
set('bolt',{look:{light:16}})
set('portal orb',{look:{light:12}})
set('smoke dust leaves rain snow splash mist wind motes ripple shards waterfall steps wave vortex',{look:{light:1.8}})
set('vortex',{look:{glow:8.1}})
set('steps',{look:{close:true}})

// Library: browsing families and search words of classic kinds.
set('portal',{search:{families:['gates']}})
set('shield',{search:{families:['bastion']}})
set('bolt',{search:{families:['electric']}})
set('flame',{search:{families:['fire']}})

// Phase score: marks of one-shots, closing lines, trimmed rows around the
// first contact.
set('meteor',{score:{marks:s=>s.loop?null:[[0],[.17],[.37],[.83]]}})
set('nova',{score:{marks:()=>[[0],[.24],[.58],[.87]]}})
set('quake',{score:{marks:()=>[[0],[.3],[.58],[.89]]}})
set('steps',{score:{ending:'The remaining prints fade from the surface.'}})
set('projectile',{score:{ending:'The last trail thins and disappears.'}})
set('meteor burst slash nova quake',{score:{trim:true}})
set('burst',{score:{debris:true}})

// Timeline marks of one-shots.
set('burst',{phases:[[0,'Ignition'],[.09,'Explosion'],[.31,'Shards'],[.65,'Smoke']]})
set('projectile',{phases:[[0,'Start'],[.18,'Flight'],[.66,'Impact'],[.83,'Trail']]})
set('meteor',{phases:[[0,'Ignition'],[.17,'Descent'],[.61,'Impact'],[.86,'Echo']]})

// Editor controls: measurement labels, no width/stretch for rigid shapes,
// no density/turbulence for steady fields.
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
// Debris transport on every layer and the volumetric atmosphere on the main
// layer are shared by all kinds; each keeps its own per-kind profile table.
const layers=[{key:'transport',build:transport},
  {key:'volume',build:atmosphere,main:true,supports:supportsAtmosphere}]
export default definePack({key:'classic',label:'Classic',kinds:classicKinds,layers,fallback:defineKind({kind:'*',basic:magic})})
