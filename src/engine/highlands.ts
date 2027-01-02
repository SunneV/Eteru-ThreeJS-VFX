import {highlandNoise,pineAtlas,ease,sat} from './highlandTextures.js'
import {lcg} from '../core/rng.js'
import {highlandMaterials} from './highlandMaterials.js'
import * as T from 'three'
import {HighlandBatch} from './highlandBatch.js'

const {sin,cos,hypot,floor,max,min,abs,sqrt,pow,PI}=Math,tau=2*PI

// A seeded 360° alpine basin. All detail is generated locally, in metre units.
// The sky, valley fog and materials share the same light and weather gradients.
export function makeHighlands(scene) {
  const group = new T.Group()
  group.name = 'Highland Pass'
  scene.add(group)
  const rnd=lcg(80751)
  const rand=(a,b)=>a+(b-a)*rnd()
  const {n,fb,mineral}=highlandNoise(rnd)
  const materials=highlandMaterials(scene,mineral)
  const {setMood,setPlatform,update}=materials
  function addMesh(name,g,m){
    const obj=new T.Mesh(g,m)
    obj.name=name;group.add(obj)
    return obj
  }
  // An overcast sky seen through moving layers of high cloud. Camera-centred
  // geometry keeps the horizon fixed as the user zooms the orbit camera.
  const sky=addMesh('Front burzowy',new T.SphereGeometry(74,38,18),materials.sky())
  sky.renderOrder=-10;sky.frustumCulled=false

  makeRidges(addMesh,materials,n,fb)
  function height(x,z){
    const r=hypot(x,z)
    if(r<2.66)return -.015
    const detail=fb(105+x*.28,z*.28-14)
    const lumps=fb(x*1.35,z*1.35)
    const knoll=1.5*ease(3.,11.,r)*ease(21,11,r)
    const rear=sat(-z/7)
    return -.015+ease(2.66,6,r)*(knoll*(1.15*detail-.3+.35*rear)+.48*(detail-.45)+.17*(lumps-.5)-ease(11.,17.,r))
  }
  const aoSize=512,contact=new Uint8Array(aoSize*aoSize).fill(255)
  function shade(x,z,rx,rz,k){
    const cx=(x/26+.5)*aoSize,cz=(z/26+.5)*aoSize
    const w=max(1.3,rx/26*aoSize),h=max(1.3,rz/26*aoSize)
    const x0=max(0,floor(cx-w)),x1=min(aoSize-1,cx+w),y1=min(aoSize-1,cz+h)
    for(let i=max(0,floor(cz-h));i<=y1;i++){
      const dy=((i+.5-cz)/h)**2
      for(let j=x0;j<=x1;j++){
        const d=dy+((j+.5-cx)/w)**2
        if(d<1)contact[j+i*aoSize]*=1-k*(1-d)**2
      }
    }
  }
  const stones=new HighlandBatch(addMesh,20000),meadow=new HighlandBatch(addMesh,53000)
  function stone(x,z,size,h,detail){
    const y=height(x,z)-size*.23
    const seg=detail?11:5,rows=detail?5:2,a0=rand(-1,1)
    const width=size*rand(.56,1.12), tilt=rand(-.24,.24),tint=rand(.24,.91)
    const base=stones.count,lean=size*rand(-.24,.24)
    const block=rand(.48,1.08),sinA=sin(a0),cosA=cos(a0)
    const angular=w=>Math.sign(w)*pow(abs(w),block)
    for(let j=0;j<rows;j++){
      const v=j/(rows-1)
      const r=1-.28*abs(v-.31)-.27*ease(.7,1,v)
      for(let k=0;k<seg;k++){
        const a=tau*(k+.3*rnd())/seg
        const offset=r*rand(.74,1.15)
        const dx=angular(cos(a))*size*offset,dz=angular(sin(a))*width*offset
        const px=x+dx*cosA+dz*sinA+v*lean,pz=z-dx*sinA+dz*cosA
        const py=y+h*(v+tilt*dx/size+rand(-.09,.04))-.2*size*(1-v)
        stones.vertex(px,py,pz,tint,v)
        if(j){const u=base+(j-1)*seg+k,b=base+(j-1)*seg+(k+1)%seg;stones.quad(u,u+seg,b+seg,b)}
      }
    }
    const peak=stones.vertex(x+lean,y+h*rand(1.02,1.18),z,tint,1)
    for(let k=0;k<seg;k++)stones.triangle(peak,peak-seg+(k+1)%seg,peak-seg+k)
    shade(x,z,size*1.96,size*1.85,.94)
    shade(x+.24*h,z-.34*h,size*2.7,size*2.07,.48)
  }
  for(const [x,z,r,h] of [[-5.8,-1.7,1.48,1.74],[6.21,-.57,1.33,1.24],[5.3,-4.8,1.25,1.18],[-7.6,-3.3,1.35,1.94],[-3.92,1.9,.56,.47],[3.86,2.1,.38,.32],[-3.24,-3.88,.41,.53],[3.67,-4.53,.61,.72]]){
    stone(x,z,r,h,true)
    for(let i=0;i<5;i++){
      const w=r*rand(.22,.62),a=rand(0,tau)
      stone(x+cos(a)*r,z+sin(a)*r,w,w*rand(.51,1.34),true)
    }
  }
  for(let i=0;i<74;i++){
    const a=rand(0,tau),r=rand(6.7,12.4),x=cos(a)*r,z=sin(a)*r,w=rand(.21,1.47)
    stone(x,z,w,w*rand(.43,1.36),true)
  }
  for(let i=0;i<1090;i++){
    const a=rand(0,tau),d=2.67+pow(rnd(),1.42)*6.47
    const x=d*cos(a),z=d*sin(a), w=(.022+.18*pow(rnd(),3))*(.43+.58*ease(2.7,4.2,d))
    stone(x,z,w,w*rand(.27,.96),false)
  }
  // Slim bent blades in patches, with the bend weight stored per vertex.
  for(let i=0;i<1160;i++){
    const a=rnd()*tau,r=3.14+sqrt(rnd())*7.8
    const x=r*cos(a),z=r*sin(a)
    const patch=fb(x*.87,z*.87)
    if(patch<.38)continue
    const v=rand(.21,.62)*(.61+1.03*patch)
    shade(x,z,.51,.5,.32)
    const tufts=6+floor(rnd()*12)
    for(let j=0;j<tufts;j++){
      const b=rnd()*tau,w=rand(.008,.025)
      const dx=rand(-.2,.2),dz=rand(-.21,.21)
      const px=x+dx,pz=z+dz,y=height(px,pz)-.029
      const bx=w*cos(b),bz=w*sin(b),q=v*rand(.33,1.08)
      const leanX=dx*.53+q*cos(b)*.36,leanZ=dz*.69+q*sin(b)*.42
      const u=rand(.23,.93)
      const l=meadow.vertex(px-bx,y,pz-bz,u,0)
      meadow.vertex(px+bx,y,pz+bz,u,0)
      meadow.vertex(px+.28*leanX+bx*.64,y+.62*q,pz+.28*leanZ+bz*.64,u,.39)
      meadow.vertex(px+.28*leanX-bx*.64,y+.62*q,pz+.28*leanZ-bz*.64,u,.39)
      meadow.vertex(px+leanX,y+q,pz+leanZ,u,1.)
      meadow.quad(l,l+1,l+2,l+3)
      meadow.triangle(l+3,l+2,l+4)
    }
  }
  const ao=new T.DataTexture(contact,aoSize,aoSize,T.RedFormat)
  ao.generateMipmaps=true
  ao.magFilter=T.LinearFilter;ao.minFilter=T.LinearMipmapLinearFilter;ao.needsUpdate=true
  const seg=156,rings=82,soil=new HighlandBatch(addMesh,1+seg*rings)
  const centre=soil.vertex(0,-.015,0)
  for(let j=0;j<rings;j++){
    const d=17.6*pow((j+1)/rings,1.31),angle=.22*sin(j*9.2)
    for(let i=0;i<seg;i++){
      const a=tau*(i+angle)/seg
      const x=d*cos(a),z=d*sin(a),k=soil.vertex(x,height(x,z),z)
      const next=k+(i===seg-1?1-seg:1)
      if(j===0)soil.triangle(centre,next,k)
      else soil.quad(k-seg,next-seg,next,k)
    }
  }
  soil.bake('Wet Slate',materials.soil(ao))
  stones.bake('Scree',materials.scree())
  meadow.bake('Trawy',materials.meadow(),false)
  const silhouette=pineAtlas(rnd,rand)
  const treeCount=2570,trees=new HighlandBatch(addMesh,treeCount*4)
  const shift=new Float32Array(treeCount*12)
  for(let i=0;i<treeCount;i++){
    const a=rand(0,tau),r=rand(10.3,17.4)
    const x=r*cos(a),z=r*sin(a)
    const forest=fb(.19*x+13.22,z*.19+2)
    if(forest<.32)continue
    const base=height(x,z)-.72
    const h=rand(1.74,5.92)*(.22+.89*forest)*(.42+.64*ease(11.,16.8,r))
    const b=rnd()*4|0,edge=rand(.175,.31)
    // Compute the billboard shift in double precision before storing the
    // endpoints, matching the original camera-facing silhouette.
    const width=2*h*edge,left=x-.5*width,right=x+.5*width
    const ix=trees.vertex(left,base,z,b+.01,0)
    trees.vertex(right,base,z,b+.99,0)
    trees.vertex(right,base+h,z,b+.99,1)
    trees.vertex(left,base+h,z,b+.01,1)
    trees.quad(ix,ix+1,ix+2,ix+3)
    const w=(right-left)*.5
    for(let j=0;j<4;j++)shift[(ix+j)*3]=(j===1||j===2?w:-w)
  }
  const firs=trees.bake('Misty Forest',materials.pines(silhouette),false)
  firs.geometry.setAttribute('normal',new T.BufferAttribute(shift.slice(0,trees.count*3),3))
  // Broken fog and thin descending shafts, in two successive air layers.
  for(let j=0;j<2;j++){
    const mist=addMesh('Valley Mist',new T.CylinderGeometry(11+j*7.8,11+j*7.8,16,96,1,true),materials.mist())
    mist.renderOrder=-2-j
  }
  // A valley for great creatures: the ridges move away and grow, and what
  // covers the small clearing stays behind. middle [x, z]: what they stand round.
  const near=group.children.filter(o=>o!==sky&&o.name!=='Ridge')
  function setWide(across=1,high=across,middle=[0,0]){
    materials.wide.set(across,high);materials.centre.set(...middle as [number,number,number])
    for(const o of near)o.visible=across<=1
  }
  return {group,update,setMood,setPlatform,setWide}
}

function makeRidges(addMesh,materials,n,fb){
  // Broken ridgelines with long erosional gullies, each silhouette sampled
  // independently. The procedural rock grain stays locked to world space.
  const W=832,H=15,BACK=9
  const massifs=new HighlandBatch(addMesh,3*W*(H+BACK+2))
  function ridge(a,t,j,x,z){
    const off=12.4*j+53
    const A=fb(x*3.1+off,z*3.1-9.2*j)
    const valley=1-.6*ease(.7,1.,-z)*ease(.55,.14,abs(x))
    const b=a+j*.51
    const crags=abs(n(x*21+off+t*2,z*21+t*3)-.5)
    const boulders=n(x*72+off+t*4,z*72+t*7)
    const seams=n(x*135+off+t*2,z*135+t*9)
    const canals=abs(n(x*49+off+t*2,z*49+t*5)-.5)
    const h=(max(.0,A-.37)*1.7+.23)*(.78+.36*sin(b*6.+1.9*j))+.29*crags+.11*boulders+.06*seams+.17*canals
    return h*valley
  }
  for(let j=0;j<3;j++){
    const top=[9.4,14.7,21.8][j],offset=[12,21,34][j],reach=[11,14,16][j]
    const off=j*12.7
    let prev=0
    for(let r=0;r<=H;r++){
      const t=r/H,slope=pow(t,1.19),base=offset+reach*t
      const start=massifs.count
      for(let i=0;i<W;i++){
        const a=tau*(i+.33*sin(r*2.82+i))/W,x=cos(a),z=sin(a)
        const rise=ridge(a,t,j,x,z)
        const y=-2.2+(top*rise+2.7)*slope+(.57*fb(x*20+off+t*3,z*20-2*t)-.24)
        const radius=base+3.1*n(7*x+off,7*z)+5.4*(rise-.57)+.27*n(x*93,z*93)
        massifs.vertex(radius*x,y,radius*z,j,t)
        if(r!==0){let k=(i+1)%W;massifs.quad(prev+i,prev+k,start+k,start+i)}
      }
      prev=start
    }
    // The far side falls away behind the crest. Nobody in the valley sees it,
    // but a camera that flies over the ridge finds a whole mountain. The crest
    // has vertices of its own here, so its look from the valley stays.
    const crest=prev,deep=[8,10,11][j]
    for(let r=0;r<=BACK;r++){
      const q=r/BACK,start=massifs.count
      for(let i=0;i<W;i++){
        const p=(crest+i)*3,x0=massifs.positions[p],y0=massifs.positions[p+1],z0=massifs.positions[p+2],far=hypot(x0,z0),x=x0/far,z=z0/far
        const spur=abs(n(x*17+off+q*2,z*17-q)-.5),rough=ease(0.,.3,q)*ease(1.,.7,q)*(4.6*spur+1.5*n(x*61+off+q*5,z*61+q*4)+.7*n(x*140+off+q*9,z*140)-2.2)
        const radius=far+deep*q+1.1*rough
        massifs.vertex(radius*x,-5+(y0+5)*pow(1-q,1.3)+rough,radius*z,j,1)
        if(r!==0){let k=(i+1)%W;massifs.quad(prev+i,prev+k,start+k,start+i)}
      }
      prev=start
    }
  }
  massifs.bake('Ridge',materials.ridge())
}
