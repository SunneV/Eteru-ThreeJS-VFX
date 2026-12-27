// Curved pieces for hulls that are not cut from plates. Every form is one
// closed component of the batch, so a wreck still breaks along its edges.
const {cos,sin,hypot,PI}=Math

// The same dock with everything set down to one side of the keel.
export function aside(d,dz){
  const far=([x,y,z,...rest])=>[x,y,z+dz,...rest]
  const shift=b=>({...b,loft:(c,...rows)=>b.loft(c,...rows.map(far)),plate:(c,cut,...p)=>b.plate(c,cut,...p.map(far)),
    facets:(c,p,n)=>b.facets(c,p.map(far),n),panel:(c,x,y,z,...size)=>b.panel(c,x,y,z+dz,...size)})
  return {...shift(d),lights:shift(d.lights),
    nozzle:(x,y,z,r,bell)=>d.nozzle(x,y,z+dz,r,bell&&((px,py,pz,pr)=>bell(px,py,pz-dz,pr)))}
}

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}

// Catmull-Rom through any rows of numbers: centres and radii together.
export function curve(rows,steps){
  const out=[],n=rows.length-1
  for(let i=0;i<=steps;i++){
    const s=i/steps*n,k=Math.min(n-1,Math.floor(s)),u=s-k
    const [a,b,c,d]=[rows[Math.max(0,k-1)],rows[k],rows[k+1],rows[Math.min(n,k+2)]]
    out.push(b.map((v,j)=>.5*(2*v+(c[j]-a[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(3*v-a[j]-3*c[j]+d[j])*u*u*u)))
  }
  return out
}

// Rows of points become a skin. The normals follow the finished surface,
// taper included. Mirrored rows need no special winding.
export function skin(d,color,rows,centres,{closed=false,smooth=true}={}){
  const m=rows.length,n=rows[0].length
  const ring=i=>closed?(i+m)%m:Math.max(0,Math.min(m-1,i))
  // The rows wind one way throughout, so the enclosed volume tells which.
  let volume=0
  const raw=rows.map((row,i)=>row.map((p,j)=>{
    const along=sub(rows[ring(i+1)][j],rows[ring(i-1)][j])
    const around=sub(row[(j+1)%n],row[(j+n-1)%n])
    const v=cross(along,around)
    volume+=dot(v,sub(p,centres[i]))
    return unit(v)
  }))
  const normals=volume<0?raw.map(row=>row.map(v=>v.map(k=>-k))):raw
  const points=[],bends=[]
  const add=(p,a,b)=>{
    const face=cross(sub(p[1],p[0]),sub(p[2],p[0]))
    if(hypot(...face)<1e-9)return
    const flip=dot(face,b)<0
    for(const k of flip?[0,2,1]:[0,1,2]){points.push(p[k]);bends.push(...a[k])}
  }
  for(let i=0;i<(closed?m:m-1);i++)for(let j=0;j<n;j++){
    const k=ring(i+1),l=(j+1)%n
    const [a,b,c,e]=[rows[i][j],rows[i][l],rows[k][j],rows[k][l]]
    const [na,nb,nc,ne]=[normals[i][j],normals[i][l],normals[k][j],normals[k][l]]
    add([a,b,c],[na,nb,nc],na.map((v,q)=>v+nb[q]+nc[q]))
    add([c,b,e],[nc,nb,ne],nc.map((v,q)=>v+nb[q]+ne[q]))
  }
  if(!closed)for(const [i,o] of [[0,1],[m-1,m-2]]){
    const out=unit(sub(centres[i],centres[o]))
    for(let j=0;j<n;j++)add([centres[i],rows[i][j],rows[i][(j+1)%n]],[out,out,out],out)
  }
  d.facets(color,points,smooth?bends:null)
}

// Sections across the keel: [x, height, offset, half-height, half-width].
export function tube(d,color,{sides=16,smooth=true,steps=0,turn=0},...sections){
  const list=steps?curve(sections,steps):sections
  const rows=list.map(([x,y,z,h,w])=>Array.from({length:sides},(_,j)=>{
    const a=(j+turn)/sides*2*PI
    return [x,y+Math.max(.002,h)*cos(a),z+Math.max(.002,w)*sin(a)]
  }))
  skin(d,color,rows,list.map(r=>r.slice(0,3)),{smooth})
}

// A curved plate over a round hull, open where its neighbour begins. Rows
// are [x, height, half-height, half-width, half-angle]; `face` is the
// direction it covers, 0 at the crown, in half turns.
export function petal(d,color,{face,sides=7,steps=0,thick=.07,smooth=true},...sections){
  const list=steps?curve(sections,steps):sections,centres=[]
  const rows=list.map(([x,y,h,w,open])=>{
    const at=(a,k)=>[x,y+(h+k)*cos(a),(w+k)*sin(a)],mid=face*PI
    centres.push(at(mid,-.5*thick))
    const arc=Array.from({length:sides},(_,j)=>mid+Math.max(.004,open)*(2*j/(sides-1)-1))
    return [...arc.map(a=>at(a,0)),...arc.reverse().map(a=>at(a,-thick))]
  })
  skin(d,color,rows,centres,{smooth})
}

// An elliptic section carried along a path: [x, y, z, thickness, chord].
// Thickness lies on the side of `up`, the chord across it.
export function sweep(d,color,{sides=10,smooth=true,steps=0,up=[0,1,0],closed=false,turn=0},...path){
  const list=steps?curve(path,steps):path,m=list.length
  const at=i=>list[closed?(i+m)%m:Math.max(0,Math.min(m-1,i))]
  const rows=list.map((p,i)=>{
    const t=unit(sub(at(i+1),at(i-1))),n=unit(sub(up,t.map(v=>v*dot(up,t)))),b=cross(t,n)
    const [,,,h,w]=p
    return Array.from({length:sides},(_,j)=>{
      const a=(j+turn)/sides*2*PI,u=Math.max(.002,h)*cos(a),v=Math.max(.002,w)*sin(a)
      return [p[0]+n[0]*u+b[0]*v,p[1]+n[1]*u+b[1]*v,p[2]+n[2]*u+b[2]*v]
    })
  })
  skin(d,color,rows,list.map(r=>r.slice(0,3)),{smooth,closed})
}

export const pipe=(d,color,r,points,{sides=6,steps=points.length*3}={})=>
  sweep(d,color,{sides,steps,up:[.13,.21,.97]},...points.map(p=>[...p,r,r]))

// A hoop across the keel, or a part of one. `long` is its size along the
// ship, `deep` across the rim. `lean` tips the crown aft.
export function hoop(d,color,{x,y=0,z=0,r,long,deep,from=0,to=2,steps=48,sides=8,lean=0,flat=1,smooth=true}){
  const whole=to-from>=2,n=whole?steps:steps+1
  const rows=[],centres=[]
  for(let i=0;i<n;i++){
    const a=(from+(to-from)*i/steps)*PI,c=cos(a),s=sin(a)*flat
    const end=whole?1:Math.min(1,.12+1.6*Math.max(0,Math.sin(PI*i/steps))**.6)
    const point=q=>[x-lean*q*c,y+q*c,z+q*s]
    rows.push(Array.from({length:sides},(_,j)=>{
      const b=(j+.5)/sides*2*PI,p=point(r+deep*end*cos(b))
      p[0]+=long*end*sin(b)
      return p
    }))
    centres.push(point(r))
  }
  skin(d,color,rows,centres,{closed:whole,smooth})
}
