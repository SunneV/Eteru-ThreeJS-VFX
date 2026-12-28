import * as T from 'three'
import {smooth,stream} from '../../plan.js'
import {uploadPrefix} from '../../uploads.js'
import {waterWeight} from '../../../reactions/shoreMask.js'

// Stones: some fly with the body, the others are the floor it broke. The
// water of a coast gives no stones.
export function createFragments(group,colors,skin,compact){
  const look={ice:['#7fb4d6',.35,.2],light:['#7d6335',.5,.5],lunar:['#6f7295',.8,.1]}[skin]??['#42343b',1,0]
  const mesh=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({
    color:look[0],roughness:look[1],metalness:look[2],emissive:colors[1],emissiveIntensity:.075,flatShading:true
  }),compact?32:96)
  mesh.name='Meteor fragments'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(mesh)
  const side=new T.Vector3(),cross=new T.Vector3(),dir=new T.Vector3(),chip=new T.Object3D()
  return function update(t,e,position,axis,radius,grow,shore){
    const age=t-e.strike,random=stream(e.seed,900),phase=stream(e.seed,531)()*Math.PI*2
    side.set(axis.y,-axis.x,0).normalize()
    cross.crossVectors(axis,side)
    mesh.count=0
    for(let i=0;i<mesh.instanceMatrix.count;i++){
      const x=random(),a=i*2.39996+phase,speed=.62+random()*.92,size=radius*(.046+x*x*.15)
      if(age<0){
        if(grow<=.003||i>=32)break
        dir.copy(side).multiplyScalar(Math.cos(a+t*.94)).addScaledVector(cross,Math.sin(a+t*.94))
        chip.position.copy(position).addScaledVector(dir,radius*(1.16+.86*x)).addScaledVector(axis,radius*speed*x*3.1)
        chip.scale.setScalar(size*.64*grow)
      }else{
        const q=age-x*.078,rise=(4.5+7.82*x)*q-9.81*q*q
        if(q<0||rise<0)continue
        dir.set(Math.cos(a),0,Math.sin(a))
        const bank=shore===undefined?1:1-waterWeight(.77*dir.x,.77*dir.z,shore)
        if(bank<.01)continue
        chip.position.copy(e.landing).addScaledVector(dir,radius*(.48+speed*(1-Math.exp(-q*2.4))*3.44))
        chip.position.y+=size+rise
        chip.scale.setScalar(size*(1-smooth(age/1.76))*bank)
      }
      chip.scale.x*=.67
      chip.scale.z*=1.24
      chip.rotation.set(a+t*x*6,t*speed*4,a)
      chip.updateMatrix()
      mesh.setMatrixAt(mesh.count++,chip.matrix)
    }
    mesh.visible=mesh.count>0
    uploadPrefix(mesh.instanceMatrix,mesh.count)
  }
}
