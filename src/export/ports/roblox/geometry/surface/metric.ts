// A symmetric quadric stores the squared distance to all incident planes
// in ten coefficients. Only an existing endpoint can be a new position.
function add(q,x,y,z,d,weight){
  const u=x*weight,v=y*weight,w=z*weight
  q[0]+=u*x
  q[1]+=u*y
  q[2]+=u*z
  q[3]+=u*d
  q[4]+=v*y
  q[5]+=v*z
  q[6]+=v*d
  q[7]+=w*z
  q[8]+=w*d
  q[9]+=d*d*weight
}

function error(q,{x,y,z}){
  const e=x*(q[0]*x+2*(q[1]*y+q[2]*z+q[3]))
    +y*(q[4]*y+2*(q[5]*z+q[6]))+z*(q[7]*z+2*q[8])+q[9]
  return Math.max(0,e)
}

export function cross(a,b,c){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z
  const u=c.x-a.x,v=c.y-a.y,w=c.z-a.z
  return {x:y*w-z*v,y:z*u-x*w,z:x*v-y*u}
}

export function buildMetrics({faces}){
  for(const {nodes,ids} of faces){
    if(!ids)continue
    const [a,b,c]=nodes
    const n=cross(a,b,c)
    const length=Math.hypot(n.x,n.y,n.z)
    if(!length)continue
    const x=n.x/length,y=n.y/length,z=n.z/length
    const d=-(x*a.x+y*a.y+z*a.z)
    for(const node of nodes)add(node.quad,x,y,z,d,1)
    // An open contour needs a second plane perpendicular to the surface.
    // It may shrink along the edge, but cutting across corners is expensive.
    for(let i=0;i<3;i++){
      const left=nodes[i],right=nodes[(i+1)%3]
      if(left.links.get(right).size!==1)continue
      const dx=right.x-left.x,dy=right.y-left.y,dz=right.z-left.z
      const length=Math.hypot(dx,dy,dz)
      const u=(dy*z-dz*y)/length,v=(dz*x-dx*z)/length,w=(dx*y-dy*x)/length
      const offset=-(u*left.x+v*left.y+w*left.z)
      add(left.quad,u,v,w,offset,18)
      add(right.quad,u,v,w,offset,18)
    }
  }
}

export function difference({uv=undefined,colors},i,j){
  let cost=0
  if(uv)cost=.00047*((uv[2*i]-uv[2*j])**2+(uv[2*i+1]-uv[2*j+1])**2)
  if(colors)for(let k=0;k<4;k++)cost+=.004*(colors[4*i+k]-colors[4*j+k])**2
  return Number.isFinite(cost)?Math.min(cost,1):0
}

export function price(mesh,a,b,shared){
  const face=shared.values().next().value
  const i=face.ids[face.nodes.indexOf(a)],j=face.ids[face.nodes.indexOf(b)]
  const attributes=difference(mesh,i,j)
  const length=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2
  // Plane error vanishes on a flat sheet. Penalise long edges and
  // oversized clusters there, so sampled animation can still bend it.
  const compact=.0038*length*(1+.19*(a.weight+b.weight))
  return error(a.quad,b)+error(b.quad,b)+compact+attributes
}
