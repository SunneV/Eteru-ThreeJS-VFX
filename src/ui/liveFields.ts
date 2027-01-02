import {lang,t} from '../i18n/runtime.js'

// The MCP wire format is shared with the CLI. Localize only named schema
// fields in the presentation, never layer names, object keys or values.
const aliases={
  name:'common.name',palette:'common.palette',duration:'common.duration',
  seed:'common.seed',layers:'common.layers',enabled:'common.enabled',
  color:'common.color',actors:'common.actors',camera:'common.camera',
  preset:'common.preset',effect:'common.effect',speed:'common.speed',
  style:'common.style',colors:'common.colors',scale:'creativeInspector.scale',
  harmony:'creativeInspector.harmony',at:'creativeInspector.timing',group:'creativeInspector.group',
  transform:'creativeInspector.transform',array:'creativeInspector.copies',fade:'creativeInspector.fade',
  inStyle:'creativeInspector.inTransition',outStyle:'creativeInspector.outTransition',roll:'creativeCamera.roll',
  keys:'creativeCamera.keyframes',fov:'creativeCamera.fov',travel:'creativeCamera.lens',
  shake:'creativeCamera.shift',impactBlur:'creativeCamera.blur',orbit:'creativeCamera.orbit',
  hold:'creativeCamera.hold',timeWarp:'creativeCues.warp',strength:'creativeCues.strength',
  rate:'creativeCues.rate',whiteout:'creativeCues.whiteout',bloomSpike:'creativeCues.bloomSpike',
  impactInk:'creativeCues.inkImpact',impact:'creativeCues.impact',origin:'nodes.source',
  anchors:'nodes.anchors',stage:'nodes.stage',outcome:'nodes.outcome',
  anchor:'nodes.anchor',mute:'nodes.mute',solo:'nodes.solo',
  mod:'nodes.modifier',from:'nodes.source',to:'nodes.to',
  orientToPath:'creativePath.orient',frontAxis:'creativePath.axis',bend:'creativePath.bend',
  path:'creative.path',motion:'creative.motion',radius:'creativeParams.paramRadius',
  yaw:'creativeParams.paramYaw',count:'creativeParams.paramCount',power:'creativeParams.paramPower',
  span:'creativeParams.paramSpan',default:'common.defaultValue',params:'common.parameters',
  composition:'nodesMotion.composition',scalePreset:'creativeInspector.scaleProfile',intensityPreset:'creativeInspector.intensityProfile',
  playback:'liveTools.playback'
}
const namedCollections=new Set(['actors','layers','beats','shots','actions','events','fields','timeWarp','postFx','links'])
const openRecords=new Set(['inputs','anchors','curves','with','override','params','derived'])
const fieldKey=s=>s.replace(/ ([a-zA-Z])/g,(_,letter)=>letter.toUpperCase())

export function liveField(path){
  if(lang==='en'||typeof path!=='string')return path
  let identifier=false,raw=false
  return path.split(' / ').map(segment=>{
    if(raw)return segment
    if(identifier){identifier=false;return segment}
    const key=fieldKey(segment)
    identifier=namedCollections.has(key)
    raw=openRecords.has(key)
    const id=Object.hasOwn(aliases,key)?aliases[key]:'liveFields.'+key
    const name=t(id)
    return name===id?segment:name
  }).join(' / ')
}
