import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {instancedPlane} from '../core/geometry/instanced.js'
import {smooth} from '../combat/plan.js'

const forward=new T.Vector3(0,0,1)

export function contactFrame(receiver,event,point,orientation){
  const {opponent,field,plate,wall}=receiver
  if(field){
    point.copy(event.end)
    orientation.setFromUnitVectors(forward,point.clone().sub(field.center).normalize())
  }else if(plate){
    plate.getWorldQuaternion(orientation)
    plate.localToWorld(point.set(0,.04,.13))
  }else if(wall){
    point.copy(wall.root.position)
    orientation.copy(wall.root.quaternion)
  }else{
    point.copy(opponent.ward)
    orientation.setFromUnitVectors(forward,opponent.front)
  }
}

// The shield may be lowered and raised again between blows. Measure the cut
// in the shield's own frame at contact, then replay it in the current pose.
export function receivers(plan,cast,physical=false){
  const result=[],local=new T.Vector3(),inverse=new T.Quaternion()
  function collect(opponent,hits,field=null){
    if(!hits.length)return
    const hand=hits[0].defense==='guard'
    const plate=hand?opponent.rig.group.getObjectByName('weapon_shield'):null
    if(hand&&!plate)return
    const wall=hits[0].barrier?opponent.reactionPanel:null
    const radius=wall?.radius??(hand?.43:1.2)
    const receiver={opponent,field,plate,wall,radius,hits:[]}
    for(const event of hits){
      cast.update(event.contact)
      const point=new T.Vector3(),rotation=new T.Quaternion()
      if(wall){
        // The block's world transform is updated only during rendering.
        point.copy(opponent.ward)
        rotation.setFromUnitVectors(forward,opponent.front)
      }else contactFrame(receiver,event,point,rotation)
      const uv=local.copy(event.end).sub(point).applyQuaternion(inverse.copy(rotation).invert())
      const broken=!!(event.barrier?.breaks||event.groupWard?.breaks)
      receiver.hits.push({event,point,rotation,uv:new T.Vector2(uv.x,uv.y),broken})
    }
    result.push(receiver)
  }
  for(const o of cast.opponents){
    const wards=[],guards=[]
    for(const hit of o.events){
      if(hit.groupWard)continue
      if(hit.defense==='ward')wards.push(hit)
      else if(physical&&hit.defense==='guard')guards.push(hit)
    }
    collect(o,wards)
    if(physical)collect(o,guards)
  }
  if(plan.groupWard){
    const hits=plan.events.filter(e=>e.groupWard?.primary).sort((a,b)=>a.contact-b.contact||a.id-b.id)
    collect(null,hits,plan.groupWard)
  }
  if(result.length)cast.update(0)
  return result
}

export function followSurface(receiver,hit,t,mesh){
  const {event,broken}=hit,{opponent,field,wall,plate}=receiver
  const age=t-event.contact
  if(field||broken){
    mesh.position.copy(hit.point)
    mesh.quaternion.copy(hit.rotation)
  }else contactFrame(receiver,event,mesh.position,mesh.quaternion)
  if(broken)return 1-smooth((age-event.hold)/.095)
  if(field||plate)return 1
  if(wall)return Number(wall.root.visible&&wall.panel.visible)
  return opponent.defending?opponent.guardWeight:0
}

// Shared receiver projection. Independent tile quads preserve gaps in the
// thirteen-panel wall. The dome uses the sphere itself as the receiving plane.
export function surfaceMesh(group,receiver,name,uniforms,fragment,compact){
  const {wall,field,radius,plate,solo}=receiver
  const cells=wall?.panel.geometry.attributes.aCentre?wall.panel.geometry.attributes:null
  const segments=field?(compact?7:16):1
  const geometry=cells?instancedPlane({count:cells.aCentre.count,attributes:{
    aCentre:cells.aCentre,aContact:cells.aContact
  }}):new T.PlaneGeometry(2,2,segments,segments)
  const span=cells?wall.panel.material.uniforms.uCell.value:radius
  const material=fxMaterial({
    uniforms:{...uniforms,span:{value:span},sphere:{value:field?.radius??0}},
    side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    vertex:`
      uniform float span,sphere;
      varying vec2 coord,patchXY;
      varying float height;
      ${cells?'attribute vec2 aCentre;attribute vec3 aContact;':''}
      void main(){
        patchXY=position.xy;
        coord=patchXY*span;
        float z=.012;
        ${cells?'coord+=aCentre;z=span*(.031-.065*aContact.z);':''}
        vec3 p=vec3(coord,z);
        if(sphere>0.)p=normalize(vec3(coord,sphere))*(sphere+.018)-vec3(0.,0.,sphere);
        height=(modelMatrix*vec4(p,1.)).y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    fragment:`
      uniform float span;
      varying vec2 coord,patchXY;
      varying float height;
      ${fragment}
      void main(){
        vec2 a=abs(patchXY);
        ${cells?'if(max(a.x,dot(a,vec2(.5,.866025)))>.84)discard;':''}
        ${plate?'if(patchXY.y>.78||patchXY.y<-.86||a.x>.64-.54*pow(max(0.,.26-patchXY.y),2.))discard;':''}
        ${!cells&&!plate&&!solo?'if(length(a)>1.||height<.01)discard;':''}
        gl_FragColor=shade(coord);
      }
    `
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.renderOrder=10
  mesh.frustumCulled=false
  group.add(mesh)
  return mesh
}
