import type {CombatInput} from '../options.js'
import {patternOf} from '../../packs/space/timing.js'
import {spaceFields,spaceWeapons} from '../../packs/space/catalog.js'
import {classes,shipClass} from './classes.js'
import {stream} from '../math.js'

export {spaceFields,spaceWeapons}
export const hasSalvo=weapon=>patternOf(weapon.variant)[0]>1
export const spaceResponses=['absorb','impact','break','raise']
export const tactics=['duel','intercept','wing','broadside','line','orbit','evasion','belt','raid','pincer','eclipse','titans','armada','laststand']
export const entries=['warp','rift','pulse','none']
export const spaceRange={min:12,max:100,default:16}
export const limits={attackers:[1,6],defenders:[1,6],salvos:[1,4],tempo:[60,160],screen:[0,16],cameraRange:[65,150],veil:[0,100]} as const
export const fieldOf=id=>spaceFields.find(entry=>entry.id===Number(id))??spaceFields[0]
export const weaponOf=id=>spaceWeapons.find(entry=>entry.id===Number(id))??spaceWeapons[0]

const clamp=(value,min,max,base)=>Number.isFinite(+value)&&value!==''?Math.max(min,Math.min(max,Math.round(+value))):base
const wing=value=>Array.isArray(value)?value:typeof value==='string'&&value?value.split(','):[]
const flag=v=>[true,1,'1','true'].includes(v)
const arsenal={shrike:1,manta:7,caldera:8,arbalest:12,vesper:5,rampart:3,meridian:11,aerie:15,kestrel:2,monolith:4,eclipse:3,
  heron:12,solstice:8,aureole:15,rivet:9,anvil:7,crucible:0,
  lamprey:10,thresher:13,leviathan:11,splinter:0,prisma:12,cathedra:3}
function division(input:CombatInput,left:true):{attacker:string,attackers:number,leftWing:string[],leftArms:number[]}
function division(input:CombatInput,left:false):{defender:string,defenders:number,rightWing:string[],rightArms:number[]}
function division(input:CombatInput,left:boolean):Record<string,string|number|string[]|number[]>{
  const key=left?'attacker':'defender',count=key+'s',ships=left?'leftWing':'rightWing'
  const lead=shipClass(input[key],left?'shrike':'caldera')
  const escorts=wing(input[ships])
  const n=clamp(input[count]??escorts.length+1,...limits[count] as [number,number],1)
  const list=Array.from({length:n-1},(_,i)=>shipClass(escorts[i],lead))
  const batteries=left?'leftArms':'rightArms',selection=wing(input[batteries])
  return {[key]:lead,[count]:n,[ships]:list,
    [batteries]:list.map((ship,i)=>weaponOf(selection[i]??spaceWeapons[arsenal[ship]].id).id)}
}

export function spaceConfig(input:CombatInput={}){
  // A tactic-only link inherits its complete formation. A saved loadout
  // without any fleet controls keeps the original one-on-one layout.
  const roster=['attacker','defender','attackers','defenders','leftWing','rightWing']
  if(!roster.some(key=>input[key]!=null)){
    const requested=Object.values(deployments).find(row=>row.tactic===input.tactic)
    const legacy=['weaponId','fieldId','distance','response'].some(key=>input[key]!=null)
    if(requested||!legacy)input={...(requested??deployments.line),...input}
  }
  const weapon=weaponOf(input.weaponId)
  const response=spaceResponses.includes(input.response)?input.response:'absorb'
  const colors=weapon.colors.slice(0,3).map((hex,i)=>
    typeof input.colors?.[i]==='string'&&/^#[a-f0-9]{6}$/i.test(input.colors[i])?input.colors[i]:hex)
  return {type:'space',weaponId:weapon.id,fieldId:fieldOf(input.fieldId).id,response,
    ...division(input,true),...division(input,false),
    returnFire:flag(input.returnFire),
    counterWeaponId:weaponOf(input.counterWeaponId??spaceWeapons[6].id).id,
    counterFieldId:fieldOf(input.counterFieldId??spaceFields[4].id).id,
    tactic:tactics.includes(input.tactic)?input.tactic:'duel',
    entry:entries.includes(input.entry)?input.entry:'warp',
    salvos:clamp(input.salvos,...limits.salvos,1),tempo:clamp(input.tempo,...limits.tempo,100),
    screen:clamp(input.screen,...limits.screen,0),cameraRange:clamp(input.cameraRange,...limits.cameraRange,100),
    distance:clamp(input.distance,spaceRange.min,spaceRange.max,spaceRange.default),
    camera:input.camera==='side'?'side':'cinema',compact:flag(input.compact??(Number(input.lod)>=2)),
    force:clamp(input.force,30,180,100),seed:clamp(input.seed,0,2147483647,731),
    spread:clamp(input.spread,0,100,82),veil:clamp(input.veil,...limits.veil,100),colors}
}

// Plain command objects feed the catalog, copyable URLs and the MCP schema.
function order(tactic,entry,left,right,weapon,field,response,distance,salvos,counter?){
  const [attacker,...leftWing]=left,[defender,...rightWing]=right
  return {type:'space',tactic,entry,attacker,leftWing,defender,rightWing,response,distance,salvos,
    weaponId:spaceWeapons[weapon].id,fieldId:spaceFields[field].id,
    ...(counter?{returnFire:true,counterWeaponId:spaceWeapons[counter[0]].id,counterFieldId:spaceFields[counter[1]].id}:{})}
}
const escort=['shrike','manta','shrike']
export const deployments={
  duel:order('duel','warp',['shrike'],['caldera'],0,0,'break',16,1),
  intercept:order('intercept','pulse',['shrike','shrike'],['manta','manta'],1,5,'break',17,2,[7,2]),
  wing:order('wing','rift',escort,['caldera'],10,1,'absorb',19,1),
  broadside:order('broadside','warp',['vesper'],['rampart'],15,4,'impact',22,3,[4,7]),
  line:{...order('line','rift',['meridian','vesper','caldera','shrike'],['aerie','rampart','arbalest','kestrel'],11,0,'break',46,2,[7,9]),screen:8},
  siege:order('wing','pulse',['arbalest','caldera','manta','shrike'],['meridian'],13,11,'break',23,2),
  escort:order('line','warp',['vesper','shrike','manta','shrike'],['arbalest','manta','shrike'],8,8,'raise',26,2,[3,10]),
  carrierWing:{...order('orbit','warp',['aerie','kestrel','kestrel','manta'],['meridian','caldera','shrike'],12,4,'impact',39,2,[14,2]),screen:14},
  barrage:{...order('evasion','pulse',['rampart','arbalest','shrike'],['vesper','shrike','kestrel','manta'],4,5,'break',42,3,[13,6]),screen:8},
  relief:order('intercept','rift',['caldera','manta'],['vesper','shrike'],11,6,'absorb',21,2,[14,3]),
  belt:{...order('belt','pulse',['shrike','kestrel'],['caldera','shrike'],6,8,'impact',32,3,[1,7]),
    leftArms:[spaceWeapons[0].id],rightArms:[spaceWeapons[12].id]},
  raid:{...order('raid','warp',['kestrel','shrike','kestrel','shrike'],['monolith'],1,4,'impact',34,3,[3,2]),
    screen:12,leftArms:[spaceWeapons[10].id,spaceWeapons[0].id,spaceWeapons[15].id]},
  pincer:{...order('pincer','rift',['shrike','manta','kestrel','shrike'],['meridian'],13,11,'break',36,2,[4,1]),
    leftArms:[spaceWeapons[7].id,spaceWeapons[1].id,spaceWeapons[5].id]},
  eclipse:{...order('eclipse','rift',['eclipse','arbalest'],['monolith','vesper'],3,2,'impact',43,3,[14,10]),
    screen:6,leftArms:[spaceWeapons[8].id],rightArms:[spaceWeapons[15].id]},
  // Set pieces: two flagships at close range, whole fleets, one against five.
  titans:{...order('titans','warp',['meridian'],['rampart'],15,4,'break',24,3,[4,7]),screen:10},
  armada:{...order('armada','rift',['meridian','rampart','vesper','arbalest','shrike','kestrel'],
    ['aerie','monolith','vesper','caldera','manta','shrike'],11,0,'break',46,3,[7,9]),screen:14},
  laststand:{...order('laststand','pulse',['rampart'],['vesper','arbalest','caldera','manta','shrike'],3,8,'break',38,3,[13,4]),screen:9},
  // Whole yards against each other.
  sunforge:{...order('line','rift',['aureole','solstice','heron','heron'],['crucible','anvil','rivet','rivet'],15,4,'break',44,3,[7,6]),screen:10},
  hive:{...order('orbit','warp',['rampart','vesper','shrike','kestrel'],['leviathan','thresher','lamprey','lamprey'],1,1,'break',40,3,[11,0]),screen:10},
  shatter:{...order('broadside','pulse',['cathedra','prisma','splinter','splinter'],['crucible','anvil','rivet'],3,4,'break',44,3,[9,7]),screen:8},
  yards:{...order('line','warp',['aureole','cathedra','rampart','solstice','heron','splinter'],
    ['leviathan','crucible','thresher','anvil','lamprey','rivet'],14,1,'break',52,2,[11,6]),screen:16}
}

// One independent stream per shuffle. Refreshing a saved take resumes the
// same sequence without consuming another random draw from the renderer.
export function shuffleFleet(current){
  const random=stream(current.seed,876)
  const choose=values=>values[Math.floor(random()*values.length)]
  const preset=choose(Object.values(deployments))
  const candidates=spaceWeapons.filter(w=>w.id!==current.weaponId)
  return spaceConfig({...preset,seed:Math.floor(random()*2147483647),compact:current.compact,
    camera:current.camera,tempo:current.tempo,entry:current.entry==='none'?'none':choose(entries.slice(0,-1)),
    weaponId:choose(candidates).id,fieldId:choose(spaceFields).id,
    counterWeaponId:choose(spaceWeapons).id,counterFieldId:choose(spaceFields).id,
    // A wing is choreographed around the lead hull. Keep its silhouette
    // and launch bays when changing the weapons, entry and defense.
    attacker:preset.leftWing.length?preset.attacker:choose(Object.keys(classes)),response:choose(spaceResponses),
    leftArms:preset.leftWing.map(()=>choose(spaceWeapons).id),
    rightArms:preset.rightWing.map(()=>choose(spaceWeapons).id)})
}
