// Cutaway. A crown between the camera and somebody the player has to see opens
// from their side and its trunk is sawn down to a stump. It grows back once
// they have left. Timing follows the grove pack.
const OPEN=.45,CLOSE=.75,HOLD=.22
const FALL=.24

// Does the crown or the trunk of a plant cross the line from the eye to a
// body? The lobes of its shape are the crown, so every variant is judged by
// the form it really has. `slack` widens it, which keeps an open crown open
// while somebody stands right at its edge.
export function hides(plant,shape,eye,x,y,z,slack=0){
  const vx=x-eye.x,vy=y-eye.y,vz=z-eye.z,length=Math.hypot(vx,vy,vz)||1
  const ux=vx/length,uy=vy/length,uz=vz/length,{size}=plant
  const c=Math.cos(plant.yaw),s=Math.sin(plant.yaw)
  for(const [lx,ly,lz,rx,ry,rz] of shape.lobes){
    const dx=plant.x+(lx*c+lz*s)*size-eye.x,dy=ly*size-eye.y,dz=plant.z+(lz*c-lx*s)*size-eye.z
    const along=dx*ux+dy*uy+dz*uz
    if(along<=0||along>length-.1)continue
    const reach=(rx+ry+rz)*.315*size+.18+slack
    if(dx*dx+dy*dy+dz*dz-along*along<reach*reach)return true
  }
  // The trunk below the crown, seen from above as a short post.
  if(!shape.wood)return false
  const flat=Math.hypot(vx,vz)||1,dx=plant.x-eye.x,dz=plant.z-eye.z
  const along=(dx*vx+dz*vz)/flat,side=Math.abs(dx*vz-dz*vx)/flat
  if(along<=0||along>flat-.05||side>.42+slack*.5)return false
  return eye.y+vy*along/flat<shape.lobes[0][1]*size
}

export const createCover=()=>({eased:0,held:0,fell:0})
// Moves a cover by one step and returns the cut: 0 whole, 1 stump, up to 2
// once a meteor has broken the tree.
export function advanceCover(cover,hidden,broken,dt){
  cover.held=hidden?HOLD:Math.max(0,cover.held-dt)
  const open=broken||cover.held>0
  cover.eased=open?Math.min(1,cover.eased+dt/(broken?FALL:OPEN)):Math.max(0,cover.eased-dt/CLOSE)
  cover.fell=broken?Math.min(1,cover.fell+dt/FALL):0
  return cover.eased*cover.eased*(3-2*cover.eased)+cover.fell
}
