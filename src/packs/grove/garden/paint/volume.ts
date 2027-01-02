import {girth} from '../structure/girth.js'
import {Data3DTexture,LinearFilter,Vector3} from 'three'

// Rasterise the resting canopy in plant space once. A sun ray and a broader
// sky cone cross successive layers of the volume. The colours are sampled in
// rest space, so wind cannot turn a small movement into a flickering shadow.
function extinction(plant,n,step){
  const density=new Float32Array(n*n*n)
  const [sx,sy,sz]=step
  function dab(x,y,z,rx,ry,rz,gain){
    x=x/sx+n*.5
    y=y/sy+1
    z=z/sz+n*.5
    rx=Math.max(.98,rx/sx)
    ry=Math.max(.98,ry/sy)
    rz=Math.max(.98,rz/sz)
    const ix=Math.max(0,Math.floor(x-rx)),ex=Math.min(n,x+rx)
    const iz=Math.max(0,Math.floor(z-rz)),ez=Math.min(n,z+rz)
    const iy=Math.max(0,Math.floor(y-ry)),ey=Math.min(n,y+ry)
    for(let k=iz;k<ez;k++){
      const dz=(k-z)/rz
      for(let j=iy;j<ey;j++){
        const dy=(j-y)/ry,edge=1-dy*dy-dz*dz
        if(edge<=0)continue
        const base=(n*k+j)*n
        for(let i=ix;i<ex;i++){
          const dx=(i-x)/rx,v=edge-dx*dx
          if(v>0)density[base+i]+=gain*v
        }
      }
    }
  }
  for(const c of plant.clouds){
    const {at,radii:[rx,ry,rz],tilt=0,turn=0}=c
    const a=rx*Math.cos(tilt),b=ry*Math.sin(tilt),r=Math.hypot(a,b)
    const w=Math.hypot(Math.cos(turn)*r,Math.sin(turn)*rz)
    const d=Math.hypot(Math.sin(turn)*r,Math.cos(turn)*rz)
    const h=Math.hypot(rx*Math.sin(tilt),ry*Math.cos(tilt))
    dab(...at as [number,number,number],w*1.14,h*1.12,d*1.14,(c.density??1)*.92*sy/Math.max(h*.58,sy))
  }
  for(const s of plant.sprays){
    const {width:w,form,path}=s
    const broad=form==='fan'||form==='blade'||form==='feather'
    for(let i=1;i<path.length;i++){
      const p=path[i-1],q=path[i]
      const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
      const r=w*(form==='strap'?.39:.49)
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/Math.max(r,sy)))
      const h=Math.max(sy,Math.abs(dy)/steps*.68+r*.34)
      for(let j=1;j<=steps;j++){
        const t=j/steps
        const radius=form==='fan'?r*(i-1+t)/(path.length-1):r
        dab(p[0]+t*dx,p[1]+t*dy,p[2]+t*dz,radius,h,radius,(broad?.94:.38)*sy/h)
      }
    }
  }
  for(const b of plant.branches){
    if(b.base<sy*.36)continue
    for(let i=1;i<b.path.length;i++){
      const p=b.path[i-1],q=b.path[i]
      const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
      const steps=Math.ceil(Math.hypot(dx,dy,dz)/sy)
      for(let j=0;j<steps;j++){
        const t=j/steps,r=girth(b,(i-1+t)/(b.path.length-1))
        if(r<sy*.26)continue
        dab(p[0]+t*dx,p[1]+t*dy,p[2]+t*dz,r,r,r,1.42)
      }
    }
  }
  // Rock strata block the same sun as the tree. Each layer is narrower at
  // the foot, preserving the ledge and the gaps between neighbouring pillars.
  for(const {facets} of plant.mount?.rocks??[]){
    for(let i=1;i<facets[0].length;i++){
      let x=0,y=0,z=0,rx=0,ry=0,rz=0
      for(const row of facets){
        x+=row[i][0];y+=row[i][1];z+=row[i][2]
      }
      x/=facets.length;y/=facets.length;z/=facets.length
      for(const row of facets){
        rx=Math.max(rx,Math.abs(row[i][0]-x))
        ry=Math.max(ry,row[i][1]-row[i-1][1])
        rz=Math.max(rz,Math.abs(row[i][2]-z))
      }
      dab(x,y-ry*.55,z,rx,ry*.76,rz,4)
    }
  }
  return density
}

function transmit(density,n,sun,[sx,sy,sz]:readonly number[]){
  // R and G store sun and sky transmittance. B is local optical density.
  const data=new Uint8Array(4*n*n*n)
  const u=sun.x*sy/(sx*sun.y),v=sun.z*sy/(sz*sun.y)
  const a=Math.floor(u),b=Math.floor(v),fx=u-a,fz=v-b
  const screen=(x,y,z,channel)=>x<0||x>=n||y>=n||z<0||z>=n?255:data[((z*n+y)*n+x)*4+channel]
  for(let j=n-1;j>=0;j--)for(let k=0;k<n;k++)for(let i=0;i<n;i++){
    const dx=i+a,dz=k+b,id=(k*n+j)*n+i
    const near=screen(dx,j+1,dz,0)*(1-fx)+screen(dx+1,j+1,dz,0)*fx
    const far=screen(dx,j+1,dz+1,0)*(1-fx)+screen(dx+1,j+1,dz+1,0)*fx
    const soft=(3*screen(i,j+1,k,1)+screen(i-1,j+1,k,1)+screen(i+1,j+1,k,1)
      +screen(i,j+1,k-1,1)+screen(i,j+1,k+1,1))/7
    const moss=density[id]
    data[id*4]=Math.round(((1-fz)*near+fz*far)*Math.exp(-moss*.71))
    data[id*4+1]=Math.round(soft*Math.exp(-moss*.34))
    data[id*4+2]=Math.round(255*(1-Math.exp(-moss)))
  }
  // Alpha collects four horizon rays. Open archways receive reflected
  // light from the sides even when every ray to the sky crosses leaves.
  // Reuse blue for extinction, and integrate only once per plant.
  const row=4*n,plane=row*n
  function sweep(start,stride){
    let left=63.75,right=63.75
    for(let i=0;i<n;i++){
      const lo=start+i*stride,hi=start+(n-1-i)*stride
      left*=1-data[lo+2]/255
      right*=1-data[hi+2]/255
      data[lo+3]+=Math.floor(left)
      data[hi+3]+=Math.floor(right)
    }
  }
  for(let y=0;y<n;y++)for(let line=0;line<n;line++){
    sweep(line*plane+y*row,4)
    sweep(y*row+4*line,plane)
  }
  return data
}

export function lightVolume(plant,sun,lod){
  const n=[48,38,28,20][lod],r=plant.extent[0]*2.33,h=plant.height*1.17
  const step=[r/n,h/n,r/n]
  const data=transmit(extinction(plant,n,step),n,sun,step)
  const texture=new Data3DTexture(data,n,n,n)
  texture.magFilter=texture.minFilter=LinearFilter
  texture.needsUpdate=true
  return {transmission:{value:texture},voxel:{value:new Vector3(...step)},volumeSize:{value:n}}
}

export const opticalField=`
  uniform highp sampler3D transmission;
  uniform vec3 voxel;
  uniform float volumeSize;
  vec4 fieldAt(vec3 p){
    vec3 uvw=(p/voxel+vec3(volumeSize*.5+0.5,1.5,volumeSize*.5+0.5))/volumeSize;
    if(any(lessThan(uvw,vec3(0.)))||any(greaterThan(uvw,vec3(1.))))return vec4(1.,1.,0.,1.);
    return texture(transmission,uvw);
  }
  vec3 lightAt(vec3 p){return fieldAt(p).rgb;}
`
