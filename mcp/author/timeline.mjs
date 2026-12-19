import {cameraPose,keyIndex,storeFrame} from '../../src/core/cameraKeys.js'
import {compositionShot} from '../../src/engine/impactMotion.js'
import {moveMarker} from '../../src/ui/creativeCues.js'
import {fraction,indexed,interval,numeric,patch,requireInput,updateNumber} from './input.mjs'

const cameraFields = ['eye','aim','fov','roll','shake','travel','impactBlur','holdMs','at']
const keyFields = ['eye','aim','fov','roll','ease','at']

function cameraKey(doc,edit) {
  const shot = compositionShot(doc)
  const keys = shot.keys?.slice() ?? []
  const previous = edit.index === undefined ? null : indexed(keys,edit.index)
  const frame = patch({},edit.value ?? {},keyFields)
  const at = fraction(edit.at ?? frame.at ?? previous?.at)
  if (edit.action === 'remove') {
    const index = edit.index ?? keyIndex(keys,at)
    const removed = indexed(keys,index)
    keys.splice(index,1)
    if (!keys.length) Object.assign(shot,{eye:removed.eye,aim:removed.aim,fov:removed.fov,roll:removed.roll??0})
    doc.cameraTrack = {...shot,keys}
    return
  }
  if (previous) keys.splice(edit.index,1)
  const overlap = keyIndex(keys,at)>=0
  requireInput(!overlap || (!previous && edit.action!=='insert'),'A camera key already exists at that time.')
  requireInput(overlap || keys.length<64,'Camera tracks support 64 keys.')
  const pose = {eye:[0,4.52,13.16],aim:[0,2.68,0],fov:shot.fov,roll:shot.roll??0,
    ...(previous ?? cameraPose(shot,at)),...frame}
  requireInput(Array.isArray(pose.eye) && Array.isArray(pose.aim) &&
    pose.eye.some((v,i)=>v!==pose.aim[i]),'Camera eye and aim must differ.')
  doc.cameraTrack = storeFrame({...shot,keys},at,pose,true)
  // Live opens the authored shot immediately when its static pose exists.
  if (!doc.cameraTrack.eye) {
    doc.cameraTrack.eye = doc.cameraTrack.keys[0].eye.slice()
    doc.cameraTrack.aim = doc.cameraTrack.keys[0].aim.slice()
  }
}

function marker(doc,edit) {
  requireInput(edit.id,'Provide a marker id.')
  const beats = doc.beats ??= []
  const old = beats.find(b=>b.id===edit.id)
  if (edit.action==='remove') {
    requireInput(old,'Unknown marker '+edit.id)
    doc.beats = beats.filter(b=>b!==old)
    for (const layer of doc.layers) if (layer.beatAnchor===edit.id) delete layer.beatAnchor
    return
  }
  requireInput(!old || edit.action!=='insert','Duplicate marker '+edit.id)
  const fields = typeof edit.value==='number' ? {at:edit.value} : patch({},edit.value ?? {},['at','label','color'])
  if (edit.delta!==undefined) {
    requireInput(old,'Unknown marker '+edit.id)
    fields.at = old.at+numeric(edit.delta)
  }
  const at = fraction(fields.at ?? old?.at)
  if (old) {
    const moved = moveMarker(doc,edit.id,at-old.at)
    const beat = moved.beats.find(b=>b.id===edit.id)
    requireInput(Math.abs(beat.at-at)<1e-6,'Moving this marker would push a linked clip outside the timeline.')
    Object.assign(beat,fields)
    Object.assign(doc,moved)
  } else beats.push({id:edit.id,label:edit.id,...fields,at})
  doc.beats.sort((a,b)=>a.at-b.at)
}

function cue(doc,edit) {
  const list = doc[edit.handle] ??= []
  const at = edit.index ?? list.length
  if (edit.action==='insert' || edit.index===undefined) {
    requireInput(!['remove','duplicate'].includes(edit.action),'Provide the cue index.')
    requireInput(at<=list.length,'Cue index exceeds the track length.')
    list.splice(at,0,patch({},edit.value))
  } else {
    const current = indexed(list,at)
    if (edit.action==='remove') {list.splice(at,1);return}
    const next = patch(current,edit.value ?? {})
    if (edit.action==='duplicate') list.splice(at+1,0,next)
    else list[at] = next
  }
  for (const entry of list) interval(entry.at)
}

export const timelineEdits = {
  duration(doc,edit) {doc.duration = updateNumber(doc.duration ?? 4,edit)},
  marker,
  camera(doc,edit) {
    if (edit.action==='remove') {delete doc.cameraTrack;return}
    const shot = compositionShot(doc)
    const changes = patch({},edit.value,cameraFields)
    if (shot.keys?.length && ['eye','aim','fov','roll'].some(k=>k in changes))
      throw Error('Use cameraKey with a time or index to edit an animated camera pose.')
    doc.cameraTrack = {...shot,...changes}
  },
  cameraKey,postFx:cue,timeWarp:cue,
  colorDirector(doc,edit) {
    doc.colorDirector = patch(doc.colorDirector,edit.value)
  }
}
