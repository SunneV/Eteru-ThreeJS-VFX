import {rootHeel} from './heel.js'
import {burl} from './burls.js'
import {folds} from './folds.js'
import {girth} from '../structure/girth.js'
import {furrow} from '../paint/relief.js'
import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {clamp,samplePath,surface,tau,vec} from './geometry.js'

const species=['bark','pale','palm','bamboo','green','root','dark','silver']
// A soft union near the collar. Vertices close to the skin of the parent
// follow its normal and borrow a little of its radius. Beyond two radii
// the emerging branch recovers its own section and its own grain.
function graft({at,axis,end,radius},p,n,r){
  const radial=p.clone().sub(at)
  const span=radial.dot(axis)
  radial.addScaledVector(axis,end?-Math.min(0,span):-span)
  const d=radial.length()
  if(d<1e-6)return 0
  radial.multiplyScalar(1/d)
  const gap=d-radius
  const w=clamp(.53-.64*gap/Math.max(r,.48*radius))
  const blend=w*w*(3-2*w)
  p.addScaledVector(radial,blend*Math.max(0,.29*r-1.6*Math.abs(gap)))
  const socket=1.-Math.abs(n.dot(radial))
  n.lerp(radial,blend).normalize()
  return Math.min(.25,1.3*blend*(1-blend)*socket)
}

// Smoothly flare a side branch where it exits the parent. Length measured
// along the bough, not in world Y, gives a collar on horizontal forks too.
function gauge(b,t,main){
  const {base,flare=0,bulge=0,socket=0,length}=b
  const foot=flare*(1-t)**9
  const sap=girth(b,b.profile?t:Math.pow(t,main?.86:.91))
  const swell=bulge*Math.sin(Math.PI*t**.68)**3
  const join=socket&&b.bark!=='root'?Math.max(0,1-Math.abs(t*length-socket*.79)/(socket*.86+base*2.35)):0
  return {r:sap*(1+foot+swell+.39*join*join),foot}
}

function underside(y,base){
  return y>=0?y:-base*.44*Math.tanh(-y/(base*.64))
}

function close(out,b,node,role,rgb,first,sides){
  const {at,t,axis}=node
  const normal=axis.clone().multiplyScalar(t?1:-1)
  const p=at.clone()
  p.y=underside(p.y,b.base)
  const k=out.point(p,normal,.5,t,role,-.24,weightAt(b,t),normal.y,rgb,rigAt(b,t))
  for(let j=0;j<sides;j++)out.triangle(k,first+j,first+j+1)
}

function build(out,b,idx,height,lod,fine,strips,refined){
  const {path,base,bark,rings=0}=b
  const role=Math.max(0,species.indexOf(bark)),root=bark==='root',low=lod>1
  const main=!fine&&(idx===0||base>height*.031),bough=!fine&&base>height*.008
  const broad=base>height*.054,aged=b.sculpt||broad
  const sides=fine?3:b.sculpt?[28,17,9,6][lod]:aged?[42,23,11,7][lod]:main?[24,15,8,6][lod]:bough?[10,7,5,4][lod]:[5,4,3,3][lod]
  const steps=fine?1:b.sculpt?[6,4,2,1][lod]:aged?[10,6,3,2][lod]:main?[8,5,3,2][lod]:bough?[4,3,2,1][lod]:low?1:2
  const n=Math.max((path.length-1)*steps,main&&!low?22:bough?4:2)
  const guide=samplePath(path,n)
  const joint=b.junction&&!fine&&!(b.sculpt&&root)?{at:vec(b.junction.at),axis:vec(b.junction.axis),end:b.junction.end,radius:b.socket}:null
  // Positive counts are growth rings. A negative count is the repeat
  // distance of the bark, measured in circumferences down the limb.
  const grain=Math.max(.88,Math.min(5.25,.78*b.length/(tau*base)))
  const rgb=[rings||-grain,b.ancient?Math.max(1,b.order??0):b.order||0,b.base/height]
  const drift=bark==='palm'||bark==='bamboo'?.17:1
  const crease=idx*7.42+path.at(-1)[0]*.91
  const shift=Math.abs(crease*.217%1)
  const depth=(main||b.sculpt)&&!low?drift*(aged?.225:.118):0
  const knot=refined&&(main||b.sculpt)&&drift===1&&bark!=='green'
    ?burl(crease,b.ancient,aged,root):null
  const planted=b.ancient&&!root&&path[0][1]<height*.014
  const offset=b.sculpt?Math.abs(crease*.18%1):0
  const heel=refined&&main&&!b.socket&&!root&&path[0][1]<=base*.11?[]:null
  let head
  for(const node of guide){
    const {at,t,cross,face,axis}=node,{r,foot}=gauge(b,t,main)
    const w=weightAt(b,t),bend=Math.sin(6*t+crease)
    const taper=clamp((b.base-b.tip)/Math.max(b.length,1e-4))
    const spin=.43*drift*Math.sin(3*t+crease)
    let first
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides
      const ray=cross.clone().multiplyScalar(Math.cos(a)).addScaledVector(face,Math.sin(a))
      // Bend the fibres around a lenticular swelling in the actual mesh.
      // Keep seam endpoints coincident even at lower radial resolution.
      const detail=knot?.(j===sides?0:a,t)
      const u=j/sides+shift+(detail?.phase??0)
      const whorl=a*5+spin+crease
      const ridge=drift*(Math.sin(whorl)*.56+Math.sin(a*3+2*t+crease)*.44)
      const flare=planted?clamp(1-at.y/(base*2.59))**2:0
      const rib=Math.max(0,Math.sin(a*4+spin*.56+crease))
      const carve=(aged?.164:main?.093:.046)+(root?.11:.35*foot)
      const v=t+offset
      let dent=depth?depth*furrow(u,v*grain):0
      if(detail)dent+=detail.height
      const p=at.clone().addScaledVector(ray,r*(1+ridge*carve+dent+flare*(.048+.34*rib*rib)))
      // Preserve the spline at the fork, distort only the grain between knots.
      p.addScaledVector(cross,r*drift*.066*bend*Math.sin(t*Math.PI*(path.length-1)))
      if(planted)p.y+=flare*(at.y-p.y-.12*base)
      p.y=underside(p.y,base)
      const norm=ray.applyAxisAngle(axis,drift*(.11+carve*1.45)*Math.cos(whorl))
        .addScaledVector(axis,taper+foot*.34+flare*(.16+.42*rib)).normalize()
      const creaseShade=joint&&t*b.length<(b.socket+base)*3?graft(joint,p,norm,r):0
      const tone=ridge*.109+Math.sin(4*a+crease)*.036-creaseShade
      const id=out.point(p,norm,u,v,role,tone+dent*.51,w,norm.y*(root?.65:1),rgb,rigAt(b,t))
      if(heel&&!t)heel.push({p,norm,u,v})
      if(!j)first=id
      if(t&&j)out.stitch(id,sides+1)
    }
    if(!t)head=first
    if(!fine&&t===1){
      close(out,b,node,role,rgb,first,sides)
      if(heel)rootHeel(out,b,head,heel,rgb,crease,lod,height)
      else if(!b.socket)close(out,b,guide[0],role,rgb,head,sides)
    }
  }
  if(depth)strips.push([head,sides,n])
}

export function barkGeometry({branches,height,twigs,refined},lod){
  const out=surface(),strips=[]
  for(const [i,b] of branches.entries())build(out,b,i,height,lod,false,strips,refined)
  if(lod<2){
    for(const [i,b] of twigs.entries()){
      if(!lod||i%2===0)build(out,b,i,height,lod,true)
    }
  }
  const geometry=out.build()
  return strips.length?folds(geometry,strips):geometry
}
