import * as T from 'three'
import {createDome} from './dome.js'
import {slagBall,soot} from './fire.js'
import {hitUniforms} from './hits.js'
import {createPlume} from './plume.js'
import {createRubble} from './rubble.js'

// One big blow for an effect that has a single one, made of the matter that the
// fights use: a ball of the sun that stands for a moment and tears open, the
// black cloud that rolls out of it with fire in its folds, and rock that flies
// in front of the light. What is big moves slowly: it breaks out at once, then
// its time runs at `pace`. `tones`: {shade,body,edge,core,accent}, colours that may change later.
const nature={dome:{...slagBall,black:true},plume:{...soot,puffs:9,late:.72,char:4.4,cool:2},rubble:{count:120}},wait=.13,life=1.7
// `matter` changes the parts, `dome:false` leaves out the ball. `hold`: seconds in
// which something still feeds the ball: it grows and goes off at the end.
// `matter.wait`: when the cloud comes out, below zero while the ball still stands.
export function createBlast(group,{tones,compact=false,reach=7,pace=.6,seed=1,matter={} as {dome?:object|false,plume?:object|false,rubble?:object|false,wait?:number},skin='fire',hold=0}){
  const n={dome:matter.dome??nature.dome,plume:{...nature.plume,...matter.plume},rubble:{...nature.rubble,...matter.rubble}},before=n.dome?matter.wait??wait:0
  const root=new T.Group(),place=new T.Vector3(),uniforms=hitUniforms(),slots={uniforms,count:1}
  root.name='Blast'
  group.add(root)
  createRubble(root,slots,tones,compact,n,skin)
  if(matter.plume!==false)createPlume(root,slots,tones,compact,n,before)
  if(n.dome)createDome(root,slots,tones,compact,n,{type:'orb',power:'ultimate'})
  const clock=age=>age*pace+(1-pace)*.32*(1-Math.exp(-age/.32)),fed=hold?clock(hold):0
  // `age` in seconds since the blow, `at` its place in the space of the group.
  return (age,at)=>{
    const t=clock(age)
    root.visible=age>=0&&t<life+fed
    if(!root.visible)return
    root.updateWorldMatrix(true,false)
    place.copy(at).applyMatrix4(root.matrixWorld)
    uniforms.uPoint.value[0].set(place.x,place.y+.6,place.z,t)
    uniforms.uAxis.value[0].set(0,0,0,reach*root.matrixWorld.getMaxScaleOnAxis())
    uniforms.uCast.value[0].set(0,seed,1-t/(life+fed),fed)
  }
}
