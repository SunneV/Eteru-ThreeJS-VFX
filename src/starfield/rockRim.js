import {rockDistance} from './rockSdf.js'

// The nearest point to the centre is often empty after a direct hit. Search
// the skin of the oriented hull as well, so the shoulders of a narrow bore
// catch a wing and a sufficiently wide one admits the entire vessel.
const {sin,cos,hypot,PI}=Math
const probes=[]
for(let row=-4;row<=4;row++){
  const elevation=row*PI/8,n=Math.abs(row)===4?1:16
  for(let i=0;i<n;i++){
    const angle=i*2*PI/n
    probes.push([cos(elevation)*cos(angle),sin(elevation),cos(elevation)*sin(angle)])
  }
}

export function rimContact(rock,time,x,y,z,heading,a,b,c){
  const co=cos(heading),si=sin(heading)
  let best=Infinity,u=0,v=0,w=0
  function probe(h,j,k){
    const px=x+co*a*h-si*c*k,pz=z+si*a*h+co*c*k
    const gap=rockDistance(rock,time,px,y+b*j,pz)
    if(gap>=best-1e-9)return
    best=gap;u=h;v=j;w=k
  }
  // Resolve the equator and the keel independently. A large flat wing
  // otherwise loses its correct seed to an almost tangent dorsal sample.
  for(const vertical of [false,true]){
    const previous=best,ph=u,pj=v,pk=w
    best=Infinity
    for(let i=0;i<24;i++){
      const angle=i*PI/12
      probe(cos(angle),vertical?sin(angle):0,vertical?0:sin(angle))
    }
    for(let i=0;i<12;i++){
      const h=u,r=vertical?v:w
      const step=.132/2**i,cc=cos(step),ss=sin(step)
      const plus=r*cc+h*ss,minus=r*cc-h*ss
      probe(h*cc-r*ss,vertical?plus:0,vertical?0:plus)
      probe(h*cc+r*ss,vertical?minus:0,vertical?0:minus)
    }
    if(previous<best){best=previous;u=ph;v=pj;w=pk}
  }
  for(const p of probes)probe(p[0],p[1],p[2])
  // A sample farther than a patch diameter cannot hide a closer lip.
  if(best>Math.max(a,b,c)*.32)return
  // Pattern search remains stable at the non-differentiable seam where
  // a cylindrical subtraction meets a mineral facet.
  for(let i=0;i<11;i++){
    const step=.2/2**i,cc=cos(step),ss=sin(step)
    const h=u,j=v,k=w
    probe(h*cc-k*ss,j,k*cc+h*ss)
    probe(h*cc+k*ss,j,k*cc-h*ss)
    probe(h*cc-j*ss,j*cc+h*ss,k)
    probe(h*cc+j*ss,j*cc-h*ss,k)
    probe(h,j*cc-k*ss,k*cc+j*ss)
    probe(h,j*cc+k*ss,k*cc-j*ss)
  }
  if(best>0)return
  const dx=co*a*u-si*c*w,dy=b*v,dz=si*a*u+co*c*w
  const nx=-co*u/a+si*w/c,ny=-v/b,nz=-si*u/a-co*w/c
  const scale=1/hypot(nx,ny,nz)
  const normal={x:nx*scale,y:ny*scale,z:nz*scale}
  const point={x:x+dx,y:y+dy,z:z+dz}
  // Opposite edges of a coaxial opening exert equal and opposite torque.
  // Keep the actual impact on the lip for lighting and localized damage.
  const rx=rock.x-x,rz=rock.z-z,range=hypot(rx,rz)
  if(range>.001){
    const cross=(dz*rx-dx*rz)/range
    if(Math.abs(cross)>.01){
      const other=rockDistance(rock,time,point.x+2*cross*rz/range,point.y,point.z-2*cross*rx/range)
      if(Math.abs(other-best)<.0002){
        return {normal:{x:-rx/range,y:0,z:-rz/range},point,depth:-best,balanced:true}
      }
    }
  }
  return {normal,point,depth:-best}
}
