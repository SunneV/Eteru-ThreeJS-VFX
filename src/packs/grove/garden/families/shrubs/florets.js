import {tangent,tau} from '../../mesh/geometry.js'

// Lobes, breadth, tube, cup depth, rim curl, anthers. Each small corolla
// is carried by a real stem. The throat belongs to the same moving mesh.
const profiles={
  wildRose:[5,.71,.04,.48,.19,11],hydrangea:[4,.61,.04,.26,.09,0],
  azalea:[5,.59,.63,.36,.25,5],lilac:[4,.46,.39,.28,.18,0],
  forsythia:[4,.34,.23,.48,.25,0],spirea:[5,.47,.12,.27,.11,0],
  lavender:[5,.31,.52,.33,.15,0],heather:[4,.43,.69,.41,.13,0],
  ninebark:[5,.51,.08,.23,.16,0],ledgeCherry:[5,.58,.04,.36,.19,5]
}
const pollen=[1,.72,.16],ochre=[.85,.37,.036],gold=[1,.87,.41],sepal=[.25,.44,.17]
const lime=[.81,.87,.38]
export const hasCorolla=(a,p)=>a.form==='flower'&&p.refined&&Object.hasOwn(profiles,p.key)

function throat(out,center,axis,cross,a,key,lod,stamens,tube){
  const {radius:r,weight:w,rig}=a
  const n=stamens&&lod===0?stamens:5
  const height=tube+.21
  const tint=key==='hydrangea'||key==='lilac'?lime:gold
  const middle=center.clone().addScaledVector(axis,height*r)
  const hub=out.point(middle,axis,.5,.5,3,.04,w,.08,tint,rig)
  for(let i=0;i<n;i++){
    const radial=cross.clone().applyAxisAngle(axis,i*tau/n)
    const p=center.clone().addScaledVector(axis,r*(tube+.055)).addScaledVector(radial,r*(stamens?.245:.17))
    const norm=axis.clone().addScaledVector(radial,.78).normalize()
    const rim=out.point(p,norm,i/n,.2,3,-.08,w,.07,stamens?ochre:tint,rig)
    out.triangle(hub,rim,hub+1+(i+1)%n)
  }
  if(!stamens||lod>0)return
  for(let i=0;i<n;i++){
    const radial=cross.clone().applyAxisAngle(axis,(i+.33)*tau/n)
    const skew=axis.clone().cross(radial)
    const t=.5+.5*Math.sin(2.4*i)
    const reach=key==='azalea'?.63:.26
    const base=middle.clone().addScaledVector(axis,-r*.094).addScaledVector(radial,.135*r)
    const tip=middle.clone().addScaledVector(axis,r*reach*(.62+.51*t)).addScaledVector(radial,(.119+.11*t)*r)
    const pin=out.point(base,radial,.5,0,3,-.02,w,.05,ochre,rig)
    for(const dir of [-1,1]){
      const p=tip.clone().addScaledVector(skew,dir*.045*r)
      out.point(p,axis,(dir+1)*.5,.87,3,.14,w,.08,pollen,rig)
    }
    out.point(tip.addScaledVector(axis,.066*r),axis,.5,1,3,.09,w,.08,gold,rig)
    out.triangle(pin,pin+1,pin+2)
    out.triangle(pin+2,pin+1,pin+3)
  }
}

// The angle around a flower is independent of the stem's tangent frame.
// Alternate the lip height so petals overlap without coplanar shimmer.
export function corolla(out,at,axis,a,rgb,lod,random,key){
  const [petals,breadth,tube,cup,curl,stamens]=profiles[key]
  const {radius:r,weight:w,rig}=a
  const side=tangent(axis).applyAxisAngle(axis,random()*tau)
  const rose=key==='wildRose',bell=key==='heather'
  if(lod>=2){
    // Retain a cupped silhouette around the throat at a distance.
    const n=lod===2?petals*2:petals
    const base=out.point(at,axis,.5,0,2,-.18,w,.14,rgb,rig)
    for(let i=0;i<n;i++){
      const outward=side.clone().applyAxisAngle(axis,tau*i/n)
      const span=i%2||lod===3?1.06:.71
      const p=at.clone().addScaledVector(outward,span*r).addScaledVector(axis,r*(tube+cup*.78))
      out.point(p,axis.clone().addScaledVector(outward,-.41).normalize(),i/n,1,2,.08,w,.22,rgb,rig)
      out.triangle(base,base+i+1,base+1+(i+1)%n)
    }
    return
  }
  const fine=rose&&lod===0
  const across=fine?4:2,rows=fine?5:lod===0?3:2
  for(let i=0;i<petals;i++){
    const radial=side.clone().applyAxisAngle(axis,tau*i/petals+(random()-.5)*.11)
    const tangent=axis.clone().cross(radial)
    const rise=cup*(.83+.32*random())
    const offset=random()*.10
    for(let j=0;j<=rows;j++){
      const t=j/rows
      const spread=breadth*(.11+.96*Math.sin(t*2.39)**.89)
      const shoulder=curl*Math.sin(2.94*t)
      const h=tube*(1-(1-t)**3)+rise*t**1.4+shoulder+offset*t
      const span=bell?.72*Math.sin(t*2.56):tube>.25?t*(.52+.48*t):t
      for(let k=0;k<=across;k++){
        const d=2*k/across-1,fold=d*d,notch=fine?.071*Math.cos(tau*d)*t**5:0
        const reach=.029+span-.042*fold*t**3-.33*notch
        const lip=.105*fold*t+curl*.58*d*t-(rose?.195:.09)*t**4
        const p=at.clone().addScaledVector(radial,reach*r).addScaledVector(tangent,d*spread*r)
          .addScaledVector(axis,(h+lip)*r)
        const normal=axis.clone().addScaledVector(tangent,-.53*d).addScaledVector(radial,
          .38*t-.46-.61*shoulder-tube*2.1*(1-t)).normalize()
        const id=out.point(p,normal,k/across,t,rose?6:5,t*.32-.21+.057*d,w,.11+.27*t,rgb,rig)
        if(k&&j)out.stitch(id,across+1)
      }
    }
    if(fine){
      const base=out.point(at,radial,.5,0,0,-.15,w,0,sepal,rig)
      for(const d of [-1,1]){
        const end=at.clone().addScaledVector(radial,r*.54).addScaledVector(tangent,r*(d*.13+.11)).addScaledVector(axis,r*.218)
        out.point(end,radial,(d+1)*.5,1,0,-.03,w,.05,sepal,rig)
      }
      out.triangle(base,base+1,base+2)
    }
  }
  throat(out,at,axis,side,a,key,lod,stamens,tube)
}
