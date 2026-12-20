import {createBlockLayer} from '../../src/catalog/creativeConvert.js'
import {assignSpline} from '../../src/core/creativeMotion.js'
import {buildCompWarp} from '../../src/core/compose.js'
import {storeFrame} from '../../src/core/cameraKeys.js'
import {compositionShot} from '../../src/engine/impactMotion.js'
import {requireInput,selectedLayer} from './input.mjs'
import {stationarySpell} from './purpose.mjs'

// Presets describe different directions for one source. The original seed and
// palette stay fixed so a comparison shows changes in staging and movement.
export const styles = {
  precise:{title:'Precision',impact:.56,windup:.30,height:.55,bend:.14,ease:'sineInOut',weight:.85,shake:.32,blur:.45,hold:65,roll:2},
  swift:{title:'Quick strike',impact:.39,windup:.49,height:.12,bend:-.52,ease:'cubicIn',weight:.65,shake:.27,blur:.8,hold:35,roll:-5},
  heavy:{title:'Heavy strike',impact:.64,windup:.33,height:2,bend:.64,ease:'cubicIn',weight:1.28,shake:.84,blur:.95,hold:165,roll:4},
  spiral:{title:'Spiral',impact:.59,windup:.25,height:1.1,bend:1.1,ease:'smooth',weight:1,shake:.51,blur:.7,hold:110,roll:9}
}

const round = n=>+n.toFixed(5)
const blend = (a,b,t)=>a.map((n,k)=>round(n+(b[k]-n)*t))
const plus = (point,dx,dy,dz)=>[point[0]+dx,point[1]+dy,point[2]+dz].map(round)
function flight(from,to,style,d) {
  const x = to[0]-from[0],z = to[2]-from[2],dist = Math.hypot(x,z)
  const nx = dist ? -z/dist : 1,nz = dist ? x/dist : 0
  const steps = style==='spiral' ? 12 : 4
  const points = [from.slice()]
  for (let i=1;i<steps;i++) {
    const t = i/steps, gain = Math.sin(t*Math.PI)
    const turn = style==='spiral' ? 3*Math.PI*t : 0
    const cross = d.bend*gain*Math.cos(turn)
    const rise = gain*(d.height+.75*Math.sin(turn))
    points.push(plus(blend(from,to,t),cross*nx,rise,cross*nz))
  }
  return [...points,to.slice()]
}

function directCamera(doc,d,points,launch,impact) {
  const first = points[0],last = points.at(-1),middle = blend(first,last,.5)
  const radius = Math.max(2,...points.map(p=>Math.hypot(...p.map((v,k)=>v-middle[k]))))
  const wide = radius*3.1+2.25
  const atContact = Math.max(6,wide*.69)
  const aim = plus(last,0,.72,0)
  const keys = [
    [0,plus(middle,-.26*wide,.29*wide,wide),plus(middle,0,.8,0),43,0],
    [launch,plus(first,1.3,2.1,wide*.94),plus(blend(first,middle,.28),0,1.08,0),42,-d.roll],
    [impact,plus(aim,.22*atContact,.28*atContact,atContact),aim,43,d.roll],
    [impact+(1-impact)*.33,plus(last,2.1,3.8,wide*.92),aim,47,0],
    [1,plus(last,1.45,3.25,wide),aim,43,0]
  ]
  let track = {...compositionShot(doc),at:impact,travel:d.weight,shake:d.shake,holdMs:d.hold,
    impactBlur:d.blur,eye:keys[0][1].slice(),aim:keys[0][2].slice(),fov:43,roll:0}
  for (const [at,eye,target,fov,roll] of keys) {
    track = storeFrame(track,at,{eye,aim:target,fov,roll,ease:'smooth'},true)
    requireInput(track.keys?.some(k=>Math.abs(k.at-at)<.0001),'Too many camera keys for this direction.')
  }
  doc.cameraTrack = track
}

function accents(doc,layer,d,points,{launch,impact,end}) {
  const usedNames = new Set(doc.layers.map(l=>l.as))
  const added = []
  function add(kind,name,at,position,scale,extra={}) {
    const l = createBlockLayer(kind,{name,usedNames,at,position,scale,
      palette:doc.palette??layer.effect?.palette,duration:doc.duration,
      seed:((doc.seed??1)+added.length+1)>>>0,...extra})
    // The converter rounds drag gestures to 1/10000. Retain the exact marker
    // boundaries here so a very short authored window does not drift.
    l.at = at
    if (layer.solo) l.solo = true
    doc.layers.push(l)
    added.push(l.as)
    return l
  }
  const first = points[0],last = points.at(-1)
  add('blk-charge-orb','charge',[0,launch+Math.min(.025,(impact-launch)/2)],first,d.weight*.8,
    {envelope:{fadeIn:.05,fadeOut:.17,scalePreset:'charge',intensityPreset:'charge'}})
  const trail = add('blk-motion-trail','wake',[launch,impact],first,.74*d.weight,
    {envelope:{fadeIn:.04,fadeOut:.13,intensityPreset:'pulse'}})
  assignSpline(trail,points)
  trail.motion.ease = d.ease
  trail.motion.bend = true
  add('blk-impact-flash','contact',[impact-Math.min(.012,(impact-launch)/2),Math.min(end,impact+.19)],last,d.weight,
    {beatAnchor:'impact',envelope:{fadeIn:.01,fadeOut:.38,intensityPreset:'burst'}})
  add('blk-shockwave-ring','release',[impact,end],last,d.weight,
    {beatAnchor:'impact',envelope:{fadeIn:.025,fadeOut:.44,scalePreset:'overshoot'}})
  return added
}

export function directSpell(doc,args,style) {
  const d = styles[style],layer = selectedLayer(doc,args)
  requireInput(!layer.anchor,'Select an unanchored layer for world-space choreography.')
  requireInput(!layer.mute && (layer.solo || !doc.layers.some(l=>l.solo)),'Unmute the target and include it in the solo set.')
  if (args.purpose && args.purpose!=='projectile') return stationarySpell(doc,layer,args,style,d)
  requireInput(doc.layers.length<=60,'Direction needs space for four more layers.')
  const impact = args.impact ?? d.impact,launch = round(impact*d.windup)
  const points = args.path ?? flight(args.from ?? [-2.4,1.3,0],args.to ?? [2.4,.28,0],style,d)
  const label = args.name ?? doc.name
  doc.name = label.slice(0,116-d.title.length)+' · '+d.title
  doc.duration = args.duration ?? doc.duration ?? 3
  doc.loop = false
  layer.speed = 1
  layer.beatAnchor = 'launch'
  layer.motion = {ease:d.ease}
  assignSpline(layer,points)
  layer.envelope = {...layer.envelope,fadeIn:.05,fadeOut:.04,inStyle:'scale'}
  doc.beats ??= []
  for (const [id,label,at] of [['launch','Launch',launch],['impact','Impact',impact]]) {
    const marker = doc.beats.find(b=>b.id===id)
    if (marker) marker.at = at
    else doc.beats.push({id,label,at})
  }
  doc.beats.sort((a,b)=>a.at-b.at)
  directCamera(doc,d,points,launch,impact)
  // A camera key and a post cue use display time. Layer windows use the
  // simulated clock, including slow motion authored before this proposal.
  const warp = buildCompWarp(doc.timeWarp,doc.duration)
  const simulation = p=>warp.displayToSim(p*doc.duration)/doc.duration
  const simLaunch = simulation(launch),simImpact = simulation(impact)
  requireInput(simLaunch<simImpact && simImpact<1,'Contact falls beyond the animated clip after time warp. Choose an earlier impact.')
  layer.at = [simLaunch,simImpact]
  const added = accents(doc,layer,d,points,{launch:simLaunch,impact:simImpact,end:Math.min(1,simulation(1))})
  doc.postFx ??= []
  const span = Math.min(.047,impact,1-impact)
  doc.postFx.push({at:[impact-span,impact+span],bloomSpike:d.weight*1.35,
    whiteout:.11*d.weight,rush:d.blur,impact:d.shake})
  return {style,purpose:'projectile',core:{preserved:true,source:layer.effect?.render?.kind??layer.use??'composition'},
    choreography:'Charge at the launch point, fly along the spline with a wake, then flash and release a ring at contact.',
    lighting:'Launch core gives way to the contact flash and a short bloom cue.',
    layer:layer.as,launch,impact,simLaunch,simImpact,impactSeconds:impact*doc.duration,added,
    cameraKeys:doc.cameraTrack.keys.length,holdMs:d.hold}
}
