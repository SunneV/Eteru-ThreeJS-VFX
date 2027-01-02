import * as T from 'three'

// Wind drawn in the air: brush ribbons, falling swirls and light veils in one
// mesh. Extra attribute: [index of the part, kind].
export const air={ribbon:0,veil:1,swirl:2}

function ribbon(points,halfWidth,steps,index,kind,out){
  const curve=new T.CatmullRomCurve3(points),p=new T.Vector3(),tangent=new T.Vector3()
  const up=new T.Vector3(0,1,0),side=new T.Vector3(),first=out.position.length/3
  for(let i=0;i<=steps;i++){
    const t=i/steps
    curve.getPointAt(t,p)
    curve.getTangentAt(t,tangent)
    side.crossVectors(tangent,up).normalize()
    if(side.lengthSq()<.01)side.set(0,0,1)
    const w=halfWidth*Math.pow(Math.max(0,Math.sin(t*Math.PI)),1.15)
    for(const k of [1,-1]){
      out.position.push(p.x+k*side.x*w*.35,p.y+k*w,p.z+k*side.z*w*.35)
      out.normal.push(0,1,0)
      out.uv.push(t,k>0?0:1)
      out.part.push(index,kind)
    }
    if(i<steps){
      const a=first+i*2
      out.index.push(a,a+1,a+2,a+1,a+3,a+2)
    }
  }
}

export function airGeometry({ribbons,swirls,swell,veils},steps=42){
  const out={position:[],normal:[],uv:[],part:[],index:[]}
  ribbons.forEach(([points,width],i)=>ribbon(points.map(p=>new T.Vector3(...p)),width,steps,i,air.ribbon,out))
  swirls.forEach(([x,top,bottom,radius,turns,drift,start,width],id)=>{
    const points=Array.from({length:29},(_,i)=>{
      const t=i/28,angle=t*Math.PI*2*turns+id*2.2,r=radius*(start+swell*t)
      return new T.Vector3(x+t*drift+Math.cos(angle)*r,top+(bottom-top)*t,Math.sin(angle)*r)
    })
    ribbon(points,width,steps,id,air.swirl,out)
  })
  veils.forEach(([x,y,z,w,h,tilt,side],id)=>{
    const plane=new T.PlaneGeometry(w,h)
    if(side)plane.rotateY(Math.PI/2).rotateX(tilt)
    else plane.rotateZ(tilt)
    plane.translate(x,y,z)
    const first=out.position.length/3
    out.position.push(...plane.attributes.position.array)
    out.normal.push(...plane.attributes.normal.array)
    out.uv.push(...plane.attributes.uv.array)
    for(let i=0;i<4;i++)out.part.push(id,air.veil)
    for(const i of plane.index.array)out.index.push(first+i)
  })
  const geometry=new T.BufferGeometry()
  for(const [name,size] of [['position',3],['normal',3],['uv',2],['part',2]] as const)
    geometry.setAttribute(name,new T.Float32BufferAttribute(out[name],size))
  geometry.setIndex(out.index)
  return geometry
}
