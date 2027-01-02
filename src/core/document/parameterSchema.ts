// Renderer metadata, the static fallback model and dynamic registry entries.
import {allKinds,controlsOf,kindOf,knownKind} from '../registry.js'
import {wardModes,wardShapes,wardBreaks} from '../wardModes.js'
import {formNames} from '../forms.js'
import {defaults,layerKinds,numberFields} from './state.js'
import {reactionChoices,reactions} from '../reactionSettings.js'

export const unit={type:'number',minimum:0,maximum:1}
export const modKinds=Object.keys(layerKinds)
export const recordHeaderKeys=new Set(['id','kind','mods','short','name','colors','duration','loop','phases','element','scaleTag','inspiration','keywords','seed'])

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
  wardBreak:'Breach response. Shatter into fragments, implode towards the strike or split along a cut.',
  wardShape:'Petal Shield silhouette. Choose a protective lotus bowl or a frontal peony.',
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
const shieldFallbackModes=Object.keys(wardModes)
const integers=new Set(['variant','cat','count','branches','realm','finish'])
const num=(key,int=integers.has(key))=>{
  const range=numberFields[key]
  const baseSpec={description:known[key]??'Renderer parameter.',type:int?'integer':'number'}
  const spec:typeof baseSpec & {minimum?:number,maximum?:number}=baseSpec
  if(range){spec.minimum=range[1];spec.maximum=range[2];spec['x-range']='editor';spec['x-label']=range[0]}
  else spec['x-range']='unknown'
  return spec
}
const str=(key,enumValues?,rangeType?)=>({
  description:known[key]??'Renderer parameter.',type:'string',
  ...(enumValues?{enum:enumValues,'x-range':rangeType??'editor'}:{})
})
const wardBreak=str('wardBreak',Object.keys(wardBreaks))
const variant=max=>({description:known.variant,type:'integer',minimum:0,maximum:max,'x-range':'observed'})
const arr=key=>({description:known[key]??'Renderer parameter.',type:'array'})
const obj=key=>({description:known[key]??'Renderer parameter.',type:'object'})

const commonParamSpecs={
  form:{description:'Authored form that replaces the shared renderer of this kind.',type:'string',enum:formNames},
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
const classicBooleans=`ambientBeam archedTrail aroundBolt arrowProjectile aureoleWard basinVortex blackHoleOrb blastSplash blizzardMist blossomGrowth bodyBolt bubbleSplash butterflies calmWave candleFlame causticWeb chainBurst chainLinks classicFlame classicMeteor clawSlash claySplash clearWater clockIcon collapsingOrb coronetSigil crescentSlash crossbowBolt crossSlash daggerBlade darkCore darkFlame darkOrb dashTrail descendingSigil discShield dismissShield domeShield doubleRainbow dragonVortex dripFall drizzleRain dustVortex earlyContact eclipseCore elevatedDust elongatedCore energyWall epicPeriod epicWave evenLightningSpread eyeOrb fallingDust fastOrb fireOrb fireVortex flameJet flatProjectile flickerGate flickerOrb fluidOrb flurrySlash forkBolt fountainBlast gardenFountain giantMeteor glacialSpike groundDust groundedTrail groundLightning groundStrike growingOrb gunshotBurst gustSnap hailFall haloCoronet hammerWeapon hardenedGrowth heartOrb heavyBurst heavyContact heavyCrack heavyFountain heavyMeteor heavyNova heavyQuake heavyRipple heavyShaft heavySlash heavySlashSplash heavySplash heavyTripleMeteor hexShield highSmoke highSplash highStrike horizontalArc horizontalBolt horizontalGate horizontalLightning horizontalSmoke hotStone implosionImpact jabSlash keepMods landingDust largeBoulder largeSword lensRain lightSnow lightSplash longNova loopSlash lootBeam lotusBloom lowAirflow lowFountain lowLaserEnd lowSplash magmaRiver megaBurst meteorSpread mirrorGate moltenFluid moltenWall mountainFalls multiBeam narrowSmoke needleRain netTrap noOrbFilaments noRimGate noSlashPressure noSlashTrack orbitMoons orbitStars pelletRain petalVortex physicalBurst plainVortex prismLaser prisonGrowth projectileTrail pulseGate pulsingBeam quadLightning quakeBurst quietBolt quietBurst quietCrack quietNova quietSlash raindropRipples reboundPath reverseGravityFountain reverseRayTilt reverseSlant reverseTrail ringedBolt ringMeteor ringSlash rippleRebound rippleWave risingMist risingSparks riverWave rockyCore rootVines runeGrow sandstorm shardDrift shortCascade showerProjectiles sideDust siegeArc slashSplash slashTrail slenderBeam slenderShaft slimCore slitGate slowSlash smallOrb smoothBolt softSlashPressure sparseLeaves speedLines spireGrowth splashImpact starMapWeb steelSparks steepMeteor stoneOrb stormVortex strikeSparks strongBolt surfaceRipple swordProjectile telegraphTrail tiltedGate torchFlame tornFlag tripleJab tripleMeteor twinBeam twinCrack twinFlame twinOrbBodies uprightSigil verticalCrack verticalSlash viscousSplash voidGate voidLaser waterfallSplash waterVortex wavyFall weaponTrail whipSlash wideFlame wideInnerSeal wideLaser wideOrb wideSlant wideSlash windLeaves`.split(' ')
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
  aura:{...classicSharedParams,wardBreak,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  smoke:{...classicSharedParams,wardBreak,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  rain:{...classicSharedParams,wardBreak,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  shield:{...classicSharedParams,wardBreak,wardShape:str('wardShape',Object.keys(wardShapes)),shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  vortex:{...classicSharedParams,wardBreak,shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode)},
  portal:{...classicSharedParams,realm:num('realm'),depth:num('depth'),aperture:num('aperture')},

  aureole:{variant:variant(5),contacts:arr('contacts'),cine:obj('cine')},
  babylon:{variant:variant(99),influence:str('influence'),source:str('source',babylonSources,'observed'),flight:str('flight',babylonFlights,'observed'),impact:str('impact',babylonImpacts,'observed')},
  bastion:{variant:variant(39),wardBreak,finish:num('finish'),damage:num('damage'),impactX:num('impactX'),impactY:num('impactY'),force:num('force'),shieldMode:()=>str('shieldMode',dynamicEnums().shieldMode),shockRadius:num('shockRadius'),spall:num('spall'),strength:{type:'number',minimum:0.1,maximum:10,default:1,description:'Barrier integrity strength multiplier for scene combat resolution.'}},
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

export function kindParams(kind){
  if(!hasKind(kind))throw Object.assign(Error('Unknown kind "'+kind+'".'),{code:'not_found'})
  const properties:Record<string,unknown>={}
  for(const [k,spec] of Object.entries(commonParamSpecs))properties[k]={...spec}
  for(const [k,spec] of Object.entries<object | (()=>object)>(kindParamSpecs[kind]??{}))properties[k]=typeof spec==='function'?spec():{...spec}
  for(const [k,spec] of Object.entries<object>(kindOf(kind).params??{}))properties[k]={...spec}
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
