import * as T from 'three'

export function prismFacets(fine){
  const {sin,cos,PI,max,min,hypot}=Math,tau=PI*2
  const positions=[],bary=[],stage=[],pivots=[]
  const tri=(p,q,z,{pivot,start,life,role},shade)=>{
    for(const v of [p,q,z]){
      positions.push(...v)
      pivots.push(...pivot)
      stage.push(start,life,role,shade)
    }
    bary.push(1,0,0,0,1,0,0,0,1)
  }
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const unit=a=>{
    const length=max(1e-6,hypot(...a))
    return a.map(x=>x/length)
  }
  const frame=(p,q)=>{
    const axis=unit(add(q,p,-1))
    const across=unit(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0]))
    return [across,cross(across,axis)]
  }
  // Facets are lifted off the medial axis on both sides. A cutaway at
  // the shoulder leaves a thin gap for the emissive core of the parent.
  function foil(t,p,q,w,life,role=0){
    const d=add(q,p,-1),[u,v]=frame(p,q)
    const at=(k,x,z)=>add(add(add(p,d,k),u,x*w),v,z*w)
    const base=at(.017,0,.33),ridge=at(.39,0,.97),end=at(1.11,0,0)
    const plate={pivot:p,start:t,life,role}
    for(const s of [-1,1]){
      const root=at(.072,.72*s,.43),lip=at(.21,1.19*s,.21),tip=at(.73,.58*s,.18)
      const inner=at(.48,.22*s,.91)
      const face=(a,b,c,shade)=>tri(a,b,c,plate,shade)
      face(base,root,ridge,s>0?.16:.37)
      face(root,lip,ridge,s>0?.61:.24)
      face(lip,ridge,inner,.22)
      face(lip,inner,tip,s>0?.43:.87)
      face(inner,tip,end,s>0?.77:.32)
      face(ridge,inner,end,.91)
      if(!fine)continue
      const outer=at(.42,1.08*s,.01),tail=at(.84,.72*s,.11)
      face(outer,tail,at(.59,.78*s,.35),s>0?.78:.49)
      face(lip,outer,at(.23,1.48*s,-.32),.39)
      face(outer,at(.23,1.48*s,-.32),tail,.17)
      const back=at(.36,0,-.96)
      face(root,back,lip,.32);face(lip,back,tip,.51);face(tip,back,end,.66)
    }
  }
  // Faceted light source with a recessed centre and discontinuous bezel.
  function node(t,p,w,life=23){
    const n=fine?8:6,plate={pivot:p,start:t,life,role:1}
    const at=(i,k,z)=>add(p,[cos(i*tau/n)*k,sin(i*tau/n)*k,z],w)
    for(let i=0;i<n;i++){
      const face=(a,b,c,tone)=>tri(a,b,c,plate,tone)
      const x=at(i,.76,.07),y=at(i+1,.76,.07),k=at(i+.5,1.1,.23)
      face(x,y,k,i%2?.28:.66)
      face(at(i,.61,.27),at(i+1,.61,.27),at(0,0,.83),i%2?.87:.42)
      face(x,y,at(0,0,-.76),i%2?.27:.62)
      if(fine){
        const edge=at(i+.5,i%2?1.31:1.55,-.16)
        face(x,k,edge,.17);face(y,k,edge,.72)
      }
    }
  }
  // Chevrons unfold along the path at the exact local ribbon arrival time.
  function track(t,p,q,w=.12,dt=13){
    const d=add(q,p,-1),len=hypot(...d)
    if(len<.65)return
    const [u,v]=frame(p,q)
    const width=min(.46,max(.16,w*1.67))
    const n=max(1,Math.floor(len/(fine?.63:1.23)))
    const at=(f,x,z)=>add(add(add(p,d,f),u,x*width),v,z*width)
    for(let i=0;i<n;i++){
      const f=(i+.45)/n,o=at(f,0,0),dir=i%2?1:-1,start=t+dt*f
      const plate={pivot:o,start,life:23,role:2}
      for(const s of [-1,1]){
        const a=at(f-.27/n,.84*s,-.21),b=at(f+.35/n,.77*s,.03)
        const c=at(f-.04/n,1.43*s,.46*dir),k=at(f-.27/n,1.47*s,.06)
        tri(a,b,c,plate,dir*s>0?.31:.78)
        tri(a,k,c,plate,.19)
        if(fine)tri(k,c,at(f+.27/n,1.49*s,.13),plate,.57)
      }
    }
  }

  function finish(){
    if(!positions.length)return null
    const geometry=new T.BufferGeometry()
    for(const [name,data,size] of [['position',positions,3],['bary',bary,3],['pivot',pivots,3],['clockFace',stage,4]] as const)
      geometry.setAttribute(name,new T.Float32BufferAttribute(data,size))
    return geometry
  }
  return {tri,foil,node,track,frame,add,finish,size:()=>positions.length/3}
}
