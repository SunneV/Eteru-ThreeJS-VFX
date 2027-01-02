import {clamp,samplePath,tau,up,vec} from '../../mesh/geometry.js'
import {weightAt} from '../../structure/joints.js'
import {rigAt} from '../../structure/load.js'
import {panicle} from './panicles.js'

// Half widths sampled from petiole to tip. Keep the lobes in the silhouette
// of the oak and the long drip tip of the lime, even in backlight.
const oak=[.015,.071,.26,.18,.36,.25,.42,.29,.45,.28,.39,.24,.31,.21,.01]
const beech=[.018,.16,.28,.33,.32,.28,.19,.09,.006]
const heart=[.016,.36,.44,.46,.39,.29,.21,.13,.061,.004]
const triangle=[.02,.29,.4,.36,.24,.13,.045,.006]
const apple=[.01,.14,.29,.36,.37,.31,.23,.12,.011]
const pear=[.01,.23,.36,.41,.38,.28,.16,.07,.004]
const plum=[.01,.116,.22,.29,.3,.23,.18,.091,.005]
const lance=[.01,.112,.206,.224,.183,.095,.004]
const key=[.012,.025,.054,.084,.093,.088,.054,.007]
const wing=[.031,.076,.083,.119,.149,.181,.17,.12,.021]
const profiles={oak,beech,linden:heart,birch:triangle,poplar:triangle,ash:lance,keys:key,apple,pear,plum}
const golden=tau*(3-Math.sqrt(5))*.5

// The crease, both margins and the petiole start with the weight and the
// cantilever response at the point where this leaf joins its own shoot.
function blade({out,rgb,lod,s},joint,along,across,size,profile,roll,tone,drop){
  const {botany}=s,{at,weight,rig}=joint
  const low=lod>1,steps=low?3:lod?Math.ceil(profile.length*.64):profile.length-1
  const edges=low?[-1,1]:[-1,0,1]
  const normal=across.clone().cross(along).normalize()
  if(normal.y<0)normal.negate()
  const flare=botany==='linden'?.37:botany==='poplar'?.14:0
  for(let i=0;i<=steps;i++){
    const u=i/steps,k=Math.round(u*(profile.length-1))
    const width=profile[k]*(low?1.19:1)
    const arch=Math.sin(u*Math.PI),bend=drop*u*u
    const tip=at.clone().addScaledVector(along,size*u).addScaledVector(up,-size*bend)
      .addScaledVector(normal,size*arch*.13).addScaledVector(across,size*roll*u*u*.19)
    for(const d of edges){
      const edge=Math.abs(d)
      const p=tip.clone().addScaledVector(across,size*d*width)
        .addScaledVector(along,size*edge*(roll*d*.058*arch-flare*width*(1-u)**3))
        .addScaledVector(normal,size*width*(.32*(1-edge)+d*roll*u))
      const n=normal.clone().addScaledVector(across,.42*d-u*roll)
        .addScaledVector(along,-.29+u*(drop+.71)).normalize()
      const tint=tone+.18*u-.065-.09*edge+.031*d
      const id=out.point(p,n,.5+d*.5,u,0,tint,weight+.14*u*(s.flex??.8),
        clamp(.11+.68*n.y-.19*bend),rgb,rig)
      if(i&&d>-1)out.stitch(id,edges.length)
    }
  }
}

function stem({out,s,rgb},guide){
  for(const node of guide){
    const {at,cross,axis,t}=node
    const w=weightAt(s,t),rig=rigAt(s,t)
    node.weight=w
    node.rig=rig
    // A flat stalk would vanish edge-on and leave apparently loose leaves.
    for(let i=0;i<3;i++){
      const n=cross.clone().applyAxisAngle(axis,i*tau/3)
      const p=at.clone().addScaledVector(n,s.width*(.043-.024*t))
      const id=out.point(p,n,i*.5,t,0,(s.shade??0)-.13,w,.09,rgb,rig)
      if(!t)continue
      if(i)out.stitch(id,3)
      if(i===2)out.quad(id-3,id-5,id,id-2)
    }
  }
}

function palmate(ctx){
  const {s,random}=ctx
  const [node]=samplePath(s.path,2,s.side)
  const horse=s.botany==='chestnut',fine=s.botany==='japaneseMaple'
  const n=horse||fine?3:2
  const radius=vec(s.path.at(-1)).distanceTo(node.at)
  const arc=horse?.46:fine?.41:.62
  const profile=horse?[.02,.057,.12,.19,.24,.23,.14,.006]:
    fine?[.032,.14,.155,.095,.16,.091,.005]:[.12,.41,.49,.28,.35,.12,.006]
  node.weight=weightAt(s,0)
  node.rig=rigAt(s,0)
  for(let j=-n;j<=n;j++){
    const angle=j*arc+.069*(random()-.5)
    const along=node.axis.clone().applyAxisAngle(node.face,angle)
    const side=node.cross.clone().applyAxisAngle(node.face,angle)
    const size=radius*(1-(horse?.146:.108)*Math.abs(j))*(.91+.16*random())
    const roll=.35*random()-.18
    const gain=(s.shade??0)+.07*random()-.047*Math.abs(j)
    blade(ctx,node,along,side,size,profile,roll,gain,(fine?.31:.21)+.09*random())
  }
}

export function branchSpray(ctx){
  const {s,random,lod}=ctx
  const {botany,shade=0,width}=s
  if(botany==='samara'){
    const [node]=samplePath(s.path,2,s.side)
    node.weight=weightAt(s,0)
    node.rig=rigAt(s,0)
    const edge=vec(s.path.at(-1)).sub(node.at),size=edge.length()
    const along=edge.normalize(),side=node.cross.applyAxisAngle(along,.8+.22*random())
    return blade(ctx,node,along,side,size,wing,.18,.04,.22)
  }
  if(botany==='violet'||botany==='gold'||botany==='candle')return panicle(ctx,stem)
  if(botany==='chestnut'||botany==='maple'||botany==='japaneseMaple')return palmate(ctx)
  const birch=botany==='birch',ash=botany==='ash',poplar=botany==='poplar',keys=botany==='keys'
  const pairs=birch?s.count:ash?5:keys?6:poplar?7:5
  const count=Math.max(3,Math.round(pairs*ctx.fullness))
  const n=lod>1?Math.max(3,Math.floor(count*.71)):count
  const guide=samplePath(s.path,n,s.side)
  stem(ctx,guide)
  const spin=random()*tau
  for(let i=1;i<=n;i++){
    const node=guide[i],{axis,cross,t}=node
    const terminal=i===n
    const angle=ash?(spin-tau*.5)*.156:botany==='beech'?i*Math.PI+.17:spin+i*golden
    const ray=cross.clone().applyAxisAngle(axis,angle+.19*(random()-.5))
    const face=axis.clone().cross(ray)
    const directions=terminal?[0]:ash?[-1,1]:[1]
    for(const d of directions){
      const forward=birch||keys?.76:.43
      const along=axis.clone().multiplyScalar(forward+.24*random()).addScaledVector(ray,d).normalize()
      // Opposite ash leaflets look up into the light, with their tips twisting away.
      const broadside=ash&&Math.abs(along.y)<.96?along.clone().cross(up).normalize():face.clone()
      const side=broadside.applyAxisAngle(along,(random()-.5)*.8)
      const taper=1-(birch?.45:ash?.21:.31)*t*t
      const size=width*taper*(.78+.38*random())*(ash?1.39:keys?1.07:1.04)
      const light=shade+.19*(random()-.46)+.11*t
      blade(ctx,node,along,side,size,profiles[botany]??beech,random()-.5,light,birch||keys?.31:.17)
    }
  }
}
