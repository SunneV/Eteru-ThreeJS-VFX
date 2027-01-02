import * as T from 'three'
import {moonstone} from './moonstone.js'
import {createComposition} from './compose.js'

const staffFrames=new Map([['blk-charge-orb',[0,1,0]],['blk-shockwave-ring',[0,0,1]]])

// Create nodes in authored order. Anchor queries during construction need
// the maps populated so far, including rigs used only as socket providers.
export function attachActors(schedule,opts,{root,stageCtrl,rigActors,actorInsts,actorsByName,anchorApi,fieldsApi}){
  const rigWindows=[],spawnVisuals=[],triggeredInsts=[]
  const spawns=new Map()
  for(const sp of schedule.spawns)if(!spawns.has(sp.actor))spawns.set(sp.actor,sp)
  for(const spec of schedule.actors){
    if(spec.muted&&!spec.supportOnly)continue
    if(spec.rig){
      const rig=opts.createActor?opts.createActor(spec,{...opts,duration:schedule.duration}):null
      if(rig){
        rigActors.set(spec.as,rig)
        if(rig.group){
          root.add(rig.group)
          rigWindows.push({group:rig.group,at:spec.at,visible:!spec.supportOnly&&rig.group.visible})
        }
      }
      continue
    }
    if(spec.spawn){
      const sp=spawns.get(spec.as)
      if(!sp||!spec.doc)continue
      for(const p of sp.paths){
        const comp=createComposition(spec.doc,{...opts,anchors:anchorApi,fields:fieldsApi})
        const node=new T.Group()
        node.name=spec.as+'_'+p.i
        node.add(comp.group)
        root.add(node)
        spawnVisuals.push({spec,path:p,node,comp,at:sp.at})
      }
      continue
    }
    if(spec.doc){
      const comp=createComposition(spec.doc,{...opts,anchors:anchorApi,fields:fieldsApi,ownLights:true})
      const node=new T.Group()
      node.name=spec.as
      node.position.set(spec.position[0],spec.position[1],spec.position[2])
      node.rotation.set(spec.rotation[0],spec.rotation[1],spec.rotation[2])
      node.scale.setScalar(spec.scale)
      node.add(comp.group)
      root.add(node)
      // Some effects are authored above the floor. Align their declared local
      // origin with the socket, including any actor rotation and scale.
      const origin=spec.anchor&&spec.doc?.anchors?.origin
      const offset=origin?new T.Vector3().fromArray(origin).multiplyScalar(spec.scale).applyQuaternion(node.quaternion):null
      const axis=spec.anchor?.endsWith('.staff_orb')&&origin&&staffFrames.get(spec.doc.render?.kind)
      const actor={spec,node,comp,offset,...(axis?{
        localAxis:new T.Vector3().fromArray(axis),origin:new T.Vector3().fromArray(origin),
        handRef:spec.anchor.split('.')[0]+'.hand_R'
      }:{})}
      actorInsts.push(actor)
      if(!actorsByName.has(spec.as))actorsByName.set(spec.as,actor)
    }
  }

  const stageParams=schedule.stage?.params
  const shaded=stageParams?.materialPass==='moonstone'
  const finish=shaded||typeof stageParams?.classicActors==='boolean'
    ?moonstone(shaded?stageCtrl:null,rigActors,stageParams.classicActors??true):null
  for(const ls of schedule.linkSpawns){
    const comp=createComposition(ls.doc,{...opts,anchors:anchorApi,fields:fieldsApi})
    const node=new T.Group()
    node.name='link_'+ls.id
    node.position.set(ls.point[0],ls.point[1],ls.point[2])
    node.add(comp.group)
    root.add(node)
    triggeredInsts.push({...ls,node,comp})
  }
  return {rigWindows,spawnVisuals,triggeredInsts,finish}
}
