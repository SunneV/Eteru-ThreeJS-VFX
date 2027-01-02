import * as T from 'three'

// A time-bounded world-space ribbon. History can come from deterministic
// socket sampling or live controller input. A stationary emitter draws nothing.
const segments=26
export function movementRibbon(group,s,binding,actor){
  const k=binding.scale,geometry=new T.BufferGeometry(),indices=[]
  const positions=new T.BufferAttribute(new Float32Array((segments+1)*6),3)
  const colors=new T.BufferAttribute(new Float32Array((segments+1)*6),3)
  const hot=new T.Color(s.colors[2]),dim=new T.Color(s.colors[0])
  for(let i=0;i<=segments;i++){
    const u=i/segments,n=i*2
    const hue=hot.clone().lerp(dim,u).multiplyScalar((1-u)**1.5*1.35)
    hue.toArray(colors.array,n*3)
    hue.toArray(colors.array,n*3+3)
    if(i<segments)indices.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  geometry.setAttribute('position',positions).setAttribute('color',colors).setIndex(indices)
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,
    depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true})
  const ribbon=new T.Mesh(geometry,mat)
  ribbon.name='Motion wake'
  ribbon.frustumCulled=false
  ribbon.visible=false
  group.add(ribbon)
  const points=[],point=new T.Vector3(),last=new T.Vector3()
  const duration=s.duration/(s.energy*s.rate)
  const automatic=binding.combo||binding.bindMode==='stride'
  const samples=automatic?Array.from({length:97},(_,i)=>
    new T.Vector3().fromArray(actor.sampleSocket('origin',i*s.duration/96,s.duration))):null
  let now=0
  function render(sample){
    let distance=0
    for(let i=0;i<=segments;i++){
      sample(i/segments,point)
      if(i)distance+=last.distanceTo(point)
      const width=.13*k*(1-i/segments)
      positions.setXYZ(i*2,point.x,point.y+.53*k-width,point.z)
      positions.setXYZ(i*2+1,point.x,point.y+.53*k+width,point.z)
      last.copy(point)
    }
    const speed=distance/(.31*k)
    mat.opacity=.76*T.MathUtils.smoothstep(speed,.45,6)
    ribbon.visible=mat.opacity>.005
    positions.needsUpdate=ribbon.visible
    return speed
  }
  function update(p){
    if(!automatic){ribbon.visible=false;return 0}
    return render((age,out)=>{
      const t=Math.max(0,p-.31*age/duration)*96
      const a=Math.min(95,Math.floor(t))
      out.lerpVectors(samples[a],samples[a+1],t-a)
    })
  }
  function live(offset,dt){
    if(dt<=0)return
    now+=dt
    const world=actor.group.position.clone().add(offset)
    points.unshift({time:now,world})
    while(points.length>2&&points[points.length-2].time<now-.31)points.pop()
    let j=0
    render((age,out)=>{
      const time=now-age*.31
      while(j+1<points.length&&points[j+1].time>time)j++
      const a=points[j],b=points[j+1]||a
      out.lerpVectors(a.world,b.world,T.MathUtils.clamp((a.time-time)/Math.max(.00001,a.time-b.time),0,1)).sub(offset)
    })
  }
  return {update,live}
}
