// Classic kinds (IDs 1-1000): light descriptors (no renderers).
import {defineKind,definePack} from '../../core/registry.js'
import {takeOf} from '../../core/forms.js'
import {period} from './period.js'
import {setupWard} from '../wards/catalog.js'
import {wardModes} from '../../core/wardModes.js'
import {classicContacts} from './contacts.js'
import {portalRows} from '../../core/controls.js'

const names=`dust splash ripple steps shards leaves sparks motes quake trail wind wave waterfall mist burst rain snow
  smoke vortex bolt beam rainbow aurora meteor projectile eclipse stars crack fireflies web fountain flame flag
  crystals slash aura runes orb vines implosion nova shield laser wall heal portal`
const rows:[string,object][]=[[names,{period}]]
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
set('flame',{normalize:e=>{if(!e.keepMods)e.mods=e.mods.filter(k=>k!=='smoke'&&k!=='sparks')}})
set('shield rain aura vortex smoke',{normalize:setupWard,score:{ward:true}})
set('portal',{defaults:{realm:2,depth:1,aperture:1}})

set('dust shards',{search:{taxonomy:{type:'debris',role:'ambient',archetype:'debris-fracture'}}})
set('splash ripple',{search:{taxonomy:{type:'splash',role:'feedback',archetype:'water-fluid'}}})
set('steps',{search:{taxonomy:{type:'footstep',role:'movement',archetype:'aura-trail'}}})
set('leaves rainbow aurora eclipse stars fireflies flag',{search:{taxonomy:{type:'environment',role:'environment',archetype:'weather-sky'}}})
set('sparks flame',{search:{taxonomy:{type:'fire',role:'ambient',archetype:'fire-plume'}}})
set('motes',{search:{taxonomy:{type:'aura',role:'ambient',archetype:'aura-trail'}}})
set('quake',{search:{taxonomy:{type:'shockwave',role:'attack',archetype:'shockwave-ground'}}})
set('trail',{search:{taxonomy:{type:'trail',role:'movement',archetype:'aura-trail'}}})
set('wind',{search:{taxonomy:{type:'wind',role:'environment',archetype:'weather-sky'}}})
set('wave waterfall fountain',{search:{taxonomy:{type:'water-flow',role:'environment',archetype:'water-fluid'}}})
set('mist smoke',{search:{taxonomy:{type:'smoke',role:'ambient',archetype:'fire-plume'}}})
set('burst implosion nova',{search:{taxonomy:{type:'explosion',role:'attack',archetype:'burst-explosion'}}})
set('rain snow',{search:{taxonomy:{type:'weather',role:'environment',archetype:'weather-sky'}}})
set('vortex',{search:{taxonomy:{type:'wind',role:'environment',archetype:'vortex-gravity'}}})
set('bolt',{search:{taxonomy:{type:'lightning',role:'attack',archetype:'lightning-arc'}}})
set('beam laser',{search:{taxonomy:{type:'beam',role:'attack',archetype:'beam-ray'}}})
set('meteor projectile',{search:{taxonomy:{type:'projectile',role:'attack',archetype:'projectile-volley'}}})
set('crack',{search:{taxonomy:{type:'ground-mark',role:'feedback',archetype:'shockwave-ground'}}})
set('web runes',{search:{taxonomy:{type:'seal',role:'support',archetype:'rune-seal'}}})
set('crystals',{search:{taxonomy:{type:'crystal',role:'environment',archetype:'debris-fracture'}}})
set('slash',{search:{taxonomy:{type:'slash',role:'attack',archetype:'slash-blade'}}})
set('aura',{search:{taxonomy:{type:'aura',role:'support',archetype:'aura-trail'}}})
set('orb',{search:{taxonomy:{type:'aura',role:'support',archetype:'vortex-gravity'}}})
set('vines',{search:{taxonomy:{type:'growth',role:'environment',archetype:'aura-trail'}}})
set('shield wall',{search:{taxonomy:{type:'barrier',role:'defense',archetype:'shield-barrier'}}})
set('heal',{search:{taxonomy:{type:'heal',role:'support',archetype:'aura-trail'}}})
set('portal',{search:{taxonomy:{type:'portal',role:'movement',archetype:'vortex-gravity'}}})

const stdIface=(anchors,events=[],actions=['start','stop','fade'])=>({interface:{inputs:{size:{type:'number',min:0.4,max:2.4,default:1,bind:['render.params.size']}},anchors,events,actions}})
set('sparks smoke flame motes aura runes orb vines',stdIface({origin:[0,0,0],ground:[0,0,0]}))
set('burst implosion nova',stdIface({origin:[0,1,0],impact:[0,0.4,0],ground:[0,0,0]},['blast','impact']))
set('projectile',stdIface({origin:[0,0,0],muzzle:[0,1.2,-2],target:[0,1.2,2],impact:[0,1.2,2]},['contact','impact'],['launch','start','stop']))
set('shield',stdIface({origin:[0,0,0],impact:[0,1.5,0]},['contact','impact','break'],Object.keys(wardModes)))
set('slash',stdIface({origin:[0,1.2,0],impact:[0,1.2,1.5]},['cut','impact']))
set('beam bolt crack',stdIface({origin:[0,0,0],muzzle:[0,1.5,0],target:[0,1.5,4],impact:[0,1.5,4]},['contact','impact']))
set('vortex portal',stdIface({origin:[0,1.2,0],ground:[0,0,0]},['blast']))

const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
function merge(a,b){
  const out={...a}
  for(const [k,v] of Object.entries<object>(b))out[k]=plain(v)&&plain(a[k])?{...a[k],...v}:v
  return out
}
const table=new Map()
for(const [kinds,fields] of rows)for(const kind of kinds.trim().split(/\s+/))table.set(kind,merge(table.get(kind)??{kind},fields))

function classifyClassic(e,{categoryKey,base}){
  if(e.lootBeam)return {type:'loot',role:'feedback',archetype:'beam-ray'}
  if(e.blackHoleOrb)return {type:'rift',role:'attack',archetype:'vortex-gravity'}
  if(e.sandstorm)return {type:'weather',role:'environment',archetype:'weather-sky'}
  if(e.shieldMode||e.energyWall||e.aureoleWard||e.hexShield||e.domeShield)return {type:'barrier',role:'defense',archetype:'shield-barrier'}
  if(e.dashTrail)return {type:'trail',role:'movement',archetype:'aura-trail'}
  if(categoryKey==='barriers-shields')return {type:base.type==='aura'?'buff':'barrier',role:'defense',archetype:base.type==='aura'?'aura-trail':'shield-barrier'}
  if(categoryKey==='teleportation')return {type:base.type==='portal'?'portal':'trail',role:'movement',archetype:base.type==='portal'?'vortex-gravity':'aura-trail'}
  if(categoryKey==='status-effects-auras')return {type:base.type==='heal'?'heal':base.type==='barrier'?'barrier':'aura',role:'support',archetype:base.type==='barrier'?'shield-barrier':'aura-trail'}
  if(categoryKey==='footsteps-movement')return {role:'movement'}
  if(categoryKey==='hits-impacts')return {type:base.type==='barrier'?'barrier':'impact',role:base.type==='barrier'?'defense':'attack'}
  if(categoryKey==='melee-combat'||categoryKey==='ranged-weapons')return {role:'attack'}
  if(categoryKey==='wind-pollen'&&base.type==='aura')return {type:'environment',role:'environment',archetype:'weather-sky'}
  if((categoryKey==='wind-pollen'||categoryKey==='environment'||categoryKey==='water-fluids')&&base.type==='seal')return {type:'environment',role:'environment',archetype:'weather-sky'}
  return null
}

const shotPreview=s=>({
  action:s.arrowProjectile?'archery':'cast',delivery:'projectile',
  origin:[-3.46*takeOf(s).reach,s.reboundPath?.41:1.31,0]
})
const preview={
  slash:s=>({
    action:'melee',
    clip:s.jabSlash?'sword_thrust':s.verticalSlash||s.heavySlash?'sword_overhead_cleave':undefined,
    weapon:s.clawSlash?'dagger':s.heavySlash?'greatsword':undefined
  }),
  projectile:shotPreview,
  trail:s=>s.projectileTrail?shotPreview(s):undefined,
  laser:{action:'cast',delivery:'beam',origin:[-2.9,1.7,0]}
}
export const classicKinds=[...table.values()].map(k=>defineKind({...k,preview:preview[k.kind]}))
export default definePack({key:'classic',label:'Classic',search:{classify:classifyClassic},kinds:classicKinds})
