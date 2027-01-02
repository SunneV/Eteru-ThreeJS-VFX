import {clamp,ink,tangent,tau} from '../../mesh/geometry.js'

const shell=ink('#ffe1da'),throat=ink('#962747'),bract=ink('#798645')
const pollen=ink('#f4ac52'),pistil=ink('#dbc17e')
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

function profile({bud,open,aspect},green,outer,length,spread){
  if(green)return bud?[.97,.69,.43]:[.34,.49,.21]
  if(bud)return [aspect,0,.92]
  const height=length*aspect*(1.09-outer**2*(.115+.21*open))
  const reach=spread*(.43+.34*outer+open*(.21+.19*outer))
  const breadth=spread*(.43+.16*outer+.045*open)
  return [height,reach,breadth]
}

// Each whorl of three tepals grows from the same receptacle. A petal is
// curved across its width as well as along the stem. The outer whorl rolls
// back first, while the inner three still cup the centre.
function tepal(cup,angle,rank,green){
  const {out,at,axis,cross,r,rgb,random,lod,bud,open,weight,rig}=cup
  const outer=1-rank*.5
  const radius=cross.clone().applyAxisAngle(axis,angle)
  const side=axis.clone().cross(radius)
  const roll=random()-.5,twist=random()-.5
  const [height,reach,breadth]=profile(cup,green,outer,.91+.16*random(),.92+.15*random())
  const rows=green?4:[6,5,3,3][lod],cols=green||lod>0?3:bud?5:7
  for(let i=0;i<rows;i++){
    const t=i/(rows-1)
    const width=breadth*(.062+.94*Math.sin(green||bud?Math.PI*t:2.43*t**.84))
    for(let j=0;j<cols;j++){
      const u=j/(cols-1),arc=Math.PI*(u-.5)
      const d=green||bud?2*u-1:Math.sin(arc)
      // Roll the shoulders down from the rounded lip and pinch the foot.
      const lip=.237*(1-Math.cos(arc))+.107*d*twist+.018*Math.sin(d*4+roll*5)
      const v=t-(green||bud?0:lip)*t**3
      const curve=bud?.67*Math.sin(Math.PI*v**.89):reach*Math.sin(1.75*v)+(.24*open-.12)*v**4
      const fold=green||bud?.32:.34-.16*t**3
      const x=(green?.006+reach*v:.035+curve)-width*(fold*d*d+roll*d*.14)
      const y=height*(v+.17*outer*open*v*(1-v))+(green?-.035:rank*.046)
      const z=width*d+twist*v*v*(bud?.04:.36)
      const p=at.clone().addScaledVector(radius,x*r).addScaledVector(axis,y*r).addScaledVector(side,z*r)
      const n=radius.clone().multiplyScalar(green||bud||!rank?1:-1)
        .addScaledVector(axis,.53+.31*t).addScaledVector(side,.74*d+roll*t).normalize()
      // Pigment pools at the base and along a broad central vein. Thin
      // edges catch a softer ivory wash, even in a mostly closed flower.
      const line=Math.exp(-d*d*17)*(1-v)
      const pale=clamp(.045*rank+.52*v**1.5+.22*Math.abs(d)+.15*roll-.082*line)
      const color=green?bract:mix(mix(throat,rgb,clamp(.17+v*1.72)),shell,pale)
      // Fan the fine striations along the length of the petal.
      const vein=.5+d*(.28+.09*v)+twist*.09*v*v
      const tint=.03*rank-.019+.059*d*d+roll*.08+.14*(v-.5)
      const id=out.point(p,n,u,vein,2,tint,weight+.054*t*t,.16,color,rig)
      if(i&&j)out.stitch(id,cols)
    }
  }
}

// A short cone of carpels is surrounded by a collar of golden anthers.
function center({out,at,axis,cross,r,weight,rig,lod,random}){
  const n=lod>1?4:9
  const levels=lod>1?[[0,.13],[.35,.17],[.53,.03]]:
    [[-.035,.039],[.078,.21],[.25,.17],[.42,.13],[.54,.069],[.586,.008]]
  for(const [j,[h,w]] of levels.entries()){
    for(let i=0;i<=n;i++){
      const ray=cross.clone().applyAxisAngle(axis,tau*i/n)
      const p=at.clone().addScaledVector(ray,w*r).addScaledVector(axis,h*r)
      const norm=ray.addScaledVector(axis,h*1.7).normalize()
      const color=h<0?bract:h<.18?throat:h<.31?pollen:pistil
      const id=out.point(p,norm,i/n,h,3,.04,weight,.22,color,rig)
      if(i&&j)out.stitch(id,n+1)
    }
  }
  if(lod>1)return
  const count=lod?7:11
  for(let i=0;i<count;i++){
    const ray=cross.clone().applyAxisAngle(axis,tau*i/count)
    const side=axis.clone().cross(ray),h=.26+.14*random()
    const norm=ray.clone().addScaledVector(axis,.77).normalize()
    for(const [j,w] of [.025,.056,.021].entries()){
      const t=j*.5
      for(const d of [-1,1]){
        const p=at.clone().addScaledVector(axis,r*(.07+h*t)).addScaledVector(ray,r*(.16+.12*t))
          .addScaledVector(side,d*w*r)
        const id=out.point(p,norm,(1+d)/2,t,3,.04,weight,.13,j?pollen:throat,rig)
        if(j&&d===1)out.stitch(id,2)
      }
    }
  }
}

export function magnoliaCup(out,at,axis,a,rgb,lod,random){
  const {radius:r,aspect,weight,rig}=a
  const bud=a.form==='bud',open=bud?0:clamp((1.49-aspect)/.47)
  const cross=tangent(axis).applyAxisAngle(axis,tau*random())
  const cup={out,at,axis,cross,r,aspect,rgb,random,lod,bud,open,weight,rig}
  const whorls=bud||lod===3?1:lod===2?2:3
  for(let k=0;k<whorls;k++){
    for(let i=0;i<3;i++)tepal(cup,tau*i/3+k*.94+.15*random(),k,false)
  }
  if(lod<2)for(let i=0;i<3;i++)tepal(cup,tau*i/3+.81,0,true)
  if(!bud)center(cup)
}
