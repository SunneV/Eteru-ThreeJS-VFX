import {buildGeometry} from './index.js'

// A living body as one mass. It is given as round cones between joints, each
// tied to a bone; a smooth minimum runs them into each other, so a leg grows
// out of a hip and a horned head out of a neck without a seam. The skin of
// that field is laid out once as a mesh, every corner knows the three bones
// that carry it, and the card only bends it.
// cones: {a,b,ra,rb,bone,blend,wide}: ends, radii, bone, how softly it runs
// into the rest in metres, how much wider than high it is, `flat` how much
// higher than wide. A cone with `cut` is taken out of the others.
// size: length of a mesh cell, box: [low,high] of what is wanted of the body.
const J=8
export function flesh(cones,{size,box,soft=.12}){
  const prim=[...cones.filter(c=>!c.cut),...cones.filter(c=>c.cut)].map(c=>{
    const d=c.b.map((v,k)=>v-c.a[k])
    const wide=c.wide??1,flat=c.flat??1,across=d[0]/wide,up=d[1]/flat
    return {...c,d,l:across*across+up*up+d[2]*d[2]||1e-9,wide,flat,near:Math.max(wide,flat,1/wide,1/flat),blend:c.blend??soft}
  })
  // Distance to one cone. `wide` stretches it across in x.
  const one=(c,x,y,z)=>{
    const px=(x-c.a[0])/c.wide,py=(y-c.a[1])/c.flat,pz=z-c.a[2],dx=c.d[0]/c.wide,dy=c.d[1]/c.flat,u=(px*dx+py*dy+pz*c.d[2])/c.l,h=u<0?0:u>1?1:u
    const ax=px-dx*h,ay=py-dy*h,az=pz-c.d[2]*h
    return Math.sqrt(ax*ax+ay*ay+az*az)-(c.ra+(c.rb-c.ra)*h)
  }
  const field=(list,x,y,z)=>{
    let m=1e3
    for(let i=0;i<list.length;i++){
      const c=list[i],k=c.blend
      let d=one(c,x,y,z)
      if(c.cut){d=-d;const over=d-m;if(over>=k)m=d;else if(over>-k){const h=(k-Math.abs(over))/k;m=Math.max(m,d)+h*h*k*.25}continue}
      const near=m-d
      if(near>=k)m=d
      else if(near>-k){const h=(k-Math.abs(near))/k;m=(near<0?m:d)-h*h*k*.25}
    }
    return m
  }
  const [low,high]=box,count=[0,1,2].map(k=>Math.ceil((high[k]-low[k])/size/J)*J),[nx,ny,nz]=count,sx=nx+1,sy=ny+1
  const values=new Float32Array(sx*sy*(nz+1)).fill(NaN),live=[],reach=size*J*.87
  const at=(i,j,k)=>i+sx*(j+sy*k)
  // Only blocks that the skin runs through are worked out, each with the
  // cones that are near.
  for(let k=0;k<nz;k+=J)for(let j=0;j<ny;j+=J)for(let i=0;i<nx;i+=J){
    const c=[low[0]+(i+J/2)*size,low[1]+(j+J/2)*size,low[2]+(k+J/2)*size]
    const near=prim.filter(p=>one(p,c[0],c[1],c[2])<reach*p.near+p.blend*1.5)
    if(!near.length||Math.abs(field(near,c[0],c[1],c[2]))>reach*1.35)continue
    live.push([i,j,k,near])
    for(let z=k;z<=k+J;z++)for(let y=j;y<=j+J;y++)for(let x=i;x<=i+J;x++){const o=at(x,y,z);if(Number.isNaN(values[o]))values[o]=field(near,low[0]+x*size,low[1]+y*size,low[2]+z*size)}
  }
  const corner=new Map(),position=[],normal=[],bone=[],weight=[],index=[]
  const put=(near,p)=>{
    // Onto the field itself, then the way it rises is the normal.
    let g=[0,1,0]
    for(let turn=0;turn<3;turn++){
      const e=size*.35,[x,y,z]=p,v=turn<2?field(near,x,y,z):0
      g=[(field(near,x+e,y,z)-field(near,x-e,y,z))/(2*e),(field(near,x,y+e,z)-field(near,x,y-e,z))/(2*e),(field(near,x,y,z+e)-field(near,x,y,z-e))/(2*e)]
      const l=g[0]*g[0]+g[1]*g[1]+g[2]*g[2]||1
      if(turn<2)p=p.map((x,k)=>x-g[k]/l*Math.max(-size,Math.min(size,v)))
    }
    const l=Math.hypot(...g)||1,pull=new Map()
    for(const c of near)if(!c.cut){const w=Math.exp(-Math.max(0,one(c,...p as [number,number,number])+.02)/(.16*Math.max(c.ra,c.rb)+.025));pull.set(c.bone,Math.max(pull.get(c.bone)??0,w))}
    const best=[...pull].sort((a,b)=>b[1]-a[1]).slice(0,3)
    while(best.length<3)best.push([best[0][0],0])
    const sum=best.reduce((s,b)=>s+b[1],0)||1
    position.push(...p);normal.push(g[0]/l,g[1]/l,g[2]/l);bone.push(...best.map(b=>b[0]));weight.push(...best.map(b=>b[1]/sum))
    return position.length/3-1
  }
  const near=new Map()
  for(const [i,j,k,list] of live)near.set(at(i,j,k),list)
  const cell=(i,j,k)=>{
    const o=at(i,j,k)
    if(corner.has(o))return corner.get(o)
    let x=0,y=0,z=0,m=0
    const v=(a,b,c)=>values[at(i+a,j+b,k+c)]
    const edge=(a,b)=>{const p=v(...a as Parameters<typeof v>),q=v(...b as Parameters<typeof v>);if((p<0)!==(q<0)){const t=p/(p-q);x+=a[0]+(b[0]-a[0])*t;y+=a[1]+(b[1]-a[1])*t;z+=a[2]+(b[2]-a[2])*t;m++}}
    for(let a=0;a<2;a++)for(let b=0;b<2;b++){edge([0,a,b],[1,a,b]);edge([a,0,b],[a,1,b]);edge([a,b,0],[a,b,1])}
    const list=near.get(at(i-i%J,j-j%J,k-k%J))
    const id=m&&list?put(list,[low[0]+(i+x/m)*size,low[1]+(j+y/m)*size,low[2]+(k+z/m)*size]):-1
    corner.set(o,id)
    return id
  }
  // Blocks run past the box: what lies behind it is left out.
  const end=high.map((v,k)=>Math.ceil((v-low[k])/size-1e-6))
  const quad=(flip,...c)=>{if(c.some(v=>v<0))return;const [a,b,d,e]=flip?c:c.reverse();index.push(a,b,d,a,d,e)}
  for(const [i0,j0,k0] of live)for(let k=k0;k<k0+J;k++)for(let j=j0;j<j0+J;j++)for(let i=i0;i<i0+J;i++){
    if(i>end[0]||j>end[1]||k>end[2])continue
    const s=values[at(i,j,k)]<0
    if(j&&k&&(values[at(i+1,j,k)]<0)!==s)quad(s,cell(i,j-1,k-1),cell(i,j,k-1),cell(i,j,k),cell(i,j-1,k))
    if(i&&k&&(values[at(i,j+1,k)]<0)!==s)quad(s,cell(i-1,j,k-1),cell(i-1,j,k),cell(i,j,k),cell(i,j,k-1))
    if(i&&j&&(values[at(i,j,k+1)]<0)!==s)quad(s,cell(i-1,j-1,k),cell(i,j-1,k),cell(i,j,k),cell(i-1,j,k))
  }
  return buildGeometry({position:[position,3],normal:[normal,3],bone:[bone,3],weight:[weight,3]},index)
}
