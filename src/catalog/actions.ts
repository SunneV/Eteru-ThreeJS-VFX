import {kindOf} from '../core/registry.js'
import {byId,idOfKey,keyOfId as keyOf,categoryKeyOf} from './collection.js'
import {DEFAULT_ROLE_BY_TYPE,facetsOf} from './taxonomy.js'

// What the actor does is independent of the element and renderer family.
export const ACTION_LABELS=Object.freeze({
  melee:'Melee attack',archery:'Archery',throw:'Throw',cast:'Cast spell',
  guard:'Physical block',ward:'Magic shield',self:'On character',
  ground:'Ground strike',impact:'Hit reaction',movement:'Movement',
  summon:'Summon',world:'Environment',duel:'Duel choreography'
})
const defaultActions={
  slash:'melee',projectile:'cast',volley:'cast',beam:'cast',lightning:'cast',
  barrier:'ward',aura:'self',buff:'self',heal:'self',feedback:'self',
  impact:'impact',debris:'impact',splash:'impact',explosion:'ground',
  'ground-mark':'ground',shockwave:'ground',trail:'movement',footstep:'movement',
  portal:'summon',summon:'summon',seal:'summon',rift:'summon',growth:'summon',
  fire:'cast',ice:'cast',crystal:'cast',smoke:'world','water-flow':'world',
  environment:'world',wind:'world',weather:'world',loot:'world'
}

// Publication keys describe editorial exceptions. In particular arrowProjectile
// controls the shape of the projectile mesh, not what launched it.
const exceptions=new Map()
function assign(action,keys,details={}){
  for(const key of keys.split(/\s+/))exceptions.set(key.includes(':')?key:'classic:'+key,{action,...details})
}
assign('guard','perfect-parry parry-window guard-break projectile-deflection shield-charge shield-splinters shattered-shield weapon-block acid-on-shield frontier:switch-guard frontier:bolt-deflection')
assign('ward','spirit:lightning-parry vault:eclipse-buckler')
assign('self','stone-armor smoke-cloak forest-camouflage shared-damage water-on-armor stone-skin ice-armor bone-armor bark-armor invulnerability')
assign('self','flame-gauntlets inner-ice-glow fingertip-sparks immunity')
assign('self','envenomed-blade ignited-sword weapon-frost weapon-blessing cursed-weapon attack-charge fully-charged dissolving-weapon frozen-weapon',{weapon:'sword'})
assign('self','polymorph undo-polymorph werewolf-shift druid-shift vampire-shift dragon-shift demon-shift astral-shift')
assign('summon','summoning-circle summon-demon summon-angel call-fire-elemental call-water-elemental call-earth-elemental call-air-elemental call-familiar call-mount dismiss-summon materialize-item summoned-weapon')
assign('throw','thrown-dagger thrown-blade',{weapon:'dagger'})
assign('throw','bone-spear javelin-throw harpoon-shot',{weapon:'spear'})
assign('throw','sling-stone powder-bomb-throw boulder-throw mud-ball blowgun-dart',{weapon:'none'})
assign('world','ballista-bolt bouncing-cannonball cannon-fire flintlock-shot blunderbuss-blast spike-trap-volley siege-boulder flaming-siege-shot')
assign('archery','crossbow-reload enchanted-bow-draw snapped-bowstring arrow-rain arrow-wake')
assign('impact','arrow-in-timber midair-arrow-clash acid-flask sleep-gas-flask')
assign('movement','phase-walk')
assign('cast','flame-jet dragon-fire hellfire solar-fire black-fire ice-spike-chain ice-summoning rock-spikes obsidian-blades blood-blades blood-spikes shadow-spikes abyssal-flames')
assign('ground','hammer-slam vault:eternal-crucible ritual:lightforged-hammer',{weapon:'hammer'})
assign('ground','planted-sword',{weapon:'greatsword'})
assign('cast','firebolt water-bolt blood-bolt arcane-missile arcane-ricochet shadow-bolt golden-light-bolt',{weapon:'wand'})
assign('melee','rapier-thrust flurry-of-thrusts piercing-thrust',{weapon:'sword',clip:'sword_thrust'})
assign('melee','spear-thrust',{weapon:'spear',clip:'sword_thrust'})
assign('melee','monks-fist',{weapon:'none',clip:'unarmed_punch',unarmed:'punch'})
assign('melee','spinning-kick',{weapon:'none',clip:'spinning_kick',unarmed:'kick'})
assign('melee','weapon-draw katana-draw finishing-cut',{weapon:'katana'})
assign('movement','spirit:dawn-step spirit:surface-sprint spirit:last-breath-dash spirit:serpent-trail spirit:reverse-wake gesture:shadow-hop')
assign('summon','spirit:blooming-blades spirit:hollow-masks gesture:lotus-prison')
assign('ward','spirit:feather-sanctuary spirit:palm-intercept vault:law-of-weight vault:northern-rampart breath:dune-wall')
assign('cast','gesture:evernight-bow babylon:nightbite babylon:crimson-snare')
assign('ground','spirit:weight-of-silence breath:first-fault vault:ember-fault vault:earthen-fangs vault:meteor-heart babylon:colossus-furrow babylon:fire-funnel')

const categoryActions={
  'footsteps-movement':'movement','hits-impacts':'impact',
  weather:'world','wind-pollen':'world',environment:'world'
}

// Some collections share a broad "slash" taxonomy for an entire set of scores.
// Prefer explicit action cues over assigning a physical sword to every sequence.
function scoreAction(record,key){
  if(key?.startsWith('vault:')){
    if(/echo-of-a-cut|scythe-of-oblivion|parting-daggers|nebular-edge/.test(key))return 'melee'
    return 'summon'
  }
  const score=record?.sequence?.join(' ')??record?.spiritScore?.replace(/\d+/g,'')
  if(!score)return 'melee'
  if(/\b(slash|slice|sword|claws|talon|hook|arc|scoop|twin|crossing|cross)\b/.test(score))return 'melee'
  if(/\b(dash|rush|zig)\b/.test(score))return 'movement'
  if(/\b(press|quake|furrow|cliff|floor|stalagmites)\b/.test(score))return 'ground'
  if(/\b(dome|wall|veil)\b/.test(score))return 'ward'
  if(/\b(lotus|bloom|cage|glyphs|seal|gate|script|pages|wings|stalk|fish|clock|lasso)\b/.test(score))return 'summon'
  return 'cast'
}

function classify(tax,record,key){
  if(key?.startsWith('duel:'))return 'duel'
  if(key?.startsWith('empower:enchanted-armor-'))return 'self'
  if(tax.type==='slash')return scoreAction(record,key)
  const category=record&&categoryKeyOf(record)
  if(category==='status-effects-auras')return 'self'
  if(tax.role==='defense')return ['aura','buff','heal'].includes(tax.type)?'self':'ward'
  if(Object.hasOwn(categoryActions,category))return categoryActions[category]
  if(tax.role==='environment'||tax.role==='ambient')return 'world'
  if(tax.role==='movement'&&!['portal','rift','buff'].includes(tax.type))return 'movement'
  if(tax.role==='attack'&&['wind','water-flow','smoke','weather'].includes(tax.type))return 'cast'
  return defaultActions[tax.type]
}

function meleeTool(key,preset){
  const weapon=/scythe|sickle|reaper/.test(key)?'scythe':/dagger|knife|claws/.test(key)?'dagger':
    /axe/.test(key)?'axe':/spear|glaive/.test(key)?'spear':/katana|draw/.test(key)?'katana':
    preset?.weapon??'sword'
  const clip=preset?.clip??(/cleave|overhead|dive|splitter|smash|guillotine|hammer/.test(key)?'sword_overhead_cleave':
    /rising|uppercut|lift|ascend/.test(key)?'sword_rising_cut':
    /thrust|pierc|spear|stab/.test(key)?'sword_thrust':'sword_horizontal_slash')
  return preset?.unarmed?{weapon,clip,unarmed:preset.unarmed}:{weapon,clip}
}

// Drafts use id=0 and may have no publication key. A stale numeric ID on an
// edited document must never import another renderer's timing or exceptions.
function publication(s){
  const ref=byId.get(Number(s.id))??(s.key?byId.get(idOfKey(String(s.key).replace(/^key:/,''))):null)
  return ref&&(!s.kind||s.kind===ref.kind)?ref:null
}

const meteorKinds=new Set(['meteor','bolide'])
export const isBlast=s=>meteorKinds.has(s.kind)||s.id===idOfKey('vault:meteor-heart')
export function actionProfile(s){
  const record=publication(s),key=record?keyOf(record.id):undefined
  const draft=record??(s.id?{...s,id:0}:s)
  const tax=!record&&Object.hasOwn(defaultActions,s.type)
    ?{type:s.type,role:s.role??DEFAULT_ROLE_BY_TYPE[s.type]}:facetsOf(draft)
  const descriptor=kindOf(draft.kind)
  const preset=typeof descriptor.preview==='function'
    ?descriptor.preview(record&&s!==record?{...record,...s}:s)
    :descriptor.preview
  const override=exceptions.get(key)
  const action=isBlast(s)?'summon':override?.action??preset?.action??classify(tax,record,key)
  if(!Object.hasOwn(ACTION_LABELS,action))throw new Error('Unmapped action for '+(key||s.kind))
  const emitted=['archery','cast','throw'].includes(action)
  const origin=emitted?(preset?.origin??descriptor.interface?.anchors?.muzzle):undefined
  const followsMuzzle=action==='cast'&&['beam','lightning'].includes(tax.type)&&origin&&origin[1]<3
  const delivery=emitted?(preset?.delivery??(followsMuzzle?'beam':'world')):'world'
  const weapon=isBlast(s)?undefined:override?.weapon??preset?.weapon
  const tool:{weapon?:string,clip?:string,unarmed?:boolean}=action==='melee'?meleeTool(key??'',override??preset):weapon?{weapon}:{}
  return {action,label:ACTION_LABELS[action],type:tax.type,delivery,origin,...tool}
}
