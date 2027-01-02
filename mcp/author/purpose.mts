import {createBlockLayer} from '../../src/catalog/creativeConvert.js'
import {storeFrame} from '../../src/core/cameraKeys.js'
import {buildCompWarp} from '../../src/core/compose.js'
import {requireInput} from './input.mjs'

const directions = {
  healing:{
    title:'Healing',peak:.58,label:'Renewal',aim:1.04,camera:[1.55,1.8,5.25],
    choreography:'A base seal draws inward as a column of wisps rises. A second soft pulse fades at the centre.',
    lighting:'A dim floor seal supports the taller luminous aura. One soft light peaks without a flare.'
  },
  shield:{
    title:'Shield',peak:.34,label:'Guard raised',aim:.81,camera:[2.1,1.55,6.1],
    choreography:'The perimeter traces the footprint first. An intact dome opens over it and holds its radius.',
    lighting:'A narrow, low rim marks the safe area while the translucent dome carries the brighter edges.'
  },
  'ground-marker':{
    title:'Ground warning',peak:.76,label:'Deadline',aim:0,camera:[0,5.95,3.8],
    choreography:'One ground quad keeps a fixed outer radius. Its glyphs brighten towards the deadline and then disappear.',
    lighting:'One emissive ring without extra lights, smoke, screen flash or camera movement.'
  },
  atmosphere:{
    title:'Atmosphere',peak:.57,label:'Haze crest',aim:1.12,camera:[2.3,1.6,6.8],
    choreography:'A low plume gathers under a slanted dust shaft and thins out gradually.',
    lighting:'A faint shaft catches suspended motes behind the plume. There is no contact flash.'
  },
  detonation:{
    title:'Detonation',peak:.39,label:'Ignition',aim:.86,camera:[2.4,2.4,7.65],
    choreography:'A contracting seal ignites in place, followed by a low pressure ring and a rising column of dust.',
    lighting:'A single brief point light leads. The pressure crest is dimmer and the lingering smoke rim stays subdued.'
  }
}
export const purposes = ['projectile',...Object.keys(directions)]
const lift = (p,y)=>[p[0],p[1]+y,p[2]]
const steady = (fadeIn,fadeOut)=>({fadeIn,fadeOut})
const pulse = (t,strength=1)=>({intensityPreset:'custom',intensityKeys:[[0,.32],[t,strength],[1,.38]]})

function frameScene(doc,purpose,centre,impact,d) {
  const {aim,camera} = directions[purpose]
  const blast = purpose==='detonation', fixed = purpose==='ground-marker'
  const target = lift(centre,aim),distance = .88+.16*d.weight
  const pose = (sweep,pull)=>({
    eye:camera.map((n,k)=>target[k]+n*distance*pull+(k===0?sweep:0)),
    aim:target.slice(),fov:43,roll:0
  })
  const drift = fixed ? 0 : d.roll*.09
  const start = pose(-drift,1)
  let shot = {...doc.cameraTrack,...start,at:impact,travel:blast?.5*d.weight:0,shake:blast?d.shake:0,
    impactBlur:blast?d.blur:0,holdMs:blast?d.hold:0}
  for (const [at,frame] of [[0,start],[impact,pose(0,fixed?1:blast?.94:.97)],[1,pose(drift,blast?1.12:1)]]) {
    const next = storeFrame(shot,at,frame,true)
    requireInput(next!==shot,'Not enough room for the stationary camera keys.')
    shot = next
  }
  doc.cameraTrack = shot
}

function buildLayers({purpose,block,peak,end,d,style}) {
  const r = .76+.28*d.weight, spin = style==='spiral'?1.06:.18*d.weight
  const [a,b] = [peak*.27,peak+(end-peak)*.22]
  const ratio = peak/end
  const ring = (radius,intensity)=>({radius,stackCount:1,glyphDensity:12,spinSpeed:spin,intensity})
  if (purpose==='ground-marker') {
    block('blk-runic-ring','warning',[0,b],{height:.025,params:{...ring(1.95*r,1.28),glyphDensity:style==='heavy'?16:10},envelope:{...steady(.075,.12),...pulse(peak/b,1.3)}})
  } else if (purpose==='healing') {
    block('blk-aura-halo','renewal',[a,end],{height:.02,params:{radius:.83*r,height:2.22*r,wispCount:16,
      riseSpeed:style==='swift'?1.55:.96,intensity:.92},envelope:{...steady(.21,.32),inStyle:'scale',intensityPreset:'pulse'}})
    block('blk-runic-ring','seal',[0,end],{height:.025,params:{...ring(1.49*r,.85),stackCount:2,stackSpacing:.13},envelope:{...steady(.09,.24),scalePreset:'custom',scaleKeys:[[0,1.14],[ratio,.72],[1,.97]]}})
    block('blk-light-pulse','soft-light',[0,end],{height:0,params:{intensity:1.45*d.weight,distance:4.5,
      peakAt:ratio,height:.9,flareSize:0,pulseHz:0},envelope:steady(.05,.18)})
  } else if (purpose==='shield') {
    block('blk-hex-barrier','ward',[a,end],{height:.045,params:{shape:'dome',radius:1.78*r,stress:0,breach:false,
      hexScale:style==='heavy'?6:8,intensity:1.08},envelope:{...steady(.14,.14),scalePreset:'custom',scaleKeys:[[0,.18],[(peak-a)/(end-a),1],[1,1]]}})
    block('blk-runic-ring','perimeter',[0,end],{height:.025,params:ring(1.95*r,.87),envelope:{...steady(.08,.2),inStyle:'scale'}})
  } else if (purpose==='atmosphere') {
    block('blk-volume-plume','mist',[0,end],{height:.03,params:{radius:2.06*r,height:2.14*r,density:.63*d.weight,
      rimGlow:.19,puffCount:16,speed:.44,turbulence:style==='spiral'?1.22:.52},envelope:{...steady(.19,.28),...pulse(ratio,.94)}})
    block('blk-dust-shaft','motes',[0,end],{height:.02,params:{radius:1.28*r,height:2.5,tilt:-12,moteCount:18,intensity:.33},envelope:steady(.25,.36),depth:-.52})
  } else {
    // Both native blast meshes have an intrinsic 1.2 m vertical offset.
    const flashSpan = Math.min(.25,(end-peak)*.64)
    block('blk-impact-flash','ignition',[peak-.08*flashSpan,peak+.92*flashSpan],{height:-.55,params:{size:1.12*r,flashPower:1.34*d.weight,rays:7,lightIntensity:4.8*d.weight,sparkCount:28},envelope:steady(.015,.23)})
    block('blk-runic-ring','fuse',[0,peak],{height:.018,params:ring(1.48*r,.95),envelope:{...steady(.1,.09),scalePreset:'custom',scaleKeys:[[0,1],[.6,.89],[1,.21]]}})
    block('blk-shockwave-ring','pressure',[peak,peak+.63*(end-peak)],{height:-1.08,params:{maxRadius:3.08*r,tubeRadius:.087,tiltX:90,intensity:.91},envelope:steady(.01,.08)})
    block('blk-volume-plume','dust',[peak+.034*(end-peak),end],{height:.03,params:{radius:1.65*r,height:2.22*r,density:.92*d.weight,rimGlow:.43,puffCount:21,speed:1.1,turbulence:1.18},envelope:steady(.07,.22)})
  }
}

export function stationarySpell(doc,layer,args,style,d) {
  const {purpose,preserve_core:keep=false} = args
  const direction = directions[purpose]
  const position = layer.transform?.position ?? [0,0,0]
  const centre = args.to?.slice() ?? [position[0],0,position[2]]
  const source = layer.effect?.render?.kind ?? layer.use ?? 'composition'
  const impact = args.impact ?? +(direction.peak+.36*(d.impact-.55)).toFixed(4)
  const title = direction.title+' · '+({swift:'Swift',precise:'Precise',heavy:'Heavy',spiral:'Spiral'})[style]
  doc.name = (args.name??doc.name).slice(0,116-title.length)+' · '+title
  doc.duration = args.duration ?? doc.duration ?? 3
  doc.loop = false
  const clock = buildCompWarp(doc.timeWarp,doc.duration)
  const peak = clock.displayToSim(impact*doc.duration)/doc.duration
  const end = Math.min(1,clock.displayToSim(doc.duration)/doc.duration)
  requireInput(peak>0 && peak<end,'The time warp moves the peak outside the clip.')
  const names = new Set(doc.layers.map(l=>l.as)),added = [],roles = []
  const palette = layer.effect?.palette ?? doc.palette
  const seed = layer.effect?.seed ?? doc.seed ?? 1
  if (keep) {
    layer.transform = {...layer.transform,position:centre.slice()}
    layer.at = [0,end]
    delete layer.motion
  }
  function block(kind,name,at,{height:y,params,envelope,depth:z=0}) {
    const primary = !roles.length && !keep
    const l = createBlockLayer(kind,{name,usedNames:names,at,position:lift(centre,y),params,envelope,
      palette,seed:(seed+roles.length)>>>0,duration:doc.duration})
    l.at = at
    l.transform.position[2] += z
    if (layer.solo) l.solo = true
    if (primary) {
      l.as = layer.as
      if (layer.group) l.group = layer.group
      doc.layers[doc.layers.indexOf(layer)] = l
    } else {
      requireInput(doc.layers.length<64,'The composition has no remaining layer slots.')
      doc.layers.push(l)
      added.push(l.as)
    }
    roles.push({layer:l.as,role:name,renderer:kind})
  }
  buildLayers({purpose,block,peak,end,d,style})
  frameScene(doc,purpose,centre,impact,d)
  doc.beats ??= []
  const marker = doc.beats.find(b=>b.id==='impact')
  if (marker) Object.assign(marker,{label:direction.label,at:impact})
  else doc.beats.push({id:'impact',label:direction.label,at:impact})
  doc.beats.sort((a,b)=>a.at-b.at)
  if (purpose==='detonation') {
    doc.postFx ??= []
    doc.postFx.push({at:[impact-.034,impact+.034],bloomSpike:.85*d.weight,whiteout:.051*d.weight,impact:d.shake})
  }
  return {purpose,style,layer:layer.as,centre,impact,simImpact:peak,impactSeconds:impact*doc.duration,
    choreography:direction.choreography,lighting:direction.lighting,roles,added,
    core:{source,preserved:keep,renderer:keep?source:roles[0].renderer,
      action:keep?'Keep the original renderer at the centre alongside the purpose layers.':'Replace the selected renderer while retaining its alias, palette and seed.'},
    cameraKeys:doc.cameraTrack.keys.length,holdMs:doc.cameraTrack.holdMs}
}
