import {looks} from '../../engine/looks.js'
import {controlsOf} from '../registry.js'
import {reactionRanges} from '../reactionSettings.js'

// Editor state = preset record + look, camera, wind and scene settings.
// Pure core state model: no DOM, no Three.js, no catalog imports.
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export const base={viewMode:reduced?'normal':'cinema',shot:'auto',shake:reduced?0:.54,travel:.74,smoothing:.68,cadence:'auto',cameraCadence:'native',hz:0,lod:'auto',style:'cinematic',bloom:.75,heat:1,exposure:1,lightingPower:1,wind:2.4,direction:72,gusts:.28,quality:'auto',mood:'night',platform:false,...looks.cinematic,looks:{}}
export const defaults={girth:1,stretch:1,volume:1,parallax:1,density:1,scale:1,rate:1,turbulence:1,height:0,main:true}
// [label, icon] of the looks, sky moods and render qualities a project may use.
export const styles={cinematic:['Cinematic','film'],natural:['Natural','leaf'],stylized:['Stylized','fire'],ink:['Ink & Glow','sword'],cartoon:['Cartoon · Smooth','wand'],toon:['Cartoon · Stepped','wand']}
export const moods={day:['Day','sun'],dusk:['Sunset','fire'],night:['Night','moon'],slate:['Wet basalt','drop'],studio:['Studio','gem'],none:['Transparent background','layers']}
export const qualities={auto:'Auto',eco:'Eco',ultra:'Ultra'}
// Secondary layers ("mods") a preset may stack on its main renderer.
export const layerKinds={sparks:['Sparks','spark'],smoke:['Smoke','smoke'],motes:['Motes','gem'],stars:['Stars','wand'],shards:['Shards','stones'],flame:['Flames','fire'],bolt:['Lightning','bolt'],ripple:['Ripples','drop'],crack:['Cracks','stones'],snow:['Snow','snow'],rain:['Rain','drop'],leaves:['Leaves','leaf'],runes:['Runes','portal'],beam:['Light pillar','sun']}
// A record may carry a seed of its own (drafts); published presets use their ID.
export const stateFor=record=>({...base,...defaults,...record,seed:record.seed??record.id,repeat:record.loop,mods:[...(record.mods??[])],colors:[...(record.colors??[])]})

// Keep shader durations and authored cue times in their native units. The same
// playback multiplier then fits the whole take in the editor, exports and runtime.
export const clipLimits={min:.1,max:120}
export const validClipSeconds=value=>Number.isFinite(value)&&value>=clipLimits.min&&value<=clipLimits.max
export function fitClip(s){
  if(validClipSeconds(s.clipSeconds))s.rate=s.duration/((s.energy??1)*s.clipSeconds)
  return s
}

const volleyRanges={
  count:['Projectiles',1,24,1,''],interval:['Interval',0,.25,.005,' s'],
  aimX:['Target X',-1.07,1.07,.01,'%'],aimY:['Target Y',-1.07,1.07,.01,'%'],
  lob:['Flight arc',0,1.42,.02,'%'],spread:['Spread',0,1,.01,'%'],
  damagePerHit:['Damage per hit',.05,1.25,.01,'%'],woundRadius:['Damage radius',.2,1.8,.01,' m'],
  healing:['Recovery / s',0,1,.01,'%'],flightSpeed:['Projectile speed',.5,2.4,.05,'×']
}
// [label, min, max, step, unit] of every numeric editor control.
export const numberFields={
  ...reactionRanges,
  girth:['Width',.38,1.9,.01,'×'],stretch:['Vertical reach',.35,1.8,.01,'×'],
  branches:['Branches',0,18,1,''],voltage:['Voltage',.2,2,.05,'×'],width:['Arc thickness',.35,2.5,.05,'×'],
  volume:['Air scatter',0,2,.05,'%'],parallax:['Depth spread',.25,2,.05,'×'],
  shockRadius:['Shock reach',.3,1.8,.05,'%'],spall:['Barrier debris',0,2,.05,'%'],
  veil:['Invisible until hit',0,1,.01,'%'],
  shake:['Shake',0,1.5,.01,'%'],travel:['Camera travel',0,1.5,.01,'%'],smoothing:['Smoothing',0,1,.01,'%'],
  impactBlur:['Impact blur',0,1,.01,'%'],holdMs:['Hit stop',0,500,1,' ms'],
  lensBlur:['Depth of field',0,1.5,.01,'%'],resolve:['Edge resolve',0,1,.01,'%'],air:['Light scatter',0,1.5,.01,'%'],
  fringe:['Chromatic fringe',0,1,.01,'%'],softness:['Light softness',0,1,.01,'%'],facets:['Flat shading',0,1,.01,'%'],
  depth:['Depth',0,2,.05,'%'],aperture:['Aperture width',.45,1.55,.05,'%'],realm:['Realm',0,3,1,''],
  finish:['Material',0,5,1,''],damage:['Fractures',0,1,.01,'%'],force:['Impact force',0,2,.05,'%'],
  impactX:['Hit X',-1.65,1.65,.01,'%'],impactY:['Hit Y',-1.65,1.65,.01,'%'],
  contrast:['Contrast',.5,1.5,.01,'%'],saturation:['Saturation',0,2,.02,'%'],vignette:['Vignette',0,2,.05,'%'],
  outline:['Outline',0,2,.05,'%'],levels:['Shading bands',2,14,1,''],

  ...(controlsOf({kind:'volley'}).ranges??volleyRanges),
  bloom:['Bloom',0,2,.05,'%'],exposure:['Exposure',.25,2.5,.05,'×'],
  heat:['Heat shimmer',0,2,.05,'%'],lightingPower:['Ground light',0,2,.05,'%'],
  scale:['Scale',.25,2.5,.05,'×'],density:['Density',.1,2,.05,'%'],rate:['Emission rate',.1,3,.05,'×'],
  turbulence:['Turbulence',0,2,.05,'%'],height:['Elevation',0,2.5,.05,' m'],
  wind:['Wind speed',0,18,.1,' m/s'],direction:['Direction',0,359,1,'°'],gusts:['Gusts',0,1,.05,'%']
}

// Keep renderer-specific ranges scoped to the current kind. Old project
// files omit new fields and retain the preset defaults supplied by stateFor.
export const rangeFor=(state,key)=>controlsOf(state).dynamics?.[key]??numberFields[key]
export function restoreNumbers(state,data){
  for(const key of Object.keys(state)){
    const range=rangeFor(state,key)
    if(!range||!Number.isFinite(data[key]))continue
    const [,lo,hi,step]=range
    state[key]=Math.max(lo,Math.min(hi,step===1?Math.round(data[key]):data[key]))
  }
}
