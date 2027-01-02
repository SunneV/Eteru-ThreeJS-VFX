import * as T from 'three'
import {buildGeometry} from '../geometry/index.js'

// Closed bodies for rigid copies. All stand on y=0 and grow to y=1 unless
// noted, with flat facets where the material breaks along planes.
function faceted(points,faces){
  const out=[]
  for(const face of faces)for(const i of face)out.push(...points[i])
  const g=buildGeometry({position:[out,3]})
  g.computeVertexNormals()
  return g
}

// Marks the creases of a faceted body, so its paint can draw thin edges.
// Each corner of a triangle carries its distance to the opposite side; a side
// between two nearly level faces does not count as a crease.
export function creased(source,level=.95){
  const g=source.index?source.toNonIndexed():source,p=g.attributes.position,n=g.attributes.normal
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join()
  const sides=new Map(),rim=new Float32Array(p.count*3).fill(1)
  const sideOf=(a,b)=>{const x=key(a),y=key(b);return x<y?x+'|'+y:y+'|'+x}
  const each=visit=>{for(let i=0;i<p.count;i+=3)for(let c=0;c<3;c++)visit(sideOf(i+(c+1)%3,i+(c+2)%3),i,c)}
  each((side,i)=>sides.set(side,[...(sides.get(side)??[]),i]))
  each((side,i,c)=>{
    const sharp=sides.get(side).every(j=>j===i||n.getX(i)*n.getX(j)+n.getY(i)*n.getY(j)+n.getZ(i)*n.getZ(j)<level)
    if(sharp)for(const corner of [(c+1)%3,(c+2)%3])rim[(i+corner)*3+c]=0
  })
  g.setAttribute('rim',new T.BufferAttribute(rim,3))
  return g
}

// A crystal has unequal sides, a slightly leaning shoulder and a chisel tip.
export function crystal(roll,{sides=6,radius=.16,shoulder=.68,rings=1}={}){
  const points=[],faces=[]
  const angles=Array.from({length:sides},(_,i)=>(i+roll.range(-.24,.24))/sides*Math.PI*2)
  const reach=angles.map(()=>radius*roll.range(.72,1.2))
  const lean=[roll.range(-.3,.3)*radius,roll.range(-.3,.3)*radius]
  const ring=(y,scale,cut)=>angles.forEach((a,i)=>points.push([
    lean[0]*y+Math.cos(a)*reach[i]*scale,y+cut*Math.cos(a+1.1),lean[1]*y+Math.sin(a)*reach[i]*scale]))
  for(let r=0;r<=rings;r++)ring(shoulder*r/rings,.74+.26*Math.sin(Math.PI*(.18+.5*r/rings)),r===rings?.07:0)
  const tip=points.push([lean[0]+roll.range(-.25,.25)*radius,1,lean[1]+roll.range(-.25,.25)*radius])-1
  const foot=points.push([0,0,0])-1
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    for(let r=0;r<rings;r++){
      const a=r*sides,b=a+sides
      faces.push([a+i,b+i,a+j],[a+j,b+i,b+j])
    }
    faces.push([rings*sides+i,tip,rings*sides+j],[foot,i,j])
  }
  return creased(faceted(points,faces))
}

// A crystal that can break: three closed sections (part 0 to 2) meet in
// slanted cuts. `sectionHeart` holds the height each section turns around.
export const sectionHeart='float sectionHeart(float part){return part<.5?.17:part<1.5?.5:.8;}\n'
// How a splintered body falls apart: s seconds after the break its sections
// turn about their hearts (in the unit body) and drop away (in metres).
export const sectionBreak=sectionHeart+`
void sectionTurn(inout vec3 p,inout vec3 n,float sec,float s,float id){
  mat2 k=spun((id-.5)*s*2.6*(.4+sec)),m=spun((fract(id*9.)-.5)*s*2.2*(.4+sec));
  float heart=sectionHeart(sec);
  p.y-=heart;
  p.xy=k*p.xy;n.xy=k*n.xy;p.yz=m*p.yz;n.yz=m*n.yz;
  p.y+=heart;
}
vec3 sectionDrop(float sec,float s,float id){return vec3((id-.5)*s*.8*sec,-4.2*s*s,(fract(id*7.)-.5)*s*.8*sec);}
`
export function splintered(roll,{sides=6,radius=.16}={}){
  const angles=Array.from({length:sides},(_,i)=>(i+roll.range(-.24,.24))/sides*Math.PI*2)
  const reach=angles.map(()=>radius*roll.range(.72,1.2)),slant=[0,1,2].map(()=>[roll.range(-.09,.09),roll.range(-.09,.09)])
  const level=(y,scale,k)=>angles.map((a,i)=>[Math.cos(a)*reach[i]*scale,y+(k<0?0:slant[k][0]*Math.cos(a)+slant[k][1]*Math.sin(a)),Math.sin(a)*reach[i]*scale])
  const levels=[level(0,.72,-1),level(.34,1,0),level(.66,.76,1),[[roll.range(-.3,.3)*radius,1,roll.range(-.3,.3)*radius]]]
  const skins=[],caps=[]
  for(let s=0;s<3;s++){
    const low=levels[s],high=levels[s+1],n=sides,foot=n+high.length,top=foot+1,middle=l=>[0,l.reduce((a,p)=>a+p[1],0)/l.length,0]
    const points=[...low,...high,middle(low),middle(high)],faces=[],lids=[]
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      lids.push([foot,i,j])
      if(high.length>1){
        faces.push([i,n+i,j],[j,n+i,n+j])
        lids.push([top,n+j,n+i])
      }else faces.push([i,n,j])
    }
    skins.push(faceted(points,faces))
    caps.push(faceted(points,lids))
  }
  // The cuts stay unseen until the sections part.
  return merged([creased(joined(skins)),joined(caps)])
}

// A crystal split from the tip to the foot along the plane x=0. Part 0 is the
// half at -x and 1 the one at +x, 2 and 3 are their broken faces.
export function cloven(roll,options){
  const p=crystal(roll,options).attributes.position,skins=[[],[]],cut=new Map()
  for(let i=0;i<p.count;i+=3)for(const half of [0,1]){
    const side=half*2-1,face=[0,1,2].map(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k)]),kept=[]
    face.forEach((a,k)=>{
      const b=face[(k+1)%3]
      if(a[0]*side>=0)kept.push(a)
      if(a[0]*b[0]<0){const t=a[0]/(a[0]-b[0]),c=a.map((v,j)=>j?v+(b[j]-v)*t:0);kept.push(c);cut.set(c.map(v=>Math.round(v*1e4)).join(),c)}
    })
    for(let k=2;k<kept.length;k++)skins[half].push(...kept[0],...kept[k-1],...kept[k])
  }
  // The cut of a convex body is convex: a fan round its middle closes it.
  const rim=[...cut.values()],middle=[0,1,2].map(k=>rim.reduce((a,c)=>a+c[k],0)/rim.length)
  rim.sort((a,b)=>Math.atan2(a[1]-middle[1],a[2]-middle[2])-Math.atan2(b[1]-middle[1],b[2]-middle[2]))
  const face=half=>rim.flatMap((a,i)=>{const b=rim[(i+1)%rim.length];return half?[...middle,...b,...a]:[...middle,...a,...b]})
  const flat=list=>{const g=buildGeometry({position:[list,3]});g.computeVertexNormals();return g}
  return merged([...skins.map(v=>creased(flat(v))),flat(face(0)),flat(face(1))],(g,i,index)=>index)
}

// A block with cut edges, centred on the origin. `taper` narrows its top, no
// bevel gives a plain box for far views.
export function block({size=[1,1,1],bevel=.06,taper=1}){
  const half=size.map(s=>s/2),points=[],faces=[],index=new Map()
  const corner=(sx,sy,sz,axis)=>{
    const id=[sx,sy,sz,axis].join()
    if(!index.has(id)){
      const p=[sx,sy,sz].map((s,k)=>s*(half[k]-(k===axis?0:bevel))),narrow=sy>0?taper:1
      index.set(id,points.push([p[0]*narrow,p[1],p[2]*narrow])-1)
    }
    return index.get(id)
  }
  // Every face is turned to look away from the centre.
  const face=(...ids)=>{
    const [a,b,c]=ids.map(i=>new T.Vector3(...points[i])),n=b.clone().sub(a).cross(c.clone().sub(a))
    const out=n.dot(a.clone().add(b).add(c))<0?[...ids].reverse():ids
    for(let i=1;i<out.length-1;i++)faces.push([out[0],out[i],out[i+1]])
  }
  const signs=[-1,1]
  for(let k=0;k<3;k++)for(const s of signs){
    const at=(u,v)=>{const q=[0,0,0];q[k]=s;q[(k+1)%3]=u;q[(k+2)%3]=v;return corner(...q as [number,number,number],k)}
    face(at(-1,-1),at(1,-1),at(1,1),at(-1,1))
  }
  if(bevel)for(let k=0;k<3;k++)for(const u of signs)for(const v of signs){
    const i=(k+1)%3,j=(k+2)%3,at=(s,axis)=>{const q=[0,0,0];q[k]=s;q[i]=u;q[j]=v;return corner(...q as [number,number,number],axis)}
    face(at(-1,i),at(1,i),at(1,j),at(-1,j))
  }
  if(bevel)for(const x of signs)for(const y of signs)for(const z of signs)face(corner(x,y,z,0),corner(x,y,z,1),corner(x,y,z,2))
  return creased(faceted(points,faces))
}

// A plank with bevelled edges over the square 0..1 in x and z, cut into steps
// along x, so that a pose can bend it into a wedge, an arch or a scroll.
export function slab({steps=6,high=.2,bevel=.04}={}){
  const h=high/2,b=bevel,ring=[[0,-h+b],[0,h-b],[b,h],[1-b,h],[1,h-b],[1,-h+b],[1-b,-h],[b,-h]],points=[],faces=[],n=ring.length
  for(let i=0;i<=steps;i++)for(const [z,y] of ring)points.push([i/steps,y,z])
  for(let i=0;i<steps;i++)for(let k=0;k<n;k++){
    const a=i*n+k,c=i*n+(k+1)%n
    faces.push([a,c,a+n],[c,c+n,a+n])
  }
  for(let k=1;k<n-1;k++)faces.push([0,k+1,k],[steps*n,steps*n+k,steps*n+k+1])
  return creased(faceted(points,faces))
}

// A closed limb swept along points: ribs, horns, roots, fingers, handles.
// `radius(v)` gives the thickness, `flat` squeezes it across the bend.
interface LimbShape {
  sides?:number
  rows?:number
  radius?:(position:number)=>number
  flat?:number
}
export function limb(points:number[][],{sides=7,rows=10,radius=()=>.05,flat=1}:LimbShape={}){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),frames=curve.computeFrenetFrames(rows)
  const position=[],normal=[],index=[]
  for(let r=0;r<=rows;r++){
    const at=curve.getPointAt(r/rows),n=frames.normals[r],b=frames.binormals[r],wide=radius(r/rows)
    for(let i=0;i<=sides;i++){
      const a=i/sides*Math.PI*2,x=Math.cos(a),y=Math.sin(a)
      const out=n.clone().multiplyScalar(x*flat).addScaledVector(b,y)
      position.push(...at.clone().addScaledVector(out,wide).toArray())
      normal.push(...n.clone().multiplyScalar(x/flat).addScaledVector(b,y).normalize().toArray())
    }
  }
  for(let r=0;r<rows;r++)for(let i=0;i<sides;i++){
    const a=r*(sides+1)+i,b=a+sides+1
    index.push(a,a+1,b,a+1,b+1,b)
  }
  for(const [r,turn] of [[0,-1],[rows,1]]){
    const from=r*(sides+1),centre=position.length/3
    position.push(...curve.getPointAt(r/rows).toArray())
    normal.push(...frames.tangents[r].clone().multiplyScalar(turn).toArray())
    for(let i=0;i<sides;i++)index.push(...(turn<0?[centre,from+i+1,from+i]:[centre,from+i,from+i+1]))
  }
  return buildGeometry({position:[position,3],normal:[normal,3]},index)
}

// A stone: a subdivided ball cut by random planes. Centre at the origin.
export function stone(roll,{detail=1,cuts=9,radius=.5}={}){
  const g=new T.IcosahedronGeometry(radius,detail)
  const planes=Array.from({length:cuts},():[T.Vector3,number]=>{
    const n=new T.Vector3(roll.range(-1,1),roll.range(-1,1),roll.range(-1,1)).normalize()
    return [n,radius*roll.range(.6,.92)]
  })
  const p=g.attributes.position,v=new T.Vector3()
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    for(const [n,d] of planes){
      const over=v.dot(n)-d
      if(over>0)v.addScaledVector(n,-over)
    }
    p.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  g.deleteAttribute('uv')
  return creased(g,.9)
}

// A boulder that fills a box: uneven faces, `chips` broken corners, centre at
// the origin. Joints of stone limbs, walls and rubble.
export function boulder(roll,{size=[1,1,1],detail=3,chips=9,rough=.03}={}){
  const half=size.map(v=>v/2),tilt=()=>roll.range(-.16,.16),planes=[]
  for(let k=0;k<3;k++)for(const s of [-1,1]){
    const n=[tilt(),tilt(),tilt()];n[k]=s
    planes.push([new T.Vector3(...n).normalize(),half[k]*roll.range(.9,1.02)])
  }
  for(let i=0;i<chips;i++){
    const n=new T.Vector3(roll.range(-1,1)/half[0],roll.range(-1,1)/half[1],roll.range(-1,1)/half[2]).normalize()
    planes.push([n,(Math.abs(n.x)*half[0]+Math.abs(n.y)*half[1]+Math.abs(n.z)*half[2])*roll.range(.66,.84)])
  }
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,v=new T.Vector3(),a=roll.range(0,9)
  for(let i=0;i<p.count;i++){
    // Directions are spread for flat boxes, then cut at the nearest plane.
    v.fromBufferAttribute(p,i);v.set(v.x*half[0],v.y*half[1],v.z*half[2]).normalize()
    let reach=1e9
    for(const [n,d] of planes){const c=v.dot(n);if(c>1e-3)reach=Math.min(reach,d/c)}
    v.multiplyScalar(reach*(1+rough*Math.sin(v.x*13+a)*Math.sin(v.y*11+a*2)*Math.sin(v.z*12+a*3)*2))
    p.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  g.deleteAttribute('uv')
  return creased(g,.86)
}

// A blade with a ridge or a fuller. `outline(v)` gives the half width along
// the length, `ridge` the thickness at the spine.
export function blade({rows=14,ridge=.022,fuller=.35,outline}){
  const points=[],faces=[]
  const across=[[-1,0],[-fuller,1],[0,.62],[fuller,1],[1,0],[fuller,-1],[0,-.62],[-fuller,-1]]
  for(let r=0;r<=rows;r++){
    const v=r/rows,half=outline(v)
    for(const [x,z] of across)points.push([x*half,v,z*ridge*Math.min(1,half*14)])
  }
  const n=across.length
  for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
    const j=(i+1)%n,a=r*n,b=a+n
    faces.push([a+i,a+j,b+i],[a+j,b+j,b+i])
  }
  return faceted(points,faces)
}

// A turned body from [radius, height] pairs.
export function turned(profile,segments=16){
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments)
  g.deleteAttribute('uv')
  return g
}

// Join parts into one draw. `part` tells the material which body it paints.
export const joined=parts=>merged(parts,(g,i,index)=>index)
export function merged(sources:T.BufferGeometry[],partOf:(g:T.BufferGeometry,i:number,index:number)=>number=(g,i)=>g.attributes.part?.array[i]??0){
  const position=[],normal=[],part=[],rim=[]
  sources.forEach((source,index)=>{
    const g=source.index?source.toNonIndexed():source,count=g.attributes.position.count
    for(let i=0;i<count;i++)part.push(partOf(g,i,index))
    for(let i=0;i<count*3;i++){
      position.push(g.attributes.position.array[i])
      normal.push(g.attributes.normal.array[i])
      rim.push(g.attributes.rim?.array[i]??1)
    }
    if(g!==source)g.dispose()
    source.dispose()
  })
  return buildGeometry({position:[position,3],normal:[normal,3],part:[part,1],rim:[rim,3]})
}

// A closed body lofted along +z through rounded sections
// [z, y, half width, height above, depth below]: heads, hulls, bodies.
export function loft(sections,{sides=12}={}){
  const position=[],index=[],n=sections.length
  for(const [z,y,wide,up,down] of sections)for(let i=0;i<sides;i++){
    const a=i/sides*Math.PI*2,s=Math.sin(a)
    position.push(Math.cos(a)*wide,y+s*(s>0?up:down),z)
  }
  for(let r=0;r<n-1;r++)for(let i=0;i<sides;i++){
    const a=r*sides+i,b=r*sides+(i+1)%sides
    index.push(a,b,a+sides,b,b+sides,a+sides)
  }
  for(const [r,turn] of [[0,1],[n-1,0]]){
    const [z,y,,up,down]=sections[r],middle=position.length/3,from=r*sides
    position.push(0,y+(up-down)*.3,z+(turn?-.3:.3)*Math.min(up,down))
    for(let i=0;i<sides;i++){
      const a=from+i,b=from+(i+1)%sides
      index.push(...(turn?[middle,b,a]:[middle,a,b]))
    }
  }
  const g=buildGeometry({position:[position,3]},index)
  g.computeVertexNormals()
  return g
}

// Bends a body: `at(x,y,z)` returns the new place of a corner. Facets and
// creases stay, the normals follow.
export function reshaped(g,at){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...at(p.getX(i),p.getY(i),p.getZ(i)))
  g.computeVertexNormals()
  return g
}

// The other hand of a body: turned over in x, faces still look outwards.
export function mirrored(source){
  const g=source.index?source.toNonIndexed():source.clone()
  for(const [name,a] of Object.entries<import('three').BufferAttribute>(g.attributes)){
    const s=a.itemSize,v=a.array
    for(let i=0;i<v.length;i+=s*3)for(let c=0;c<s;c++)[v[i+s+c],v[i+2*s+c]]=[v[i+2*s+c],v[i+s+c]]
    if(name==='position'||name==='normal')for(let i=0;i<v.length;i+=s)v[i]*=-1
  }
  return g
}

// A spiked star: a pyramid on every face of a regular body, no two of the
// same length. `points` 0 four, 1 eight, 2 twenty spikes; about 1 in radius.
export function star(roll,{points=2,core=.42,reach=[.72,1.05]}={}){
  const g=new [T.TetrahedronGeometry,T.OctahedronGeometry,T.IcosahedronGeometry][points](core),p=g.attributes.position,all=[],faces=[]
  for(let i=0;i<p.count;i+=3){
    const three=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,i+k)),at=all.length
    const tip=three[0].clone().add(three[1]).add(three[2]).normalize().multiplyScalar(roll.range(...reach))
    all.push(...[...three,tip].map(v=>v.toArray()))
    faces.push([at,at+1,at+3],[at+1,at+2,at+3],[at+2,at,at+3])
  }
  g.dispose()
  return creased(faceted(all,faces))
}

// Places spread evenly over the skin of a body: [x,y,z, nx,ny,nz, part].
// `accept` may refuse one, `apart` keeps them off each other.
export function pointsOn(roll,g,count,{accept=()=>true,apart=0}:{accept?:(point:number[])=>boolean,apart?:number}={}){
  const p=g.attributes.position,n=g.attributes.normal,part=g.attributes.part,at=i=>g.index?g.index.getX(i):i,faces=(g.index?g.index.count:p.count)/3
  const areas=new Float32Array(faces),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  let sum=0
  for(let f=0;f<faces;f++){
    a.fromBufferAttribute(p,at(f*3));b.fromBufferAttribute(p,at(f*3+1)).sub(a);c.fromBufferAttribute(p,at(f*3+2)).sub(a)
    areas[f]=sum+=b.cross(c).length()
  }
  const made=[]
  for(let tries=0;made.length<count&&tries<count*30;tries++){
    const x=roll.next()*sum
    let low=0,high=faces-1
    while(low<high){const mid=(low+high)>>1;if(areas[mid]<x)low=mid+1;else high=mid}
    const u=Math.sqrt(roll.next()),v=roll.next(),w=[1-u,u*(1-v),u*v],ids=[0,1,2].map(k=>at(low*3+k)),blend=(s,k)=>ids.reduce((m,i,j)=>m+s.array[i*3+k]*w[j],0)
    const spot=[0,1,2].map(k=>blend(p,k)),out=new T.Vector3(blend(n,0),blend(n,1),blend(n,2)).normalize()
    const point=[...spot,out.x,out.y,out.z,part?part.array[ids[0]]:0]
    if(accept(point)&&(!apart||made.every(m=>Math.hypot(m[0]-point[0],m[1]-point[1],m[2]-point[2])>apart)))made.push(point)
  }
  return made
}
