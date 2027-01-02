import {SphereGeometry} from 'three'
import {joinParts} from '../../core/geometry/joinParts.js'
import {limb,loft} from '../../core/formKit/solids.js'

// Keep the articulated parts indexed, including tiny details. One part tag
// lets the same mesh include rigid shell, hinged limbs and feelers.
export function model(detail){
  const parts=[],tags=[]
  const add=(tag,g)=>{parts.push(g);tags.push(tag)}
  function oval(tag,at,scale,tilt=0,turn=0,sides=detail.pick(15,11,7)){
    const sphere=new SphereGeometry(1,sides,Math.max(4,Math.round(sides*.76)))
    add(tag,sphere.scale(...scale as [number,number,number]).rotateZ(tilt).rotateY(turn).translate(...at as [number,number,number]))
  }
  function line(tag,points,radius,rows=detail.pick(10,7,4),sides=detail.pick(7,5,4)){
    add(tag,limb(points,{rows,sides,radius}))
  }
  function hull(tag,sections){
    add(tag,loft(sections,{sides:detail.pick(36,24,14)}).rotateY(Math.PI*.5))
  }
  return {add,oval,line,hull,finish:()=>joinParts(parts,tags)}
}
