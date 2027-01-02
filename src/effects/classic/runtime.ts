// Classic kinds (IDs 1-1000): runtime descriptors.
import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {particles} from './particles.js'
import {magic} from './magic.js'
import {vortex} from './vortex.js'
import {wardOf} from '../wards/ward.js'
import {eyeCamera} from '../wards/living.js'
import {updatedRecipe} from './restoration.js'
import {arrowAnchor,meteorMove} from './camera.js'
import {drawWard} from '../wards/flat.js'
import {drawSpell} from '../../engine/flat/spell.js'
import {drawNature} from '../../engine/flat/nature.js'
import {portalFlat} from '../../engine/flat/portal.js'
import {inferno} from '../cinema/inferno.js'
import {hydro} from '../cinema/hydro.js'
import {storm} from '../cinema/storm.js'
import {combustion} from '../cinema/combustion.js'
import {wetLens} from '../../shared/current/index.js'
import {atmosphere,supportsAtmosphere} from '../cinema/atmosphere.js'
import {transport} from '../cinema/transport.js'
import {cutsSolo} from '../../reactions/cuts.js'
import {frostSolo} from '../../reactions/frost.js'
import {dissolveSolo} from '../../reactions/dissolve.js'
import {conductionSolo} from '../../reactions/conduction.js'
import {drainSolo} from '../../reactions/drain.js'
import {bloomSolo} from '../../reactions/bloom.js'

const names=`dust splash ripple steps shards leaves sparks motes quake trail wind wave waterfall mist burst rain snow
  smoke vortex bolt beam rainbow aurora meteor projectile eclipse stars crack fireflies web fountain flame flag
  crystals slash aura runes orb vines implosion nova shield laser wall heal portal`
const rows:[string,Record<string,unknown>][]=[[names,{}]]
const set=(kinds,fields)=>rows.push([kinds,fields])

set('dust steps splash ripple smoke rain snow mist wind leaves motes fireflies waterfall fountain wave flame sparks burst shards stars',{basic:particles})
set('vortex',{basic:vortex,detailed:inferno})
set('flame smoke burst dust sparks mist',{detailed:combustion})
set('splash ripple rain snow waterfall fountain wave',{detailed:hydro})
set('bolt portal laser beam orb',{detailed:storm})
// Realm zero is the void. It needs the same viewing ray as the other worlds.
set('portal',{detailedWhen:config=>config.realm!=null})
set('splash ripple fountain wave waterfall',{wetLens})
set('meteor wind steps flame heal',{upgrade:updatedRecipe})
set('rain aura vortex shield smoke',{upgrade:r=>wardOf(r)??updatedRecipe(r)})
const reactions=new Map([['cuts',cutsSolo],['freeze',frostSolo],['conduct',conductionSolo],
  ['dissolve',dissolveSolo],['drain',drainSolo],['bloom',bloomSolo]])
set('nova wave ripple motes trail vines',{upgrade:r=>r.mod||r.subject==='cloud'?null:reactions.get(r.surfaceResponse)})
set('steps',{loopRestart:true})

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
set('vortex',{camera:{rig:'vortex',move:eyeCamera}})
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

set('smoke vortex flame burst mist dust rain snow wind leaves steps fountain waterfall splash ripple wave',{flat:drawNature})
set('portal',{flat:portalFlat,covers:['runes']})
function withWard(draw){
  return (ctx,r,t,wx,wz,kit)=>{
    const render=!kit?.mod&&wardOf(r)?drawWard:draw
    render(ctx,r,t,wx,wz,kit)
  }
}
set('rain vortex smoke',{flat:withWard(drawNature)})
set('shield aura',{flat:withWard(drawSpell)})

set('flame meteor',{look:{hot:true,fiery:true}})
set('burst',{look:{fiery:true,light:19}})
set('bolt',{look:{light:16}})
set('portal orb',{look:{light:12}})
set('smoke dust leaves rain snow splash mist wind motes ripple shards waterfall steps wave vortex',{look:{light:1.8}})
set('vortex',{look:{glow:8.1}})
set('steps',{look:{close:true}})

const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
function merge(a,b){
  const out={...a}
  for(const [k,v] of Object.entries<object>(b))out[k]=plain(v)&&plain(a[k])?{...a[k],...v}:v
  return out
}
const table=new Map()
for(const [kinds,fields] of rows)for(const kind of kinds.trim().split(/\s+/))table.set(kind,merge(table.get(kind)??{kind},fields))

const layers=[{key:'transport',build:transport},{key:'volume',build:atmosphere,main:true,supports:supportsAtmosphere}]
export default definePackRuntime({key:'classic',kinds:[...table.values()].map(defineRuntime),layers,fallback:defineRuntime({kind:'*',basic:magic})})
