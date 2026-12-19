import {allKinds,controlsOf,kindOf,knownKind} from '../registry.js'
import {rates,shots} from '../../engine/shots.js'
import {looks} from '../../engine/looks.js'
import {FORMAT} from './adapter.js'
import {base,clipLimits,defaults,layerKinds,moods,numberFields,qualities,styles} from './state.js'
import {reactionChoices,reactions} from '../reactionSettings.js'
import {COLOR_ROLES,DIRECTOR_MODES} from '../creativeColor.js'
import {ARRAY_PATTERNS,EASE_NAMES,EDGE_STYLES,ENVELOPE_PRESETS,MOTION_MODES} from '../creativeMotion.js'

// Pure JSON Schemas (draft 2020-12) of the three document levels, the editor
// settings, and the declared parameters of every renderer kind.
// Zero catalog, Three.js, DOM or UI imports.
export const types=['projectile','volley','beam','slash','impact','explosion','shockwave','barrier','aura','buff','heal',
  'summon','portal','rift','seal','trail','footstep','ground-mark','weather','wind','water-flow','splash','fire','smoke',
  'lightning','ice','growth','crystal','debris','feedback','loot','environment']
export const roles=['attack','defense','support','movement','environment','ambient','feedback']
export const modKinds=Object.keys(layerKinds)
export const eventTypes=['contact','impact','cut','quake','splash','blast','wave','break']
export const recordHeaderKeys=new Set(['id','kind','mods','short','name','colors','duration','loop','phases','element','scaleTag','inspiration','keywords','seed'])

const name={type:'string',pattern:'^[a-z][a-z0-9_-]{0,47}$',description:'Local name, unique among siblings, e.g. "core" or "sparks".'}
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$',description:'sRGB colour "#rrggbb".'}
const unit={type:'number',minimum:0,maximum:1}
const vec3={type:'array',items:{type:'number'},minItems:3,maxItems:3,description:'[x, y, z] in metres, y up.'}
const ref={type:'string',pattern:'^(fx:[1-9][0-9]*|key:[a-z0-9-]+:[a-z0-9-]+|(comp|scene|draft):[a-z0-9][a-z0-9-]{0,63})$',
  description:'Component reference: "fx:<id>" published preset, "key:<pack>:<slug>" stable key, "comp:<slug>" / "scene:<slug>" / "draft:<slug>" local library.'}
const window={type:'array',prefixItems:[unit,unit],minItems:2,maxItems:2,
  description:'[a, b] time window as fractions of the parent duration; the child plays its whole timeline inside it. Default [0, 1].'}
const values={type:'object',description:'Input values for the child: {input: value}. "$name" takes the parent input or header field (e.g. "$palette"), "$event.<field>" an event field in scene links.'}

// Declared param metadata and kind parameter table (no catalog scan needed).
const known={
  size:'Overall size of the preset (metres at scale 1). resolve() fills 1 when absent.',
  energy:'Playback rate multiplier; displayed length = duration / energy. resolve() fills 1 when absent.',
  variant:'Variant index inside the renderer family.',
  cat:'Legacy numeric library category, kept for saved projects.',
  paletteName:'Display name of the palette.',
  influence:'Sub-series label.',
  contacts:'Authored contact events [{at, type, power, span, x, y}].',
  cine:'Camera rig cues for the cinematic director.',
  count:'Number of projectiles.',
  payload:'Projectile appearance only. Native keeps the original design, trajectory and timing.',
  interval:'Seconds between shots.',
  pattern:'Volley formation.',
  shieldMode:'Barrier behaviour.',
  source:'Grammar: where the strike comes from.',
  flight:'Grammar: how it travels.',
  impact:'Grammar: how it lands.',
  sequence:'Ordered motifs of the score.',
  score:'Motifs of the score.',
  script:'Timed motif script, e.g. "B3 D13". Copy from a preset of the same kind.',
  spiritScore:'Timed brush script. Copy from a preset of the same kind.',
  cues:'Timed cue script. Copy from a preset of the same kind.'
}
const babylonSources=['abyss','basin','eclipse','fault','furnace','horns','iris','kite','lily','locks','moon','pendulum','pylons','roots','spire','steps','sun','tidal','twins','wheel']
const babylonFlights=['arc','arch','bite','braid','chain','cut','drill','flute','lance','orbit','pendulum','rain','rake','refract','ribbon','spear','spiral','vein','zig']
const babylonImpacts=['crater','cross','crown','cuts','fence','halo','lava','net','petals','prison','rift','shard','tree','veil','wall','wave','well','wings']
const duelArms=['ab','ah','ak','ap','at','ba','bh','bl','bp','br','dd','dk','dl','dr','ds','fa','fk','fl','fp','fr','ft','ha','hb','hf','hh','hl','hp','kd','kf','kk','kl','kp','kr','lb','ld','lf','ll','lp','ls','lt','pa','pb','pk','pl','pp','pr','pt','rf','rh','rl','rp','rr','rs','sd','sf','sk','sl','sp','sr','ss','st','tb','tf','th','ts','tt']
const volleyFallbackOptions={
  arrow:['native','hawk','broadhead','piercer','leaf','bolt','moon','thorn','crystal'],
  payload:['native','arrow','orb','icicle','dagger','star','rock'],
  aim:['formation','focus','cluster','scatter','cross','sweep','whorl'],
  target:['none','honeycomb','glass','sigil','frost','lattice'],
  cadenceMode:['regular','pairs','accelerate','jitter','salvos']
}
const volleyFallbackPatterns=['fan','line','helix','rain','swarm','orbit','barrage','pincer','cascade','serpent','bow','sweep']
const shieldFallbackModes=['powered','still','raise','impact','break']
const integers=new Set(['variant','cat','count','branches','realm','finish'])
const num=(key,int=integers.has(key))=>{
  const range=numberFields[key]
  const spec={description:known[key]??'Renderer parameter.',type:int?'integer':'number'}
  if(range){spec.minimum=range[1];spec.maximum=range[2];spec['x-range']='editor';spec['x-label']=range[0]}
  else spec['x-range']='unknown'
  return spec
}
const str=(key,enumValues,rangeType)=>({
  description:known[key]??'Renderer parameter.',type:'string',
  ...(enumValues?{enum:enumValues,'x-range':rangeType??'editor'}:{})
})
const variant=max=>({description:known.variant,type:'integer',minimum:0,maximum:max,'x-range':'observed'})
const arr=key=>({description:known[key]??'Renderer parameter.',type:'array'})
const obj=key=>({description:known[key]??'Renderer parameter.',type:'object'})

const commonParamSpecs={
  size:num('size'),
  energy:num('energy'),
  cat:{...num('cat',true),minimum:0}
}
const instanceKeys=Object.keys(defaults).filter(k=>k!=='main')

const dynamicEnums=()=>{
  const vc=controlsOf({kind:'volley'}),bc=controlsOf({kind:'bastion'})
  return {
    ...(vc.options??volleyFallbackOptions),
    pattern:vc.patterns?Object.keys(vc.patterns):volleyFallbackPatterns,
    shieldMode:[...(bc.shieldModes??shieldFallbackModes),'active']
  }
}

const classicStrings={
  contactType:['blast','splash'],
  sigilEmblem:['cross','mark','shield','skull'],
  skyfallStyle:['ice','rock','star'],
  strikeType:['blast','cut','impact','splash'],
  wingStyle:['angel','boots','electric','fire','phoenix']
}
const classicNumbers=['beamColumns','boltContacts','boltCycles','cascadeWidth','flameHeight','projectileCount','sealLobes','shieldCopies','streamLanes','strikeAt','sunbeamRays','swirlArms','trackVariant','waveHeight','wavePower']
const classicBooleans=`ambientBeam archedTrail aroundBolt arrowProjectile aureoleWard basinVortex blackHoleOrb blastSplash blizzardMist blossomGrowth bodyBolt bubbleSplash butterflies calmWave candleFlame causticWeb chainBurst chainLinks classicFlame classicMeteor clawSlash claySplash clearWater clockIcon collapsingOrb coronetSigil crescentSlash crossbowBolt crossSlash daggerBlade darkCore darkFlame darkOrb dashTrail descendingSigil discShield dismissShield domeShield doubleRainbow dragonVortex dripFall drizzleRain dustVortex earlyContact eclipseCore elevatedDust elongatedCore energyWall epicPeriod epicWave evenLightningSpread eyeOrb fallingDust fastOrb fireOrb fireVortex flameJet flatProjectile flickerGate flickerOrb fluidOrb flurrySlash forkBolt fountainBlast gardenFountain giantMeteor glacialSpike groundDust groundedTrail groundLightning groundStrike growingOrb gunshotBurst gustSnap hailFall haloCoronet hammerWeapon hardenedGrowth heartOrb heavyBurst heavyContact heavyCrack heavyFountain heavyMeteor heavyNova heavyQuake heavyRipple heavyShaft heavySlash heavySlashSplash heavySplash heavyTripleMeteor hexShield highSmoke highSplash highStrike horizontalArc horizontalBolt horizontalGate horizontalLightning horizontalSmoke hotStone implosionImpact jabSlash keepMods landingDust largeBoulder largeSword lensRain lightSnow lightSplash longNova loopSlash lootBeam lowAirflow lowFountain lowLaserEnd lowSplash magmaRiver megaBurst meteorSpread mirrorGate moltenFluid moltenWall mountainFalls multiBeam narrowSmoke needleRain netTrap noOrbFilaments noRimGate noSlashPressure noSlashTrack orbitMoons orbitStars pelletRain petalVortex physicalBurst plainVortex prismLaser prisonGrowth projectileTrail pulseGate pulsingBeam quadLightning quakeBurst quietBolt quietBurst quietCrack quietNova quietSlash raindropRipples reboundPath reverseGravityFountain reverseRayTilt reverseSlant reverseTrail ringedBolt ringMeteor ringSlash rippleRebound rippleWave risingMist risingSparks riverWave rockyCore rootVines runeGrow sandstorm shardDrift shortCascade showerProjectiles sideDust siegeArc slashSplash slashTrail slenderBeam slenderShaft slimCore slitGate slowSlash smallOrb smoothBolt softSlashPressure sparseLeaves speedLines spireGrowth splashImpact starMapWeb steelSparks steepMeteor stoneOrb stormVortex strikeSparks strongBolt surfaceRipple swordProjectile telegraphTrail tiltedGate torchFlame tornFlag tripleJab tripleMeteor twinBeam twinCrack twinFlame twinOrbBodies uprightSigil verticalCrack verticalSlash viscousSplash voidGate voidLaser waterfallSplash waterVortex wavyFall weaponTrail whipSlash wideFlame wideInnerSeal wideLaser wideOrb wideSlant wideSlash windLeaves`.split(' ')
const classicSharedParams={
  ...Object.fromEntries(Object.entries(classicStrings).map(([k,v])=>[k,{description:'Classic renderer parameter.',type:'string',enum:v}])),
  ...Object.fromEntries(classicNumbers.map(k=>[k,{description:'Classic renderer parameter.',type:['boltContacts','boltCycles','beamColumns','projectileCount','sealLobes','shieldCopies','streamLanes','sunbeamRays','swirlArms','trackVariant'].includes(k)?'integer':'number'}])),
  ...Object.fromEntries(classicBooleans.map(k=>[k,{description:'Classic renderer flag.',type:'boolean'}])),
  fieryFilm:{description:'Classic film flag.',type:'boolean'},
  hearthCandle:{description:'Classic hearth candle flag.',type:'boolean'},
  hearthFuel:{description:'Hearth fuel mode.',type:'string',enum:['bed','wide']},
  hotGlow:{description:'Hot scene glow flag.',type:'boolean'},
  sink:{description:'Whirlpool sink profile.',type:'integer'},
  wardRestore:{description:'Ward restoration flag.',type:'boolean'},
  whirlpoolRig:{description:'Whirlpool camera rig flag.',type:'boolean'}
}
const classicKinds=['aura','aurora','beam','bolt','burst','crack','crystals','dust','eclipse','fireflies','flag','flame',
  'fountain','heal','implosion','laser','leaves','meteor','mist','motes','nova','orb','portal','projectile','quake',
  'rainbow','rain','ripple','runes','shards','shield','slash','smoke','snow','sparks','splash','stars','steps',
  'trail','vines','vortex','wall','waterfall','wave','web','wind']

const kindParamSpecs={
  ...Object.fromEntries(classicKinds.map(k=>[k,{...classicSharedParams}])),
  aura:{...classicSharedParams,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  rain:{...classicSharedParams,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  shield:{...classicSharedParams,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  vortex:{...classicSharedParams,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  portal:{...classicSharedParams,realm:num('realm'),depth:num('depth'),aperture:num('aperture')},

  aureole:{variant:variant(5),contacts:arr('contacts'),cine:obj('cine')},
  babylon:{variant:variant(99),influence:str('influence'),source:str('source',babylonSources,'observed'),flight:str('flight',babylonFlights,'observed'),impact:str('impact',babylonImpacts,'observed')},
  bastion:{variant:variant(39),finish:num('finish'),damage:num('damage'),impactX:num('impactX'),impactY:num('impactY'),force:num('force'),shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode),shockRadius:num('shockRadius'),spall:num('spall'),strength:{type:'number',minimum:0.1,maximum:10,default:1,description:'Barrier integrity strength multiplier for scene combat resolution.'}},
  biome:{variant:variant(99),cues:str('cues')},
  blade:{variant:variant(319),paletteName:str('paletteName')},
  bolide:{variant:variant(39),contacts:arr('contacts'),cine:obj('cine')},
  breaker:{variant:variant(13),contacts:arr('contacts'),cine:obj('cine')},
  breath:{variant:variant(99),spiritScore:str('spiritScore')},
  cataclysm:{variant:variant(239),paletteName:str('paletteName')},
  celestia:{variant:variant(99),score:arr('score')},
  conflux:{variant:variant(39),contacts:arr('contacts'),cine:obj('cine'),sourceMotion:num('sourceMotion'),reaction:num('reaction')},
  current:{variant:variant(5),contacts:arr('contacts'),cine:obj('cine'),shotProfile:obj('shotProfile'),repeatOpacity:{type:'boolean'},previewAt:{type:'number'},whirlpoolRig:{type:'boolean'}},
  curse:{variant:variant(99),spiritScore:str('spiritScore')},
  duel:{variant:variant(99),cues:str('cues'),tilt:num('tilt'),arms:str('arms',duelArms,'observed')},
  electric:{variant:variant(19),branches:num('branches'),voltage:num('voltage'),width:num('width'),contacts:arr('contacts'),note:obj('note')},
  legends:{variant:variant(8),contacts:arr('contacts'),holdMs:{type:'number',minimum:0,maximum:500},impactBlur:unit},
  elemental:{variant:variant(239),paletteName:str('paletteName')},
  empower:{variant:variant(119),paletteName:str('paletteName')},
  fracture:{variant:variant(39),contacts:arr('contacts'),cine:obj('cine')},
  frontier:{variant:variant(99)},
  gesture:{variant:variant(99),sequence:arr('sequence')},
  grimoire:{variant:variant(99),score:arr('score')},
  judgment:{variant:variant(39),contacts:arr('contacts'),cine:obj('cine'),previewAt:{type:'number'}},
  kiln:{variant:variant(11),contacts:arr('contacts'),cine:obj('cine'),shotProfile:obj('shotProfile'),note:obj('note')},
  mythos:{variant:variant(99),score:str('score'),quietContacts:{type:'boolean'}},
  plumes:{variant:variant(199)},
  prism:{variant:variant(99),script:str('script')},
  psyche:{variant:variant(99),script:str('script'),typhoon:{type:'boolean'}},
  pyre:{variant:variant(99),score:str('score'),quietContacts:{type:'boolean'}},
  rift:{variant:variant(79),realm:num('realm'),depth:num('depth'),aperture:num('aperture')},
  ritual:{variant:variant(99),score:str('score'),quietContacts:{type:'boolean'}},
  siege:{variant:variant(39),shockRadius:num('shockRadius'),spall:num('spall'),contacts:arr('contacts'),cine:obj('cine')},
  spirit:{variant:variant(99),spiritScore:str('spiritScore'),glintScale:{type:'number'},motif:{type:'string'}},
  tempest:{variant:variant(99),cues:str('cues'),tilt:num('tilt')},
  tide:{variant:variant(7),whirlpoolRig:{type:'boolean'}},
  tracks:{variant:variant(199)},
  umbra:{variant:variant(99),score:arr('score')},
  vault:{variant:variant(99),influence:str('influence'),markStyle:{type:'string'},note:obj('note'),contacts:arr('contacts'),reliquaryMode:{type:'string'}},
  volley:{
    variant:variant(29),paletteName:str('paletteName'),sourceId:num('sourceId'),
    payload:()=>str('payload',dynamicEnums().payload),
    arrow:()=>str('arrow',dynamicEnums().arrow),aim:()=>str('aim',dynamicEnums().aim),
    target:()=>str('target',dynamicEnums().target),cadenceMode:()=>str('cadenceMode',dynamicEnums().cadenceMode),
    pattern:()=>str('pattern',dynamicEnums().pattern),
    aimX:num('aimX'),aimY:num('aimY'),spread:num('spread'),lob:num('lob'),
    damagePerHit:num('damagePerHit'),healing:num('healing'),woundRadius:num('woundRadius'),
    flightSpeed:num('flightSpeed'),count:num('count'),interval:num('interval')
  }
}

export const kindsList=()=>[...new Set([...Object.keys(kindParamSpecs),...allKinds().map(d=>d.kind)])].sort()
export const kinds=kindsList()
export const hasKind=kind=>Object.hasOwn(kindParamSpecs,kind)||knownKind(kind)

const header={
  format:{const:FORMAT},
  level:{enum:['effect','composition','scene']},
  id:{type:'integer',minimum:1,description:'Public ID of a published item (from ids.lock.json). Drafts have none.'},
  key:{type:'string',pattern:'^[a-z0-9-]+:[a-z0-9-]+$',description:'Stable internal identity <pack>:<slug> of a published item.'},
  origin:{...ref,description:'Draft only: the published item it was derived from. Legacy renderers key some looks by that ID.'},
  name:{type:'string',minLength:1,maxLength:120},
  description:{type:'string',maxLength:2000,description:'One sentence of what happens and when it hits.'},
  taxonomy:{type:'object',additionalProperties:false,properties:{
    type:{enum:types},role:{enum:roles},element:{type:'string'},scale:{enum:['small','medium','epic']},
    playback:{enum:['once','loop','still']},collection:{type:'string',description:'Themed series (shelf), e.g. "Astral Arsenal".'},
    family:{type:'string',description:'Variant group: same component, other inputs.'},tags:{type:'array',items:{type:'string'}}}},
  palette:{type:'array',items:color,minItems:3,maxItems:3,description:'Three colours: shadow, body, highlight.'},
  duration:{type:'number',exclusiveMinimum:0,maximum:600,description:'Seconds of one take at energy 1 (displayed length = duration / energy).'},
  loop:{type:'boolean'},
  seed:{type:'integer',minimum:0,maximum:4294967295,description:'Random seed. Published presets use their ID.'},
  phases:{type:'array',items:{type:'array',prefixItems:[unit,{type:'string'}],minItems:2,maxItems:2},
    description:'[[start 0..1, title], ...] in local normalized time. Derived when absent.'},
  inputs:{type:'object',additionalProperties:{$ref:'#/$defs/input'},description:'Exposed parameters of this component.'},
  anchors:{type:'object',additionalProperties:vec3,description:'Named local points: origin, muzzle, target, impact, ground or custom.'},
  events:{type:'array',items:{$ref:'#/$defs/event'},description:'Out events in local normalized time. Derived when absent.'},
  actions:{type:'array',items:{type:'string'},description:'In actions a scene link may trigger, e.g. impact, break, raise, launch, start, stop, fade.'},
  derived:{type:'array',items:{type:'string'},description:'Header fields filled by resolve(), never authored.'}
}
const effectBody={type:'object',required:['level','render'],additionalProperties:false,properties:{
  ...header,level:{const:'effect'},
  render:{type:'object',required:['kind'],additionalProperties:false,properties:{
    kind:{get enum(){return kindsList()},description:'Renderer. See schema("<kind>") for its params.'},
    params:{type:'object',description:'Renderer parameters, validated per kind.'}}}}}
const layer={type:'object',required:['as'],additionalProperties:false,properties:{
  as:name,use:ref,effect:{$ref:'#/$defs/effect'},composition:{$ref:'#/$defs/composition'},
  group:name,
  part:{type:'object',additionalProperties:false,required:['key','keys','rest'],properties:{
    key:{type:'string',maxLength:48},keys:{type:'array',items:{type:'string',maxLength:48},maxItems:12},rest:{type:'boolean'}}},
  at:window,speed:{type:'number',exclusiveMinimum:0,maximum:16},anchor:{type:'string',description:'Parent or sibling anchor "<layer>.<anchor>" or "<a..b>".'},
  with:values,transform:{$ref:'#/$defs/transform'},
  colorRole:{enum:COLOR_ROLES,description:'Semantic role for Smart Color Director.'},
  beatAnchor:{type:'string',maxLength:48,description:'Optional magnetic beat ID this layer locks onto.'},
  array:{$ref:'#/$defs/arraySpec'},
  motion:{$ref:'#/$defs/motionSpec'},
  envelope:{$ref:'#/$defs/envelopeSpec'},
  mute:{type:'boolean'},solo:{type:'boolean'},
  mod:{type:'boolean',description:'Legacy stacked layer: shares the main layer params, seed + 127·i, density ×0.82. Needs an inline effect of a mod kind with empty params.'},
  override:{type:'object',description:'Escape hatch: deep params of the child. Flagged by lint.'},
  from:{...ref,description:'Set by resolve(): the reference this inline component came from.'}}}
const colorDirectorSpec={type:'object',additionalProperties:false,properties:{
  enabled:{type:'boolean'},
  mode:{enum:DIRECTOR_MODES},
  harmony:{enum:['analog','complement','triad','split','mono']},
  primaryHue:{type:'number',minimum:0,maximum:360},
  accentHue:{type:'number',minimum:0,maximum:360},
  temperature:{type:'number',minimum:-1,maximum:1},
  contrast:{type:'number',minimum:0.4,maximum:2},
  saturation:{type:'number',minimum:0.1,maximum:2},
  theme:{type:'string',maxLength:64}}}
const beatSpec={type:'object',required:['id','at'],additionalProperties:false,properties:{
  id:name,label:{type:'string',maxLength:64},at:unit,color}}
const compositionBody={type:'object',required:['level','layers'],additionalProperties:false,properties:{
  ...header,level:{const:'composition'},
  colorDirector:colorDirectorSpec,
  cameraTrack:{type:'object',additionalProperties:false,properties:{
    roll:{type:'number',minimum:-180,maximum:180},
    keys:{type:'array',maxItems:64,items:{type:'object',additionalProperties:false,required:['eye','aim','at','fov'],properties:{
      at:unit,eye:vec3,aim:vec3,fov:{type:'number',minimum:24,maximum:80},
      roll:{type:'number',minimum:-180,maximum:180},ease:{enum:['smooth','linear','hold']}
    }}},
    at:{type:'number',minimum:.01,maximum:.99},fov:{type:'number',minimum:24,maximum:80},
    travel:{type:'number',minimum:0,maximum:1.5},shake:{type:'number',minimum:0,maximum:1.5},
    impactBlur:unit,holdMs:{type:'number',minimum:0,maximum:500},
    eye:vec3,aim:vec3}},
  beats:{type:'array',items:beatSpec,maxItems:32},
  timeWarp:{type:'array',items:{$ref:'#/$defs/timeWarpSpec'},maxItems:32},
  postFx:{type:'array',items:{$ref:'#/$defs/postFxSpec'},maxItems:32},
  layers:{type:'array',items:{$ref:'#/$defs/layer'},minItems:0,maxItems:64}}}
const motionClip={type:'object',required:['clip','at'],additionalProperties:false,properties:{
  aimAt:{...vec3,description:'World-space staff target during this motion.'},
  clip:{type:'string',minLength:1,maxLength:64},at:window,from:vec3,to:vec3,yaw:{type:'number'},speed:{type:'number',exclusiveMinimum:0},
  path:{type:'array',items:vec3,minItems:2,maxItems:16},ease:{type:'string'}}}
const expressionClip={type:'object',required:['at'],additionalProperties:false,properties:{
  at:window,
  blink:{type:'number',minimum:0,maximum:1.2},
  eyeWide:{type:'number',minimum:0,maximum:1},
  pupil:{type:'number',minimum:0.25,maximum:1.4},
  manaSpark:{type:'number',minimum:0,maximum:1.5},
  gaze:{type:'array',items:{type:'number'},minItems:2,maxItems:2},
  smile:{type:'number',minimum:-1,maximum:1},
  mouth:{type:'number',minimum:0,maximum:1},
  grimace:{type:'number',minimum:0,maximum:1},
  browAngry:{type:'number',minimum:0,maximum:1},
  browSad:{type:'number',minimum:0,maximum:1},
  tears:{type:'number',minimum:0,maximum:1},
  tearPool:{type:'number',minimum:0,maximum:1},
  tearDrop:{type:'number',minimum:0,maximum:1},
  fade:{type:'number',minimum:0,maximum:0.5},
  hold:{type:'boolean'},
  ramp:{type:'boolean'},
  talk:{type:'boolean'}}}
const rigSpec={type:'object',required:['type'],additionalProperties:false,properties:{
  type:{enum:['mannequin','silhouette','knight','mage','archmage_ivory','archmage_witch','archmage_dusk','ghost','hidden']},
  style:{enum:['mannequin','silhouette','knight','mage','archmage_ivory','archmage_witch','archmage_dusk','ghost','hidden']},
  weapon:{type:'string',default:'sword'},
  cloak:{type:'boolean'},colors:{type:'array',items:color,minItems:3,maxItems:3},
  motions:{type:'array',items:motionClip},
  expressions:{type:'array',items:expressionClip}}}
const actor={type:'object',required:['as'],additionalProperties:false,properties:{
  as:name,use:ref,effect:{$ref:'#/$defs/effect'},composition:{$ref:'#/$defs/composition'},rig:rigSpec,
  position:vec3,rotation:vec3,scale:{type:'number',exclusiveMinimum:0},with:values,at:window,speed:{type:'number',exclusiveMinimum:0,maximum:16},
  anchor:{type:'string',description:'Optional live actor/stage socket or range "<actor>.<socket>" or "<actor>.<a>..<actor>.<b>".'},
  mute:{type:'boolean'},solo:{type:'boolean'},
  spawn:{type:'object',additionalProperties:false,properties:{count:{type:'integer',minimum:1,maximum:64},
    pattern:{type:'string'},interval:{type:'number',minimum:0,maximum:10},from:vec3,
    to:{anyOf:[vec3,{type:'string',description:'"<actor>.<anchor>"'}]}}},
  from:{...ref,description:'Set by resolve().'}}}
const link={type:'object',required:['on'],additionalProperties:false,properties:{
  on:{type:'string',pattern:'^[a-z][a-z0-9_-]*\\.[a-zA-Z0-9:_-]+$',description:'"<actor>.<event>", e.g. "volley.contact".'},
  do:{type:'string',pattern:'^[a-z][a-z0-9_-]*\\.[a-zA-Z0-9:_-]+$',description:'"<actor>.<action>", e.g. "barrier.impact".'},
  spawn:{type:'object',properties:{use:ref,effect:{$ref:'#/$defs/effect'},at:{type:'string'}}},with:values}}
const stageSpec={type:'object',required:['preset'],additionalProperties:false,properties:{
  preset:{type:'string',minLength:1,maxLength:64},params:{type:'object'}}}
const fieldSpec={type:'object',required:['as','type'],additionalProperties:false,properties:{
  anchor:{type:'string',pattern:'^[a-z][a-z0-9_-]*\\.[a-zA-Z0-9_-]+$',description:'Rig socket for a moving attractor.'},
  as:name,type:{enum:['wind','gravity','vortex','turbulence','attractor','curl','floorBounce','sphereCollider']},position:vec3,
  radius:{type:'number',exclusiveMinimum:0},strength:{type:'number'},direction:vec3,at:window,
  bounce:{type:'number',minimum:0,maximum:1},friction:{type:'number',minimum:0,maximum:1},floorY:{type:'number'}}}
const shotSpec={type:'object',required:['at','eye','aim'],additionalProperties:false,properties:{
  as:{type:'string'},at:window,eye:vec3,eyeTo:vec3,
  eyeAnchor:{type:'string'},eyeToAnchor:{type:'string'},eyeSpace:{enum:['actor','world']},
  path:{type:'array',items:vec3,minItems:2,maxItems:16},
  orbit:{type:'array',items:{type:'number'},minItems:3,maxItems:4},
  aim:{anyOf:[vec3,{type:'string'}]},aimTo:{anyOf:[vec3,{type:'string'}]},
  aimOffset:vec3,aimSmooth:{type:'number',minimum:0,maximum:1.5},
  fov:{type:'number',minimum:12,maximum:110},fovTo:{type:'number',minimum:12,maximum:110},
  roll:{type:'number',minimum:-90,maximum:90},rollTo:{type:'number',minimum:-90,maximum:90},
  dolly:vec3,drift:{type:'number',minimum:0,maximum:2},
  shake:{type:'number',minimum:0},shakeDecay:{type:'number',minimum:0,maximum:10},
  ease:{type:'string'},blendIn:{type:'number',minimum:0,maximum:0.5}}}
const timeWarpSpec={type:'object',required:['at','rate'],additionalProperties:false,properties:{
  mute:{type:'boolean'},
  at:window,rate:{type:'number',exclusiveMinimum:0,maximum:4},rampSeconds:{type:'number',minimum:0,maximum:1},label:{type:'string'}}}
const postFxSpec={type:'object',required:['at'],additionalProperties:false,properties:{
  mute:{type:'boolean'},
  at:window,whiteout:{type:'number',minimum:0,maximum:1},bloomSpike:{type:'number',minimum:0,maximum:5},
  exposure:{type:'number',minimum:0.1,maximum:5},vignette:{type:'number',minimum:0,maximum:2},
  impactInk:{type:'number',minimum:0,maximum:1},fadeBlack:{type:'number',minimum:0,maximum:1},
  rush:{type:'number',minimum:0,maximum:1.5},impact:{type:'number',minimum:0,maximum:1.5}}}
const sceneBody={type:'object',required:['level','actors'],additionalProperties:false,properties:{
  ...header,level:{const:'scene'},
  stage:stageSpec,
  fields:{type:'array',items:fieldSpec,maxItems:16},
  shots:{type:'array',items:shotSpec,maxItems:96},
  timeWarp:{type:'array',items:timeWarpSpec,maxItems:64},
  postFx:{type:'array',items:postFxSpec,maxItems:64},
  curves:{type:'object',additionalProperties:{type:'array',items:{type:'array',prefixItems:[unit,{type:'number'}],minItems:2,maxItems:2}}},
  actors:{type:'array',items:{$ref:'#/$defs/actor'},minItems:1,maxItems:160},
  links:{type:'array',items:{$ref:'#/$defs/link'},maxItems:256},
  outcome:{type:'object',additionalProperties:false,properties:{rule:{enum:['integrity','none']},barrier:{type:'string'},
    result:{enum:['auto','protect','break']}}},
  camera:{type:'object',properties:{hint:{type:'string'}}}}}
const defs={
  effect:effectBody,composition:compositionBody,scene:sceneBody,layer,actor,link,
  timeWarpSpec,postFxSpec,
  arraySpec:{type:'object',additionalProperties:false,properties:{
    count:{type:'integer',minimum:1,maximum:24},
    pattern:{enum:ARRAY_PATTERNS},
    radius:{type:'number',minimum:0,maximum:30},
    arcDeg:{type:'number',minimum:0,maximum:360},
    step:{type:'number',minimum:0,maximum:24},
    yawDeg:{type:'number',minimum:-360,maximum:360},
    tiltDeg:{type:'number',minimum:-90,maximum:90},
    heightStep:{type:'number',minimum:-10,maximum:10},
    elevationStep:{type:'number',minimum:-10,maximum:10},
    turns:{type:'number',minimum:0.1,maximum:12},
    stagger:{type:'number',minimum:0,maximum:0.92},
    scaleStep:{type:'number',minimum:-0.9,maximum:2},
    intensityStep:{type:'number',minimum:-0.9,maximum:2}}},
  motionSpec:{type:'object',additionalProperties:false,properties:{
    mode:{enum:MOTION_MODES},
    from:vec3,
    to:vec3,
    points:{type:'array',items:vec3,minItems:2,maxItems:16},
    arcHeight:{type:'number',minimum:-20,maximum:30},
    swerve:{type:'number',minimum:-20,maximum:20},
    radiusStart:{type:'number',minimum:0,maximum:30},
    radiusEnd:{type:'number',minimum:0,maximum:30},
    turns:{type:'number',minimum:-12,maximum:12},
    phaseDeg:{type:'number',minimum:-360,maximum:360},
    detachAt:unit,
    orientToPath:{type:'boolean'},
    frontAxis:{enum:['+X','-X','+Y','-Y','+Z','-Z']},
    bend:{type:'boolean'},
    spinDeg:{type:'number',minimum:-7200,maximum:7200},
    ease:{enum:EASE_NAMES}}},
  envelopeSpec:{type:'object',additionalProperties:false,properties:{
    inStyle:{enum:EDGE_STYLES},outStyle:{enum:EDGE_STYLES},
    fadeIn:{type:'number',minimum:0,maximum:0.95},
    fadeOut:{type:'number',minimum:0,maximum:0.95},
    scalePreset:{enum:ENVELOPE_PRESETS},
    scaleKeys:{type:'array',items:{type:'array',prefixItems:[unit,{type:'number'}],minItems:2,maxItems:2},maxItems:16},
    intensityPreset:{enum:ENVELOPE_PRESETS},
    intensityKeys:{type:'array',items:{type:'array',prefixItems:[unit,{type:'number'}],minItems:2,maxItems:2},maxItems:16},
    decayShift:{type:'number',minimum:-1,maximum:1}}},
  input:{type:'object',required:['type'],additionalProperties:false,properties:{
    type:{enum:['number','integer','boolean','string','color','palette','enum','vec3']},min:{type:'number'},max:{type:'number'},
    default:{},value:{},enum:{type:'array'},label:{type:'string'},
    bind:{type:'array',items:{type:'string'},description:'Paths inside this component, e.g. "layers[*].palette" or "layers[0].params.size".'}}},
  event:{type:'object',required:['at','type'],properties:{at:unit,
    type:{type:'string',pattern:'^('+eventTypes.join('|')+'|phase:.+)$'},power:{type:'number',minimum:0},
    span:{type:'number',minimum:0},point:{type:'array',items:{type:'number'},minItems:2,maxItems:3}}},
  transform:{type:'object',additionalProperties:false,properties:{position:vec3,rotation:vec3,
    scale:{anyOf:[{type:'number',exclusiveMinimum:0},vec3]}}}
}
export const top=body=>({...body,required:['format',...body.required,'name']})
export const documentSchema={$schema:'https://json-schema.org/draft/2020-12/schema',$id:'https://eteru.dev/schema/eteru-vfx-1.json',
  title:'eteru-vfx/1 document',description:'Effect, composition or scene. A component exposes inputs, anchors, events and actions.',
  oneOf:[top(effectBody),top(compositionBody),top(sceneBody)],'x-discriminator':'level',$defs:defs}

export function kindParams(kind){
  if(!hasKind(kind))throw Object.assign(Error('Unknown kind "'+kind+'".'),{code:'not_found'})
  const properties={}
  for(const [k,spec] of Object.entries(commonParamSpecs))properties[k]={...spec}
  for(const [k,spec] of Object.entries(kindParamSpecs[kind]??{}))properties[k]=typeof spec==='function'?spec():{...spec}
  for(const [k,spec] of Object.entries(kindOf(kind).params??{}))properties[k]={...spec}
  for(const [reaction,recipe] of Object.entries(reactions)){
    if(recipe.kind!==kind)continue
    properties.surfaceResponse=str('surfaceResponse',[reaction])
    for(const key of Object.keys(recipe.defaults)){
      const choices=reactionChoices[key]
      properties[key]=choices?str(key,Object.keys(choices)):num(key)
    }
  }
  for(const key of instanceKeys){
    if(kind.startsWith('blk-')&&kindOf(kind).params?.[key])continue
    const [label,min,max]=numberFields[key]
    properties[key]={type:'number',minimum:min,maximum:max,default:defaults[key],'x-range':'editor','x-label':label,
      description:'Instance tuning ('+label+'), default '+defaults[key]+'. Same as the editor slider.'}
  }
  return {$schema:'https://json-schema.org/draft/2020-12/schema',title:kind+' params',type:'object',
    additionalProperties:false,properties,'x-mod-kind':modKinds.includes(kind)}
}

// Valid preset record keys for `kind` (header/adapter keys + declared params).
export function recordKeysOf(kind){
  const keys=new Set(recordHeaderKeys)
  for(const key of Object.keys(kindParams(kind).properties))keys.add(key==='paletteName'?'palette':key)
  return keys
}

// Record keys on `record` that are not declared in the schema for `record.kind`.
export function undeclaredRecordKeys(record){
  if(!record||!hasKind(record.kind))return Object.keys(record??{})
  const allowed=recordKeysOf(record.kind)
  return Object.keys(record).filter(k=>!allowed.has(k))
}

// Look, camera, wind and scene settings of exports, previews and instances.
export function settingsSchema(){
  const properties={}
  for(const [key,value] of Object.entries({...base,...defaults,impactBlur:1,holdMs:135})){
    const range=numberFields[key]
    if(range)properties[key]={type:'number',minimum:range[1],maximum:range[2],'x-label':range[0]}
    else if(typeof value==='boolean')properties[key]={type:'boolean'}
    else if(typeof value==='number')properties[key]={type:'number'}
  }
  Object.assign(properties,{
    clipSeconds:{type:'number',minimum:clipLimits.min,maximum:clipLimits.max,description:'Fit the entire take to this many seconds. Overrides rate.'},
    style:{enum:Object.keys(styles),description:'Look: '+Object.entries(styles).map(([k,[l]])=>k+' = '+l).join(', ')},
    mood:{enum:Object.keys(moods),description:'Sky and light: '+Object.entries(moods).map(([k,[l]])=>k+' = '+l).join(', ')},
    quality:{enum:Object.keys(qualities)},viewMode:{enum:['normal','cinema'],description:'normal = fixed viewpoint, cinema = director camera.'},
    shot:{enum:Object.keys(shots)},cadence:{enum:rates},cameraCadence:{enum:['effect',...rates.slice(1)]},
    lod:{enum:['auto','0','1','2','3']},hz:{enum:[0,15,24,30,60,90,120,144,165,240]},
    repeat:{type:'boolean',description:'Play the take in a loop.'},platform:{type:'boolean'},main:{type:'boolean',description:'Show the main layer.'}
  })
  return {$schema:'https://json-schema.org/draft/2020-12/schema',title:'Editor settings',type:'object',additionalProperties:false,
    properties,'x-looks':Object.keys(looks)}
}

export function schema(of='document'){
  if(of==='document')return documentSchema
  if(['effect','composition','scene'].includes(of))return {$schema:documentSchema.$schema,...top(defs[of]),$defs:defs}
  if(of==='settings')return settingsSchema()
  if(of==='kinds'){
    const list=kindsList()
    return {kinds:list.map(k=>({kind:k,mod:modKinds.includes(k)})),modKinds}
  }
  if(hasKind(of))return kindParams(of)
  throw Object.assign(Error('Unknown schema "'+of+'". Use document, effect, composition, scene, settings, kinds or a renderer kind.'),{code:'not_found'})
}
