import {defineKind,definePack} from '../../core/registry.js'
import {gateContacts} from './contacts.js'
import {babylonCatalog} from './catalog.js'

const babylonFlight={
  lance:{type:'beam',role:'attack',archetype:'beam-ray'},
  spear:{type:'beam',role:'attack',archetype:'beam-ray'},
  drill:{type:'beam',role:'attack',archetype:'beam-ray'},
  refract:{type:'beam',role:'attack',archetype:'beam-ray'},
  flute:{type:'beam',role:'attack',archetype:'beam-ray'},
  cut:{type:'slash',role:'attack',archetype:'slash-blade'},
  rake:{type:'slash',role:'attack',archetype:'slash-blade'},
  bite:{type:'slash',role:'attack',archetype:'slash-blade'},
  arc:{type:'slash',role:'attack',archetype:'slash-blade'},
  rain:{type:'volley',role:'attack',archetype:'projectile-volley'},
  zig:{type:'lightning',role:'attack',archetype:'lightning-arc'},
  chain:{type:'seal',role:'support',archetype:'rune-seal'},
  pendulum:{type:'seal',role:'support',archetype:'rune-seal'},
  spiral:{type:'aura',role:'support',archetype:'vortex-gravity'},
  orbit:{type:'aura',role:'support',archetype:'vortex-gravity'},
  braid:{type:'trail',role:'attack',archetype:'aura-trail'},
  ribbon:{type:'trail',role:'attack',archetype:'aura-trail'},
  vein:{type:'growth',role:'environment',archetype:'aura-trail'},
  arch:{type:'water-flow',role:'environment',archetype:'water-fluid'}
}
function classifyBabylon(e){
  if(e.impact==='rift')return {type:'rift',role:'attack',archetype:'vortex-gravity'}
  if(e.impact==='fence'||e.impact==='wall'||e.impact==='prison')return {type:'barrier',role:'defense',archetype:'shield-barrier'}
  if(e.impact==='well'&&e.source==='abyss')return {type:'rift',role:'attack',archetype:'vortex-gravity'}
  if(e.impact==='tree')return {type:'growth',role:'environment',archetype:'aura-trail'}
  if(e.impact==='wave'&&e.source==='tidal')return {type:'water-flow',role:'environment',archetype:'water-fluid'}
  return babylonFlight[e.flight]??{type:'beam',role:'attack',archetype:'beam-ray'}
}

export default definePack({key:'babylon',label:'Astral Arsenal',search:{collection:true,reference:['Astral Arsenal','Golden Gates · Blade Rain','golden arsenal portals blades'],theme:['sieges',1]},catalog:babylonCatalog,
  // Gates, towers and tides have different origins. Keep them on the ground
  // while the performer invokes the sequence from their staff.
  kinds:[defineKind({kind:'babylon',preview:{delivery:'world'},cueStarts:()=>[0,.18,.526,.8],search:{taxonomy:{type:'beam',role:'attack',archetype:'beam-ray'},classify:classifyBabylon},contacts:gateContacts,
    interface:{inputs:{size:{type:'number',min:0.4,max:2.4,default:1,bind:['render.params.size']}},
      anchors:{origin:[0,0,0],source:[0,2.5,-2],flight:[0,2,0],impact:[0,0.4,3],muzzle:[0,2.5,-2],target:[0,0.4,3]},
      events:['contact','impact','blast'],actions:['launch','start','stop']}})]})
