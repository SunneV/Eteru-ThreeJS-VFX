import {Group,Vector3} from 'three'
import {accentOf,dice} from '../effects/formKit/index.js'

// The parts of the authored forms inside a native block: one clock, one
// palette and one seed come from the block, the places from its GLSL.
export function formAccent(ctx,group,{spots,style=0,axis=[0,1,0],colors={},size=1,wild=1,duration=ctx.duration,palette=ctx.palette,salt=0}){
  const roll=dice(ctx.seed,salt)
  const recipe={colors:palette,duration,seed:ctx.seed,lod:ctx.lod,density:ctx.lodFactor,loop:false,turb:wild}
  const a=accentOf(group,recipe,{roll,size,path:1,direction:roll.sign(),pattern:roll.range(0,40)},{spots,style,axis,colors})
  a.uniforms.second={value:duration}
  return a
}

// A group whose floor lies at a world height, whatever the anchor of the
// effect does. Sparks of the kit bounce on y=0, so a hit up on a wall needs its
// own floor below it. `high` is the height of the hit above that floor.
export function floorFrame(ctx,ground){
  const frame=new Group(),at=new Vector3(),high={value:0}
  ctx.group.add(frame)
  return {frame,high,update(){
    ctx.group.getWorldPosition(at)
    high.value=Math.max(0,at.y-ground)
    frame.position.y=-high.value
  }}
}
