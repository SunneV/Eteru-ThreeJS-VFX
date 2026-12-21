import * as T from 'three'
import {instancedFromOwned} from '../../core/geometry/index.js'
import {fxMaterial} from '../../core/material.js'
import {mantle,trail,flash} from '../../packs/bolide/shaders.js'

// Bolide exposes nine body uniforms. Order the instances by detail so a
// shorter buffer prefix still draws every landing on a low-end device.
const capacity=9
export {capacity as BOLIDE_CAPACITY}
const cell=value=>({value})
const vectors=()=>cell(Array.from({length:capacity},()=>new T.Vector4()))
export function bolideLayer(parent,uniforms,pass,base,key,rows,components){
  const values=[]
  for(let row=0;row<rows;row++){
    for(let i=0;i<capacity;i++)values.push(i,...components(row))
  }
  const geo=instancedFromOwned(base,capacity*rows,{[key]:[values,values.length/(capacity*rows)]})
  const mat=fxMaterial({
    uniforms,vertex:pass.vertex,fragment:pass.fragment,chunks:['sat','rot','hash21_a'],
    transparent:true,depthTest:pass!==flash,depthWrite:pass.write,side:pass.write?T.FrontSide:T.DoubleSide,
    forceSinglePass:true,blending:pass.add?T.AdditiveBlending:T.NormalBlending
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.name=pass.label
  mesh.renderOrder=pass.order
  parent.add(mesh)
  return (visible,n=rows,count=capacity)=>{
    mesh.visible=visible&&n>0&&count>0
    geo.instanceCount=n?capacity*(n-1)+count:0
  }
}

export function bolideFlight(parent,colors,compact=false){
  const u={heads:vectors(),roots:vectors(),tails:vectors(),clock:cell(0),phase:cell(0),
    seed:cell(0),heat:cell(0),kind:cell(0),look:cell(0),detail:cell(0),
    ink:cell(colors[1]),gold:cell(colors[2]),white:cell(colors[3]),wind:cell(new T.Vector2())}
  const body=()=>[]
  const rock=bolideLayer(parent,u,mantle,new T.IcosahedronGeometry(1,compact?3:6),'body',1,body)
  const sheet=new T.PlaneGeometry(1,1,compact?14:22,compact?5:7)
  const sheets=bolideLayer(parent,u,trail,sheet,'form',compact?5:10,i=>[i<3?i:i+5])
  const glow=bolideLayer(parent,u,flash,new T.PlaneGeometry(.47,.47),'body',1,body)
  function draw(flying,lit,lod,count=capacity){
    u.detail.value=+(lod===2)
    rock(flying,1,count)
    sheets(flying,compact?1+lod*2:2+lod*4,count)
    glow(lit,1,count)
  }
  return {u,draw}
}
