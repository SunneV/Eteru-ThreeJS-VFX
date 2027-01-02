import {Vector3} from 'three'
import {spark} from '../particles.js'

// Three-sample flares share a buffer with long strokes. Treating the whole
// field as a ribbon stretches one bright pixel into a glowing square.
export function markFlares(strips,g,material){
  const {attrs,modes}=g.attributes,u=material.uniforms
  if(!attrs||!modes||!u.mid?.value?.isColor||!u.tip?.value?.isColor||
    !material.vertexShader.includes('attrs.w==4.')||!material.fragmentShader.includes('skin<4.5'))return
  const flares=new Map()
  let start=0
  for(const end of strips.ends){
    if(end-start===3&&attrs.getW(3*start)===4)flares.set(start,modes.getY(3*start)===9)
    start=end
  }
  if(flares.size)strips.flares=flares
}

const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1),new Vector3(.66,.62,.44).normalize()]
function star(){
  const points=[],indices=[],v=new Vector3()
  for(const [j,axis] of axes.entries()){
    const x=new Vector3().crossVectors(axis,axes[(j+1)%3]).normalize()
    const z=new Vector3().crossVectors(x,axis)
    const start=points.length
    for(const i of spark.indices)indices.push(start+i)
    for(const [i,[a,b,c]] of spark.vertices.entries()){
      v.copy(axis).multiplyScalar(b*(j<2?1.39:.88))
        .addScaledVector(x,a*.14).addScaledVector(z,c*.18)
      points.push([v.x,v.y,v.z,i===0||i===2?0:.53])
    }
  }
  return {points,indices}
}

function halo(){
  const points=[],indices=[]
  for(let i=0;i<16;i++){
    const angle=Math.PI*i/8
    for(const [r,z,light] of [[.85,-.022,.04],[.89,.025,.78],[.95,-.022,.035]]){
      const a=points.length,b=i*3+(a+1)%3
      points.push([Math.cos(angle)*r,Math.sin(angle)*r,z,light])
      indices.push(a,b,(a+3)%48,(a+3)%48,b,(b+3)%48)
    }
  }
  return {points,indices}
}

const flash=star(),ring=halo()
export const flareShape=loop=>loop?ring:flash

export function emitFlares(a,base,rows,positions,rgba,out,alloy){
  const {colors,world,material}=a
  const {mid,tip}=material.uniforms
  for(const {start,first,shape} of rows){
    const c=base+12*start+16
    if(!world[c+3]||!colors[c+3])continue
    const radius=Math.hypot(world[c+4]-world[c],world[c+5]-world[c+1],world[c+6]-world[c+2])
    if(!(radius>0&&Number.isFinite(radius)))continue
    let i=first+out
    for(const [x,y,z,light] of shape.points){
      positions[3*i]=world[c]+x*radius
      positions[3*i+1]=world[c+1]+y*radius
      positions[3*i+2]=world[c+2]+z*radius
      alloy(mid.value,tip.value,light,light*colors[c+3],rgba,4*i++)
    }
  }
}
