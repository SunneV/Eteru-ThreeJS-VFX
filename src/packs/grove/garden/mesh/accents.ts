import {magnoliaCup} from '../families/broadleaf/tepals.js'
import {orchardFlower,orchardFruit} from '../families/broadleaf/orchard.js'
import {corolla,hasCorolla} from '../families/shrubs/florets.js'
import {clamp,ink,stream,surface,tangent,tau,vec} from './geometry.js'

function fruit(out,at,axis,r,aspect,rgb,kind,flex,lod,rig){
  const sides=kind===4?[21,16,10,7][lod]:[9,7,4,3][lod],rings=kind===4?[13,10,7,5][lod]:[6,5,3,2][lod],basis=tangent(axis)
  for(let i=0;i<=rings;i++){
    const t=i/rings
    const a=Math.PI*(t-.5),h=Math.sin(a)
    for(let j=0;j<=sides;j++){
      const u=j/sides,radial=basis.clone().applyAxisAngle(axis,tau*u)
      const normal=radial.clone().multiplyScalar(Math.cos(a)).addScaledVector(axis,h).normalize()
      const s=kind===4?(1-.47*Math.abs(h))*(1+.11*Math.cos(8*tau*u+2*h)):kind===1?1.06-.36*t:1+.045*Math.sin(tau*u*4)
      const p=at.clone().addScaledVector(axis,h*r*aspect).addScaledVector(radial,s*r*Math.cos(a))
      const id=out.point(p,normal,u,t,kind,0,flex,clamp(normal.y*.66),rgb,rig)
      if(i&&j)out.stitch(id,sides+1)
    }
  }
}

function blossom(out,at,axis,r,aspect,color,flex,lod,random,rig){
  const tall=aspect>1.10
  const petals=tall?8:5,levels=lod<2?3:2
  if(lod>=2){
    // Retain every bloom at distance, with one small fan of petals per cup.
    const n=lod===2?10:6
    const cross=tangent(axis)
    for(let i=0;i<=n;i++){
      const ray=cross.clone().applyAxisAngle(axis,i*tau/n)
      for(const outer of [0,1]){
        const spread=outer?(i%2?.83:1):.04
        const p=at.clone().addScaledVector(ray,spread*r).addScaledVector(axis,outer*r*(tall?.9:.29))
        const k=out.point(p,axis,i/n,outer,2,.11*outer-.08,flex,.16,color,rig)
        if(outer&&i)out.stitch(k,2)
      }
    }
    return
  }
  const start=tangent(axis).applyAxisAngle(axis,random()*tau)
  for(let i=0;i<petals;i++){
    const a=i*2.39996323+.1*random()
    const radial=start.clone().applyAxisAngle(axis,a),side=axis.clone().cross(radial)
    const lean=tall?.75+i*.031:.22+.18*random()
    const len=r*(.86+.25*random())
    const tone=random()*.10-.07
    for(let j=0;j<=levels;j++){
      const t=j/levels
      const center=at.clone().addScaledVector(radial,len*t*(tall?.72:1))
        .addScaledVector(axis,len*(lean*t*t*aspect+(tall?t*.33:.05)))
      const breadth=len*(.14+.49*Math.sin(2.6*t))
      for(const d of [-1,0,1]){
        const norm=axis.clone().addScaledVector(radial,-lean*t).addScaledVector(side,-d*.43).normalize()
        const p=center.clone().addScaledVector(side,breadth*d).addScaledVector(axis,d*d*breadth*.35)
        const id=out.point(p,norm,(1+d)/2,t,2,tone+.21*t-.12,flex,.16,color,rig)
        if(j&&d>-1)out.stitch(id,3)
      }
    }
  }
  fruit(out,at.clone().addScaledVector(axis,.18*r),axis,r*.22,.91,[1,.69,.19],3,flex,3,rig)
}

export function accentGeometry(plant,lod){
  const {accents,stream:seed}=plant
  const out=surface()
  for(const [i,a] of accents.entries()){
    const {at,radius,axis=[0,1,0],aspect=1,form,color,weight:flex}=a
    const v=vec(axis).normalize(),center=vec(at),rgb=ink(color??'#e3aa5e')
    if(a.style==='magnolia')magnoliaCup(out,center,v,a,rgb,lod,stream(seed,i))
    else if(a.style==='sakura'||a.style==='lime')orchardFlower(out,center,v,a,rgb,lod,stream(seed,i))
    else if(a.style==='apple'||a.style==='pear'||a.style==='plum')orchardFruit(out,center,v,a,rgb,lod,stream(seed,i))
    else if(hasCorolla(a,plant))corolla(out,center,v,a,rgb,lod,stream(seed,i),plant.key)
    else if(form==='flower')blossom(out,center,v,radius,aspect,rgb,flex,lod,stream(seed,i),a.rig)
    else fruit(out,center,v,radius,aspect,rgb,form==='heart'?4:form==='cone'?1:0,flex,lod,a.rig)
  }
  return out.build()
}
