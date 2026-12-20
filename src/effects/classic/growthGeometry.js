import * as T from 'three'

const {sin,cos,pow,PI,abs,max,sqrt}=Math
const heights=[0,.084,.162,.52,.694,.754,.802,.953,1]
const widths=[.82,.97,1,.952,.9,.855,.711,.207,.007]
const blade=Array.from({length:11},(_,l)=>{
  const along=l/10
  return {along,size:pow(max(0,sin(PI*along)),.87)*(.27+.029*(l%2)),lift:.44*sin(along*2.7)}
})

function buffers(vertices,triangles){
  const position=new T.Float32BufferAttribute(3*vertices,3)
  const uv=new T.Float32BufferAttribute(2*vertices,2)
  const Index=vertices>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
  const index=new Index(triangles*3,1)
  let vertex=0,face=0
  function put(x,y,z,u,v){
    position.setXYZ(vertex,x,y,z)
    uv.setXY(vertex++,u,v)
  }
  function triangle(a,b,c){
    index.array[face++]=a;index.array[face++]=b;index.array[face++]=c
  }
  function surface(){
    const geo=new T.BufferGeometry()
    geo.setIndex(index);geo.setAttribute('position',position);geo.setAttribute('uv',uv)
    geo.computeVertexNormals()
    return geo
  }
  return {put,triangle,surface}
}

function stem(ctx,spec,i){
  const {cinematic,tau,hash,rnd}=ctx
  const {vines,wall,roots,blossom,prison,spire,count}=spec
  const point=new T.Vector3()
  const a=i*2.39996,spread=wall?.33:1.55
  const r=spread*sqrt(i/count),h=i===0&&!wall?4.18:(wall?2.45:.95)+rnd()*(wall?.85:2.33)
  const width=(vines?.14:wall?.36:i?.43:.78)*(.76+.46*rnd())*(cinematic?(vines?.76:wall?1.18:.82):1)
  const sway=cinematic?hash(i*147+31)-.5:0
  const f=wall?4.2*(i/(count-1)-.5):cos(a)*r
  const z=sin(a)*r
  const path=(v,off,R)=>{
    if(blossom){
      // A bent elliptical cross-section gives each petal an individual
      // keel. Successive whorls become taller toward the pistil.
      const rank=i/count,radial=rank**.75
      const ribbon=pow(max(.00001,sin(PI*v)),.74)
      const breadth=(.43+.4*radial)*ribbon
      const turn=a+.29*v
      const lateral=breadth*cos(off)
      const bulge=sin(off)*breadth*.29+.19*ribbon*abs(cos(off))
      const spread=(.12+2.63*radial)*v**1.41+bulge
      const rise=.16+(4.5-2.67*radial)*v+.61*sin(PI*v)*(1.-1.8*radial)+.17*bulge
      return point.set(spread*cos(turn)-lateral*sin(turn),rise,spread*sin(turn)+lateral*cos(turn))
    }
    if(prison){
      const ring=1.89+.31*sin(PI*v)-.71*v*v*v
      const yaw=i*tau/count+.11*sin(PI*v)
      return point.set(ring*cos(yaw)+R*cos(off),h*v-.012,ring*sin(yaw)+R*sin(off))
    }
    if(spire){
      const high=i===0
      const spread=high?0:.88+v*.63
      const radius=R*(high?1.27:.66)
      return point.set(spread*cos(a)+radius*cos(off),v*h*(high?1.1:.51)-.012,spread*sin(a)+radius*sin(off))
    }
    const coil=roots?2.4:5.86
    const x=f+(vines?(.43+.14*i/count)*(cos(a+v*coil)-cos(a)):f*.41*v)
    const y=z+(vines?.5*(sin(a+v*coil)-sin(a+1)):z*.5*v)
    const bend=cinematic?(vines?.15*sin(v*10.+a)*sin(2.95*v):sway*v*.71):0
    const wobble=cinematic?1.+.117*sin(off*2.+a):1
    return point.set(x+bend+cos(off)*R*wobble,h*v-.012,y+sin(off)*R*wobble+bend*.51)
  }
  return {path,a,width}
}

function stemRings(ctx,spec,stem,i,base,{put,triangle}){
  const {tau,cinematic,hash}=ctx
  const {vines,blossom,energy,molten,count,steps,sides}=spec
  const {a,width,path}=stem,profile=!(blossom||vines||energy||molten)
  for(let j=0;j<=steps;j++){
    const v=profile?heights[j]:j/steps
    const radius=width*(molten||energy?1.-.86*v**2:vines?1-v*v:blossom?0:widths[j])
    const start=base+j*sides,beveled=cinematic&&profile&&j>0&&j<8
    for(let l=0;l<sides;l++){
      const ang=tau*l/sides+a
      const bevel=beveled?.031*(hash(i*235+j*21+l*3)-.5):0
      const p=path(v+bevel,ang,radius)
      put(p.x,p.y,p.z,i/count,v)
      if(!j)continue
      const first=start+l,next=start+(l+1)%sides
      triangle(first-sides,first,next);triangle(next,next-sides,first-sides)
    }
  }
}

// Raised central rib, serrated blade and bowed silhouette on each leaf.
function detailedLeaves({hash},{leafCount},{path,a},i,base,{put,triangle}){
  for(let j=0;j<leafCount;j++){
    const v=.10+.82*hash(j*7+i*83),ang=a+2.39996*j
    const root=path(v,ang,0),c=cos(ang),s=sin(ang)
    const length=(.29+hash(i+j*97)*.37)*(leafCount===10?.72:1)
    const droop=hash(i+92*j)*.68-.14
    for(let l=0;l<blade.length;l++){
      const {along,size,lift}=blade[l],k=base+(j*blade.length+l)*3
      const horiz=along+.033*sin(ang*3+along*6),rise=lift+along*droop
      const x=horiz*c,z=horiz*s,edge=root.y+length*(rise-size*.39)
      put(root.x+length*(x+size*s),edge,root.z+length*(z-size*c),1.5,along)
      put(root.x+length*x,root.y+length*rise,root.z+length*z,2,along)
      put(root.x+length*(x-size*s),edge,root.z+length*(z+size*c),2.5,along)
      if(l>0){
        triangle(k-3,k,k-2);triangle(k-2,k,k+1)
        triangle(k-2,k+1,k-1);triangle(k-1,k+1,k+2)
      }
    }
  }
}

function simpleLeaves({rnd},{count,leafCount},{path,a},i,base,{put,triangle}){
  function tip(p,v){put(p.x,p.y,p.z,i/count,v)}
  for(let j=0;j<leafCount;j++){
    const u=.19+.78*rnd(),ang=a+2.42*j,s=.34+rnd()*.29,k=base+j*4
    tip(path(u,ang,0),.3);tip(path(u+.06,ang-.58,s*.57),.61)
    tip(path(u+.1,ang,s),.97);tip(path(u+.036,ang+.66,s*.55),.46)
    triangle(k,k+1,k+3);triangle(k+3,k+1,k+2)
  }
}

export function growthGeometry(ctx,shape){
  const {vines,count,sides,blossom,molten,energy}=shape
  const {detail,cinematic,recipe}=ctx
  const steps=blossom?(detail?31:16):molten||energy?24:vines?(cinematic?39:24):8
  const leafCount=!vines?0:cinematic?(recipe.sparseLeaves?10:29):12
  const rings=(steps+1)*sides,stride=rings+leafCount*(cinematic?3*blade.length:4)
  const triangles=2*steps*sides+leafCount*(cinematic?4*(blade.length-1):2)
  const buffer=buffers(count*stride,count*triangles),spec={...shape,steps,leafCount}
  const leaves=cinematic?detailedLeaves:simpleLeaves
  for(let i=0;i<count;i++){
    const branch=stem(ctx,spec,i),base=stride*i
    stemRings(ctx,spec,branch,i,base,buffer)
    if(vines)leaves(ctx,spec,branch,i,base+rings,buffer)
  }
  return buffer.surface()
}
