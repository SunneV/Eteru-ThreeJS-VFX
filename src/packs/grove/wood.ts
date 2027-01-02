import * as T from 'three'

// Trunk, boughs and twigs as one mesh. A limb is a Catmull-Rom tube with a
// tapered radius; limb 0 also carries the root flare and its flutes.
// Extra attribute: [distance along the limb, limb (twigs from 10), radius].
const TWIG=10

function tube(points,from,to,rings,sides,id,wood,out){
  const curve=new T.CatmullRomCurve3(points),{normals,binormals}=curve.computeFrenetFrames(rings,false)
  const first=out.position.length/3,p=new T.Vector3(),n=new T.Vector3()
  const [flareEnd,flare]=wood.flare,[fluteEnd,depth,twist,falloff]=wood.flute
  for(let i=0;i<=rings;i++){
    const t=i/rings
    curve.getPointAt(t,p)
    let radius=from+(to-from)*Math.pow(t,wood.taper)
    if(id===0&&t<flareEnd)radius+=(1-t/flareEnd)**2*flare
    for(let j=0;j<=sides;j++){
      const angle=j/sides*Math.PI*2
      const groove=id===0&&t<fluteEnd?1+depth*Math.sin(angle*5+t*twist)*Math.pow(1-t/fluteEnd,falloff):1
      n.copy(normals[i]).multiplyScalar(Math.cos(angle)).addScaledVector(binormals[i],Math.sin(angle)).normalize()
      out.position.push(p.x+radius*groove*n.x,p.y+radius*groove*n.y,p.z+radius*groove*n.z)
      out.normal.push(n.x,n.y,n.z)
      out.uv.push(j/sides,t)
      out.limb.push(t,id,radius)
    }
  }
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const a=first+i*(sides+1)+j,b=a+sides+1
    out.index.push(a,a+1,b,b,a+1,b+1)
  }
  if(id===0){
    const cap=out.position.length/3
    curve.getPointAt(0,p)
    out.position.push(p.x,p.y-.04,p.z);out.normal.push(0,-1,0);out.uv.push(.5,0);out.limb.push(0,0,0)
    for(let j=0;j<sides;j++)out.index.push(cap,first+j,first+j+1)
  }
  return curve
}

export function woodGeometry({limbs,twigs,wood}){
  const out={position:[],normal:[],uv:[],limb:[],index:[]},vector=([x,y,z])=>new T.Vector3(x,y,z)
  let trunk
  limbs.forEach(([points,...shape],i)=>{
    // A bough may start at a fraction of the trunk instead of a free point.
    const line=points.map(p=>typeof p==='number'?trunk.getPointAt(p):vector(p))
    const curve=tube(line,...shape as [number,number,number,number],i,wood,out)
    trunk??=curve
  })
  twigs.forEach(([points,...shape],i)=>tube(points.map(vector),...shape as [number,number,number,number],TWIG+i,wood,out))
  const geometry=new T.BufferGeometry()
  for(const [name,size] of [['position',3],['normal',3],['uv',2],['limb',3]] as const)
    geometry.setAttribute(name,new T.Float32BufferAttribute(out[name],size))
  geometry.setIndex(out.index)
  return geometry
}
