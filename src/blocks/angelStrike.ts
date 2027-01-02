import type {RenderNode} from '../core/renderNode.js'
import {defineBlock} from '../core/blocks.js'
import {createCombat} from '../combat/runtime.js'
import {angelRecipe} from './angelPlan.js'
import {blockMeta,clamp} from './shared.js'

const impactParts=new Set(['Forked ground fissures','Expanding dust bank','Ejected basalt'])

defineBlock({
  ...blockMeta('blk-angelic-strike'),
  build(ctx,p){
    const {T,group}=ctx
    const config=angelRecipe({...p,seed:ctx.seed,colors:ctx.palette,lod:ctx.lod})
    const take=createCombat(config)
    take.angel.setOptions({wingSpan:p.wingSpan,wingMotion:p.wingMotion,wings:p.wings,halos:p.halos,
      impactFx:p.impactFx,hostVisible:p.hostVisible})
    const stage=new T.Group()
    stage.name='Angelic Strike'
    stage.scale.setScalar(p.sceneScale)
    group.add(stage)
    stage.add(take.group)
    // Keep an actor's outlines and eyes with its body. Reserve independent
    // part slots for the moving wings, impact, rings and takeoff seal.
    for(const node of take.group.children){
      const name=node.name
      const part=name==='Attacker'?'attacker':name.startsWith('Opponent')?'target':
        name.startsWith('angel-wing')?'wings':name==='Angelic target halos'?'target-halos':
        name==='Impact terrain'?'crater':name==='Angelic Strike impact'?'impact':
        (node as RenderNode).isInstancedMesh?'sparks':(node as RenderNode).material?.isMeshBasicMaterial?'shadows':'details'
      node.traverse((o:RenderNode)=>{
        if(!o.geometry||o.userData.renderPart)return
        o.userData.renderPart=part==='impact'&&impactParts.has(o.name)?o.name:part
      })
    }
    const bodies=[take.cast.hero,...take.cast.opponents].map(unit=>{
      const actor=unit.rig.group
      const shadows=[]
      actor.traverse(node=>{if(node.name.startsWith('dummy_shadow_'))shadows.push(node)})
      return {actor,shadows,baseScale:actor.scale.clone()}
    })
    let time=0
    const position=new T.Vector3()
    const world=point=>position.fromArray(point).applyMatrix4(stage.matrixWorld).toArray()
    const camera=aspect=>{
      const pose=take.getCamera(time,aspect)
      stage.updateWorldMatrix(true,false)
      return {...pose,eye:world(pose.eye),aim:world(pose.aim)}
    }
    group.userData.blockCamera=camera
    // Keep the depth reconstruction in the same local coordinates as the
    // fluid simulation, even when the duel is rotated or scaled as a layer.
    group.userData.attachMist=(renderer,quality)=>{
      if(!config.mist)return
      take.attachRenderer(renderer,quality)
      if(!take.atmosphere)return
      const local={matrixWorld:new T.Matrix4(),projectionMatrixInverse:null}
      return {apply(frame,lens){
        for(let parent=stage;parent;parent=parent.parent)if(!parent.visible)return frame
        local.matrixWorld.copy(stage.matrixWorld).invert().multiply(lens.matrixWorld)
        local.projectionMatrixInverse=lens.projectionMatrixInverse
        return take.atmosphere.apply(frame,local)
      }}
    }
    function update(seconds){
      time=clamp(seconds/ctx.duration,0,1)*take.duration
      // Combat samples world-space sockets. Solve them in the duel's own
      // coordinates so Creative layer transforms are applied exactly once.
      stage.matrixWorldAutoUpdate=false
      stage.matrixWorld.identity()
      try{
        for(const {actor,baseScale} of bodies)actor.scale.copy(baseScale)
        take.update(time)
        for(const {actor,baseScale,shadows} of bodies){
          baseScale.copy(actor.scale)
          actor.scale.multiplyScalar(p.bodyScale)
          // The dummy parks its hidden shadows at the previous contact.
          // Reset those inactive transforms to make a seek independent of history.
          for(const node of shadows)if(!node.visible){
            node.position.set(0,0,0)
            node.rotation.set(0,0,0)
            node.scale.setScalar(1)
          }
        }
        if(p.bodyScale!==1)for(const root of take.angel.roots){
          const feet=bodies[0].actor.position
          root.position.sub(feet).multiplyScalar(p.bodyScale).add(feet)
        }
      }finally{
        stage.matrixWorldAutoUpdate=true
        stage.matrixWorldNeedsUpdate=true
      }
      for(const light of take.getLights()){
        ctx.emitLight({...light,position:light.position.map(v=>v*p.sceneScale),distance:light.distance*p.sceneScale})
      }
      if(p.impactFx)ctx.emitPost(take.getPostFx())
    }
    update(0)
    return {take,update,dispose(){
      if(group.userData.blockCamera===camera)delete group.userData.blockCamera
      delete group.userData.attachMist
      take.dispose()
      stage.removeFromParent()
    }}
  }
})
