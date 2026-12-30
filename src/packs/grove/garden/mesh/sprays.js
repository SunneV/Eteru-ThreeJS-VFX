import {raceme} from '../families/shrubs/raceme.js'
import {leafyStems} from '../families/shrubs/blades.js'
import {branchSpray} from '../families/broadleaf/blades.js'
import {rigAt} from '../structure/load.js'
import {pendant} from './pendants.js'
import {weightAt} from '../structure/joints.js'
import {clamp,ink,samplePath,stream,surface,up,vec} from './geometry.js'
import {blade,fan} from './fans.js'

// Tissue, angle from the stem, breadth of the leaflet and arc under gravity.
const profiles={
  needle:[1,.34,.16,.08], scale:[1,.46,.24,.046],
  trail:[2,.61,.104,.23], vine:[0,.51,.25,.11],
  leaf:[0,.49,.28,.09], lance:[2,.56,.14,.12],
  feather:[3,.43,.064,.30], bloom:[5,.28,.29,.12]
}

function paired({out,rgb,random,lod,s,density,share}){
  const {path,side,form='leaf',style,flex=.88,width,shade=0}=s
  const palm=form==='feather',light=style==='larch'||style==='weepingLarch'
  const trailing=form==='trail'||form==='vine'||style==='weepingLarch'
  const [kind,pitch,breadth,sag]=profiles[form]
  const n=Math.max(lod>1?3:4,Math.round((s.count??13)*share*(.78+.22*density)))
  // A compound pinna on a flowering tree is much shorter than a palm
  // frond. Spend its vertices on the number of leaflets, not extra bends.
  // A distant pinna represents several neighbours. Keep their projected
  // area even when the profile has fewer bends and no centre seam.
  const breadthGain=palm?[1,1.26,2.18,2.42][lod]:1
  const keel=palm&&s.length>=1.6&&lod<2
  const edges=keel?[-1,0,1]:[-1,1]
  const sections=palm?(s.length<1.6?[3,2,1,1]:[5,4,2,1])[lod]:lod>1?1:2
  const guide=samplePath(path,n,side)
  const length=vec(path[0]).distanceTo(vec(path.at(-1)))
  const step=Math.min(width*.55,length/Math.max(4,s.count??13))
  const scatter=.26+random()*.32
  for(const {at,axis,t,cross,face} of guide){
    const stem=width*(palm?.022:.032)*(1-t*.87)
    for(const dir of [-1,1]){
      const root=at.clone().addScaledVector(cross,stem*dir)
      const id=out.point(root,face,(dir+1)*.5,t,0,shade-.10,weightAt(s,t),.36,rgb,rigAt(s,t))
      if(dir===1&&t)out.stitch(id,2)
    }
  }
  for(const {at,axis,t,cross,face} of guide){
    if(t===0)continue
    const lift=face.y>0?1:-1
    const shape=kind===5?1-t*.88:palm?Math.sin((.12+.87*t)*Math.PI)**.54:
      (.6+.39*Math.sin(3.4*t))*(1-.64*t**4)
    for(const sign of [-1,1]){
      const offset=step*(random()*.56-.34)-Math.min(step*.8,length*.09)
      const turn=pitch+random()*.19+(palm?.41*t:.25*t*t)
      const half=width*(.39+.175*random())*shape
      const curl=(random()-.42)*scatter*(trailing?1.5:1)
      const reach=half*(trailing?.79:1),along=turn*width*shape+step*.74
      const rise=(style==='spruce'?sag+.19:sag)*shape
      const size=Math.max(step*(palm?.48:.73),width*breadth*(.78+.37*random())*shape)
      const normal=face.clone().multiplyScalar(lift).addScaledVector(cross,-sign*curl)
        .addScaledVector(axis,random()*.6-.28).normalize()
      const pigment=shade+(random()-.5)*.27+.16*t-(light?.049:.058)
      const rake=kind===1?.37:palm?.51:.23
      for(let j=0;j<=sections;j++){
        const u=j/sections
        const belly=sections===1?.71:Math.sin(Math.PI*u)**.7
        const tip=kind===1?.22:.07
        const radius=breadthGain*size*(belly*(1-tip)+tip)*(light?.67:1)
        const center=at.clone().addScaledVector(axis,along*u+offset)
          .addScaledVector(cross,sign*reach*u)
          .addScaledVector(face,curl*width*shape*u)
          .addScaledVector(up,-rise*width*u*u)
        const turnNormal=normal.clone().addScaledVector(cross,sign*rise*u*.91)
          .addScaledVector(axis,rake*(u-.63)).normalize()
        for(const edge of edges){
          const p=center.clone().addScaledVector(axis,radius*edge)
            .addScaledVector(cross,-sign*edge*radius*(trailing?.84:.40))
          // Long pinnae fold to a keel. A short leaf rolls about its midrib
          // to catch the light even when the spray is close to edge-on.
          const fold=keel?.37:kind===1?.19:.14
          p.addScaledVector(turnNormal,radius*((1-Math.abs(edge))*fold+edge*curl*(.43+.64*u)))
          const norm=turnNormal.clone().addScaledVector(axis,edge*fold)
            .addScaledVector(cross,-sign*edge*fold*.43).normalize()
          const load=clamp(.19+norm.y*.64+(kind===1?.14:0))*(trailing?.52:1)
          const id=out.point(p,norm,(edge+1)*.5,u,kind,pigment+u*.142-.043,
            weightAt(s,t)+flex*u*.37,load,rgb,rigAt(s,t))
          if(edge>-1&&j)out.stitch(id,edges.length)
        }
      }
    }
  }
}

export function sprayGeometry(plant,lod,density){
  const out=surface()
  const leaves=plant.sprays.reduce((n,s)=>n+(s.count??13),0)
  const capacity=Math.min(1,159/Math.max(1,plant.sprays.length),2910/Math.max(1,leaves))
  const share=[1,.73,.39,.27][lod]*capacity
  const fullness=.78+.22*density
  for(const [i,s] of plant.sprays.entries()){
    const hanging=s.form==='trail'||s.form==='vine'||s.style==='weepingLarch'
    const make=s.raceme?raceme:s.blade?leafyStems:s.botany?branchSpray:
      hanging?pendant:s.form==='fan'?fan:s.form==='blade'||s.form==='strap'?blade:paired
    make({out,s,rgb:ink(s.color),random:stream(plant.streams.shape,i),lod,density,share,fullness:fullness*capacity,refined:plant.refined})
  }
  return out.build()
}
