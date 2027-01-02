import * as T from 'three'

// Closed forms of the two styles that no shipyard plates: a smooth sleeve
// along a curved spine and a cut stone. Both only return triangles with a
// baked shade. The drydock turns them into pieces of one hull.
const {PI,sin,cos,abs,max,min}=Math
export const round=(n):number[][] & {hollow?:boolean}=>Array.from({length:n},(_,i)=>[sin(2*PI*i/n),cos(2*PI*i/n)])
// A shell plate: the outer arc over the back and the inner arc returning
// under it. `reach` is the half angle from the crest, `wall` the thickness.
export function scute(n,reach,wall){
  const arc=(r,i)=>{const a=reach*(2*i/n-1);return [r*sin(a),r*cos(a)]}
  const rim=[...Array.from({length:n+1},(_,i)=>arc(1,i)),...Array.from({length:n-1},(_,i)=>arc(1-wall,n-1-i))]
  return Object.assign(rim,{hollow:true})
}

function spline(rows,steps){
  if(steps<2)return rows
  const out=[],at=i=>rows[max(0,min(rows.length-1,i))]
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<steps;k++){
    const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],u=k/steps
    out.push(b.map((v,n)=>v+.5*u*(c[n]-a[n]+u*(2*a[n]-5*v+4*c[n]-d[n]+u*(3*(v-c[n])+d[n]-a[n])))))
  }
  return [...out,rows.at(-1)]
}

// Sections are [x,y,z,half-height,half-width] as in a loft. The rings turn
// with the spine. Options: sides or rim, steps between two sections, sway of
// the tip, base (1: the whole piece sways like its tip), light inside, jaw travel, seed, up and the darkness of the belly.
export function sleeve({sides=10,rim=round(sides),steps=3,sway=0,stiff=1.7,base=0,light=0,gape=0,seed=0,up=[0,1,0],belly=.5}={},sections){
  const rows=spline(sections,steps).map(r=>[...r.slice(0,3),max(.0006,r[3]),max(.0006,r[4])])
  const points=rows.map(r=>new T.Vector3(...r)),count=rows.length,n=rim.length
  const along=new T.Vector3(),side=new T.Vector3(),raise=new T.Vector3(...up)
  const axes=[],rings=[],lengths=[0]
  for(let i=0;i<count;i++){
    along.subVectors(points[min(i+1,count-1)],points[max(i-1,0)]).normalize()
    side.crossVectors(along,raise).normalize()
    raise.crossVectors(side,along).normalize()
    if(i)lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]))
    const [,,,h,w]=rows[i]
    axes.push(along.clone())
    rings.push(rim.map(([u,v])=>points[i].clone().addScaledVector(raise,v*h).addScaledVector(side,u*w)))
  }
  const shades=rim.map(([,v],j)=>1.02-belly*(.5-.5*v)-(rim.hollow&&j>n/2?.42:0))
  const normals=rings.map((ring,i)=>ring.map((q,j)=>{
    const out=ring[(j+1)%n].clone().sub(ring[(j+n-1)%n]).normalize()
    out.cross(rings[min(i+1,count-1)][j].clone().sub(rings[max(i-1,0)][j]).normalize())
    if(out.lengthSq()<.0004)out.copy(axes[i]).multiplyScalar(i?1:-1)
    return out.normalize()
  }))
  const faces=[],data={normals:[],limbs:[],grains:[]}
  // Whole lanes close the vein pattern on the crest.
  const lanes=max(2,Math.round(4.6*max(...rows.map(r=>r[3]+r[4])))),total=lengths.at(-1)
  function put(q,normal,i,j){
    const s=lengths[i]/total
    data.normals.push(normal.x,normal.y,normal.z)
    data.limbs.push(sway*(base+(1-base)*s)**stiff,light,seed,gape*s)
    data.grains.push(j/n*lanes,lengths[i])
    return q.toArray()
  }
  const corner=(i,j)=>put(rings[i][j%n],normals[i][j%n],i,j)
  for(let i=1;i<count;i++)for(let j=0;j<n;j++){
    const shade=(shades[j]+shades[(j+1)%n])*.5
    faces.push([corner(i-1,j),corner(i-1,j+1),corner(i,j),shade],[corner(i,j),corner(i-1,j+1),corner(i,j+1),shade])
  }
  for(const i of [0,count-1])if(max(rows[i][3],rows[i][4])>.004){
    const cap=axes[i].clone().multiplyScalar(i?1:-1)
    const face=(q,shade)=>faces.push([...(i?q:q.toReversed()).map(m=>put(m<0?points[i]:rings[i][m],cap,i,max(0,m))),shade])
    // A shell plate is hollow: close its cut from arc to arc.
    if(rim.hollow)for(let j=0;j<n/2;j++){
      const inner=n-j-1,last=(n-j)%n
      if(inner!==j+1)face([j,j+1,inner],.6)
      if(last!==j)face([j,inner,last],.6)
    }
    else for(let j=0;j<n;j++)face([-1,j,(j+1)%n],.7)
  }
  return {faces,...data}
}

// Brute force is enough for a dozen corners. Every supporting plane gives
// one facet, even when more than three corners share it.
export function crystal(points){
  const v=points.map(p=>new T.Vector3(...p)),faces=[],seen=new Set()
  const normal=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  const size=new T.Box3().setFromPoints(v).getSize(a).length(),slack=size*1e-5
  function facet(i,j,k){
    normal.crossVectors(a.subVectors(v[j],v[i]),b.subVectors(v[k],v[i]))
    if(normal.length()<slack*size)return
    normal.normalize()
    const d=v.map(p=>a.subVectors(p,v[i]).dot(normal))
    const above=d.some(x=>x>slack)
    if(above&&d.some(x=>x<-slack))return
    if(above)normal.negate()
    const flat=v.map((_,n)=>n).filter(n=>abs(d[n])<=slack),key=flat.join()
    if(seen.has(key))return
    seen.add(key)
    const hub=flat.reduce((sum,n)=>sum.add(v[n]),new T.Vector3()).divideScalar(flat.length)
    const right=v[flat[0]].clone().sub(hub).normalize(),over=normal.clone().cross(right)
    const turn=n=>Math.atan2(a.subVectors(v[n],hub).dot(over),a.dot(right))
    const ring=flat.map(n=>[turn(n),n]).sort((x,y)=>x[0]-y[0]).map(x=>v[x[1]].toArray())
    for(let m=1;m<ring.length-1;m++)faces.push([ring[0],ring[m],ring[m+1],.86+.14*normal.y])
  }
  for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)for(let k=j+1;k<v.length;k++)facet(i,j,k)
  return faces
}
