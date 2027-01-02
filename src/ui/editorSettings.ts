import {t} from '../i18n/runtime.js'
import {byId,durationFor} from '../catalog/collection.js'
import {compatibleTiming} from './phaseTiming.js'
import {fitClip,validClipSeconds} from '../core/document/state.js'
import {reactions,readReactions} from '../core/reactionSettings.js'
import {restoreWard,wardLoops,readWardChoices} from '../core/wardModes.js'
import {controlsOf} from '../core/registry.js'
import {defaultState,layerKinds as extra,moods as skies,numberFields,qualities as qualityLabels,restoreNumbers,styles as modes} from '../api/state.js'
import {shots,rates} from './camera.js'
import {applyLook,looks,normalizeLooks} from './profiles.js'
import {readVariation,restorePalettes} from './variation.js'
import {versionOf,withVersion} from '../catalog/versions.js'

export function updateDuration(s){
  s.duration=durationFor(s)
  fitClip(s)
}
export function parseState(data){
  if(!data||!Number.isInteger(data.id)||!byId.has(data.id))throw new Error(t('navigation.unrecognizedEffectId'))
  const s=withVersion(defaultState(data.id),versionOf(data))
  if(s.surfaceResponse)Object.assign(s,readReactions(data,reactions[s.surfaceResponse].defaults))
  s.looks=normalizeLooks(data.looks,numberFields)
  if(Object.hasOwn(looks,data.style))Object.assign(s,looks[data.style])
  restoreNumbers(s,data)
  for(const [key,allowed] of [['style',modes],['mood',skies],['quality',qualityLabels]] as const)if(Object.hasOwn(allowed,data[key]))s[key]=data[key]
  for(const key of ['platform','main'])if(typeof data[key]==='boolean')s[key]=data[key]
  if(Number.isSafeInteger(data.seed))s.seed=data.seed>>>0
  restorePalettes(s,data)
  if(Array.isArray(data.mods))s.mods=Array.from(new Set(data.mods.filter(m=>typeof m==='string'&&Object.hasOwn(extra,m)&&m!==s.kind))).slice(0,6)
  if(!s.mods.length)s.main=true
  if(typeof data.repeat==='boolean')s.repeat=data.repeat
  if([0,15,24,30,60,90,120,144,165,240].includes(data.hz))s.hz=data.hz
  if(['auto','0','1','2','3'].includes(data.lod))s.lod=data.lod
  const own=controlsOf(s)
  readWardChoices(s,data)
  if(!own.shieldModes)restoreWard(s,data.shieldMode)
  if(own.shieldModes)own.parse(s,data)
  if(['effect',...rates.slice(1)].includes(data.cameraCadence))s.cameraCadence=data.cameraCadence
  if(rates.includes(data.cadence))s.cadence=data.cadence
  if(Object.hasOwn(shots,data.shot))s.shot=data.shot
  if(['normal','cinema'].includes(data.viewMode))s.viewMode=data.viewMode
  else if(data.shot==='fixed')s.viewMode='normal'
  if(own.panel)own.parse(s,data)
  if(validClipSeconds(data.clipSeconds))s.clipSeconds=data.clipSeconds
  updateDuration(s)
  if(data.phaseTiming&&compatibleTiming(s,data.phaseTiming))s.phaseTiming=data.phaseTiming.map(point=>point.slice())
  return s
}

export function checkTiming(state){
  if(state.phaseTiming&&!compatibleTiming(state,state.phaseTiming))state.phaseTiming=null
}

export function initialState(saved,params,requestedId,reviewing){
  let state
  const fallback={...defaultState(),repeat:true}
  try{state=parseState(saved??fallback)}catch{state=fallback}
  if(Number.isInteger(requestedId)&&byId.has(requestedId))state=defaultState(requestedId)
  if(requestedId){
    const mode=params.get('mode')
    if(state.surfaceResponse)Object.assign(state,readReactions(Object.fromEntries(params),reactions[state.surfaceResponse].defaults))
    if(['auto','0','1','2','3'].includes(params.get('lod')))state.lod=params.get('lod')
    readVariation(state,params)
    if(controlsOf(state).shieldModes?.includes(mode)){
      state.shieldMode=mode;state.loop=state.repeat=wardLoops(mode)
    }else if(!controlsOf(state).shieldModes&&state.shieldMode){
      restoreWard(state,mode);state.repeat=state.loop
    }
    if(params.get('repeat')==='0')state.repeat=false
    if(params.get('repeat')==='1'||reviewing)state.repeat=true
    if(Object.hasOwn(looks,params.get('style')))Object.assign(state,applyLook(state,params.get('style')),{duration:durationFor({...state,style:params.get('style')})})
    if(['cinema','normal'].includes(params.get('view')))state.viewMode=params.get('view')
    if(Object.hasOwn(skies,params.get('scene')))state.mood=params.get('scene')
  }
  return state
}
