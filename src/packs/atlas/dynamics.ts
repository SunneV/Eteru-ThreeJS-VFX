import {Matrix4,Quaternion,Vector3} from 'three'
import {media} from './mini.js'

const {min,max,abs,sin,cos,exp,sqrt}=Math
const bounded=(v,lo,hi,base=0)=>Number.isFinite(v)?max(lo,min(hi,v)):base
const up=new Vector3(0,1,0)
// brush.line uses a unit cylinder of height 2 with 1% overlap at each end.
const paddedHalf=.51
const solidDrag=.24
const mediumDrag=[.38,1,.65,.29]

// Each take is sampled directly, without accumulating acceleration when the
// timeline pauses or jumps. Apply only to freshly painted instance matrices.
export function dynamics(r){
  const center=new Vector3(),end=new Vector3(),axis=new Vector3(),scale=new Vector3()
  const rotation=new Quaternion(),matrix=new Matrix4()
  let windX,windZ,eddy,clock,gravity,force,sourceX,sourceY,sourceZ,twist,girth,height

  const gustAt=y=>.62+.16*y+eddy*sin(y*1.35-clock)
  const slopeAt=y=>.16+1.35*eddy*cos(y*1.35-clock)

  // The default preview uses wind alone. Fit a shear through both endpoints
  // instead of reconstructing thousands of cylinders from quaternions.
  function advect(buffer,i,stroke,drag){
    const y=buffer[i+13],dy=stroke?buffer[i+5]*(.5/paddedHalf):0
    let flow,slope
    if(abs(dy)<1e-6){
      flow=gustAt(y)
      slope=slopeAt(y)
    }else{
      const a=gustAt(y-dy),b=gustAt(y+dy)
      flow=.5*(a+b)
      slope=.5*(b-a)/dy
    }
    buffer[i+12]+=windX*drag*flow
    buffer[i+14]+=windZ*drag*flow
    for(let k=i;k<i+12;k+=4){
      const shear=buffer[k+1]*drag*slope
      buffer[k]+=windX*shear
      buffer[k+2]+=windZ*shear
    }
  }

  // Map a point and, for finite volumes, carry the three local axes through
  // the derivative of the same field. Even a centered orb changes shape.
  function transport(p,drag,basis?){
    let x=p.x,y=p.y,z=p.z
    let c=1,s=0,spin=0
    if(twist){
      const k=1/(1+.17*abs(y))
      c=cos(twist*y*k);s=sin(twist*y*k)
      spin=twist*k*k
      x=girth*(c*p.x+s*p.z)
      z=girth*(c*p.z-s*p.x)
      y*=height
    }
    const dx=x-sourceX,dy=y-sourceY,dz=z-sourceZ
    const weight=1/(1+.5*(dx*dx+dy*dy+dz*dz))
    const push=force*weight
    const after=y+dy*push
    // Quadratic fall softens near the floor. Keep the vertical derivative
    // positive even for tiny chips at ground level, so no matrix collapses.
    const fall=gravity>0?gravity/(gravity+.22+max(0,after)):0
    const Y=gravity>0?after*(1-fall):after-gravity
    const gust=drag*gustAt(Y)
    p.set(x+dx*push+windX*gust,Y,z+dz*push+windZ*gust)
    if(!basis)return
    const vertical=1-fall+fall*max(0,after)/(max(0,after)+max(0,gravity)+.22)
    const shear=drag*slopeAt(Y)
    for(let i=0;i<12;i+=4){
      const a=basis[i],b=basis[i+1],d=basis[i+2]
      const U=girth*(c*a+s*d)+spin*z*b
      const V=height*b
      const W=girth*(c*d-s*a)-spin*x*b
      const radial=push*weight*(dx*U+dy*V+dz*W)
      const lift=vertical*((1+push)*V-dy*radial)
      basis[i]=(1+push)*U-dx*radial+windX*shear*lift
      basis[i+1]=lift
      basis[i+2]=(1+push)*W-dz*radial+windZ*shear*lift
    }
  }

  // Deform both authored endpoints. A center-only transform would leave
  // gaps between the segments of a ring or branching discharge.
  function stroke(buffer,i){
    center.fromArray(buffer,i+12)
    axis.fromArray(buffer,i+4).multiplyScalar(.5/paddedHalf)
    end.copy(center).add(axis)
    center.sub(axis)
    transport(center,solidDrag)
    transport(end,solidDrag)
    axis.subVectors(end,center)
    const length=axis.length()
    if(length<1e-8)return
    const radius=sqrt(buffer[i]**2+buffer[i+1]**2+buffer[i+2]**2)
    rotation.setFromUnitVectors(up,axis.multiplyScalar(1/length))
    scale.set(radius,length*paddedHalf,radius)
    center.lerp(end,.5)
    matrix.compose(center,rotation,scale).toArray(buffer,i)
  }

  return function apply(batches,t,wx=0,wz=0){
    const morph=bounded(r.atlasMorph,0,2,1)-1
    const pull=bounded(r.atlasForce,-2,2)
    const acceleration=bounded(r.atlasGravity,-2,2)
    if(!morph&&!pull&&!acceleration&&!wx&&!wz)return
    t=bounded(t,0,1)
    if(!t)return
    const response=1-exp(-4*t)
    windX=bounded(wx,-36,36)*.044*response
    windZ=bounded(wz,-36,36)*.044*response
    clock=t*7
    eddy=bounded(r.turbulence,0,2,1)*.11
    gravity=acceleration*1.65*t*t
    // At maximum attraction the local linear scale stays above 14%.
    force=pull*.43*response
    sourceX=bounded(r.atlasX,-4,4)
    sourceY=bounded(r.atlasY,0,4,1.5)
    sourceZ=bounded(r.atlasZ,-4,4)
    twist=morph*(.51+.27*t)
    girth=1-.23*morph
    height=1+.38*morph
    const windOnly=!morph&&!pull&&!acceleration
    for(let b=0;b<batches.length;b++){
      const mesh=batches[b].mesh,buffer=mesh.instanceMatrix.array
      const strokeBatch=mesh.name==='Filaments'
      // The density halo on a stroke or solid mini travels with its parent.
      const medium=r.mini&&!media.includes(r.mini)?null:mesh.geometry.attributes.medium?.array
      for(let j=0;j<mesh.count;j++){
        const i=j*16
        const drag=medium?mediumDrag[medium[j]]:solidDrag
        if(windOnly){
          advect(buffer,i,strokeBatch,drag)
          continue
        }
        if(strokeBatch){
          stroke(buffer,i)
          continue
        }
        matrix.fromArray(buffer,i)
        center.setFromMatrixPosition(matrix)
        transport(center,drag,matrix.elements)
        matrix.setPosition(center).toArray(buffer,i)
      }
    }
    return transport
  }
}
