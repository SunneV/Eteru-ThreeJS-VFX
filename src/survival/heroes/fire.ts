import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

const solar=[new T.Color(1.13,.047,.006),new T.Color(1.8,.59,.028),new T.Color(2.2,1.58,.42)]
const dusk=[new T.Color(.152,.01,.59),new T.Color(.85,.021,1.65),new T.Color(1.2,1.56,2.52)]
export const ember=[new T.Color(.94,.018,.004),new T.Color(2.18,.23,.004),new T.Color(2.3,.97,.16)]
const forge=[new T.Color(.62,.016,.005),new T.Color(1.62,.13,.004),new T.Color(2.32,.56,.018)]

export function fireMaterial(colors=solar,stretch=.098){
  return fxMaterial({
    side:T.DoubleSide,
    uniforms:{uTime:{value:0},uPower:{value:0},uStretch:{value:stretch},
      uTip:{value:colors[0]},uFlame:{value:colors[1]},uHeart:{value:colors[2]}},
    vertex:`
      uniform float uTime,uPower,uStretch;
      varying vec3 vFire;
      void main(){
        float t=position.y+.5;
        float seed=instanceColor.r;
        float f=t*8.6-uTime*(6.9+seed*3.)+seed*31.;
        vec3 p=position;
        p.y=t*(1.+.055*sin(f)+uStretch*uPower*t);
        p.x*=.8+.28*sin(f*.81);
        p.x+=t*t*(.49*sin(f*.87)+.27*sin(f*1.67));
        p.z+=.48*t*t*cos(f);
        vFire=vec3(t,seed,abs(position.x)+.18*sin(f*2.7));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragment:`
      uniform vec3 uTip,uFlame,uHeart;
      uniform float uTime,uPower;
      varying vec3 vFire;
      void main(){
        float t=vFire.x;
        float heat=1.-t+.13*sin(t*9.-uTime*7.+vFire.y*26.)+.16*vFire.z;
        vec3 fire=mix(uTip,uFlame,smoothstep(.15,.55,heat));
        fire=mix(fire,uHeart,smoothstep(.48,.89,heat));
        gl_FragColor=vec4(fire*(.66+.23*vFire.y+.54*uPower),1.);
      }`
  })
}

// Bake full and half-detail placements alternately along the same edge.
// After construction the CPU only changes the phase and instance count.
export function weaponFlame({id,outfit,rig,bladeEdge}){
  const witch=id==='witch',titan=id==='titan'
  const parent=id==='mage'?rig.sockets.staff_orb:rig.group.getObjectByName('weapon_'+outfit.weapon)
  const n=witch?26:18
  const fire=fireMaterial(witch?dusk:titan?forge:ember,witch?.73:.51)
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(.013,1,1,6,9,true),fire,n)
  mesh.name=id+'_weapon_flame'
  mesh.frustumCulled=false
  const pose=new T.Object3D(),axis=new T.Vector3(0,1,0),tip=new T.Vector3(),color=new T.Color()
  for(let i=0;i<n;i++){
    const u=((i*2+(i>=n/2?1:0))%n+.5)/n
    const seed=(i*.382+.2)%1
    let size=.031
    if(witch){
      bladeEdge.getPointAt(u,pose.position)
      const length=(.133+.114*seed)*(.68+.74*Math.sin(u*Math.PI))
      pose.position.y=(i%2?1:-1)*.021
      tip.set(.076+u*length,(i%2?1:-1)*.079,length)
      size=.033+.013*seed
    }else if(titan){
      const a=i*2.39
      pose.position.set(i%2?.334:-.334,.16*Math.cos(a),1.01+.201*Math.sin(a))
      tip.set((i%2?1:-1)*(.043+.046*seed),.051*Math.cos(a),.22*seed+.053)
      size=.029+.019*seed
    }else{
      const a=u*Math.PI*2
      pose.position.set(.103*Math.cos(a),.104*Math.sin(a),.053*seed)
      tip.set(.049*Math.cos(a),.052*Math.sin(a),.09+.149*seed)
    }
    const length=tip.length()
    pose.quaternion.setFromUnitVectors(axis,tip.normalize())
    pose.scale.set(size,length,size)
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    mesh.setColorAt(i,color.setRGB(seed,0,0))
  }
  parent.add(mesh)
  return (time,flare,air,lod)=>{
    mesh.visible=!air
    mesh.count=lod===0?n/2:n
    fire.uniforms.uTime.value=time
    fire.uniforms.uPower.value=flare
  }
}
