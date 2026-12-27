import * as T from 'three'

// One indexed surface per moving assembly. W is a circuit number,
// shared by geometry and the matching soft lamp in the flare pass.
export const steel={
  void:0x101b2c,iron:0x213044,gun:0x394b60,alloy:0x63778a,ivory:0x99a9b5,
  brass:0xbe7539,blue:0x397894,ice:[0x71bfff,1],warm:[0xffb662,1],glass:[0xa1d3eb,1],
  release:[0xff8a30,2],chase:[0x4abaff,3],beacon:[0xff4821,4]
}

export function forge(){
  const coords=[],paint=[],index=[],lamps=[]
  const dye=new T.Color(),up=new T.Vector3(),forward=new T.Vector3(),side=new T.Vector3()
  function vertex(tint,p){
    const c=Array.isArray(tint)
    dye.setHex(c?tint[0]:tint)
    paint.push(dye.r,dye.g,dye.b,c?tint[1]:0)
    coords.push(...p)
  }
  function quad(tint,a,b,c,d){
    const j=coords.length/3
    vertex(tint,a);vertex(tint,b);vertex(tint,c);vertex(tint,d)
    index.push(j,j+1,j+2,j,j+2,j+3)
  }
  // Opposite rings share an outline. No normal buffer is required as
  // the fragment material shades the actual transformed faces.
  function bridge(tint,a,b,caps=true){
    const j=coords.length/3,n=a.length
    for(const p of a)vertex(tint,p)
    for(const p of b)vertex(tint,p)
    for(let i=0;i<n;i++){
      const p=j+i,q=j+(i+1)%n
      index.push(p,q,q+n,p,q+n,p+n)
      if(caps&&i>0&&i<n-1)index.push(j,q,p,j+n,p+n,q+n)
    }
  }
  function plate(tint,y,h,...points){
    const face=k=>points.map(([x,z])=>[x,k,z])
    bridge(tint,face(y-h),face(y))
  }
  function box(tint,x,y,z,l,h,w){
    const a=x-l/2,b=x+l/2,c=y-h/2,d=y+h/2
    const ring=k=>[[a,c,k],[b,c,k],[b,d,k],[a,d,k]]
    bridge(tint,ring(z-w/2),ring(z+w/2))
  }
  function beam(tint,a,b,w,h=w){
    forward.fromArray(b).sub(up.fromArray(a)).normalize()
    if(Math.abs(forward.y)>.94)up.set(1,0,0)
    else up.set(0,1,0)
    side.crossVectors(forward,up).normalize()
    up.crossVectors(side,forward)
    function ring([x,y,z]){
      return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
        const s=u*w*.5,t=v*h*.5
        return [x+s*side.x+t*up.x,y+s*side.y+t*up.y,z+s*side.z+t*up.z]
      })
    }
    bridge(tint,ring(a),ring(b))
  }
  function drum(tint,x,y,z,r,h,n=12,top=r){
    const ring=(k,radius)=>Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n
      return [x+radius*Math.cos(a),k,z+radius*Math.sin(a)]
    })
    bridge(tint,ring(y,r),ring(y+h,top))
  }
  function lamp(tint,x,y,z,r){
    lamps.push({p:[x,y,z],r,tint})
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    g.setAttribute('panel',new T.Float32BufferAttribute(paint,4))
    g.setIndex(index)
    g.computeBoundingSphere()
    return g
  }
  return {box,beam,drum,quad,bridge,plate,lamp,lamps,geometry}
}
