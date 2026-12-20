// Short-lived accents use a fixed population. Poses are evaluated from the
// clock and seed, including historical launch sockets for free-camera seeks.
const kineticColors={stone:0x415065,ice:0xf2f9ff,stoneGlow:0x142232,warmTrail:0xff9a22,coldTrail:0x62c8ff,flash:0x53ffdb,warm:0xff9d36,cold:0x5cceff}
const smooth=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
export function kinetic(ctx,params){
  const key=params.medium
  if(!['ice','intercept','recoil','wake','collision','fault','splinters','ion','glass','lance'].includes(key))return null
  const {T,group}=ctx,rng=ctx.jumpRng(524)
  const count=Math.ceil((key==='ice'?28:key==='collision'?112:84)*ctx.lodFactor)
  const seeds=Array.from({length:count},()=>[rng(),rng(),rng(),rng()])
  const stone=key==='collision'||key==='fault'||key==='splinters'
  const geo=stone?new T.DodecahedronGeometry(1):new T.OctahedronGeometry(1)
  const warmTrail=key==='lance'||key==='glass'||(key==='wake'&&parseInt(ctx.palette[1].slice(1,3),16)>154)
  const mat=new T.MeshStandardMaterial({roughness:stone?.74:.18,metalness:stone?.15:.32,
    color:stone?kineticColors.stone:kineticColors.ice,flatShading:true,emissive:stone?kineticColors.stoneGlow:warmTrail?kineticColors.warmTrail:kineticColors.coldTrail,emissiveIntensity:stone?.38:.77})
  const bits=new T.InstancedMesh(geo,mat,count)
  bits.frustumCulled=false
  bits.name='kinetic-'+key
  bits.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(bits)
  const ring=key==='recoil'?new T.Mesh(new T.TorusGeometry(1,.047,8,56),
    new T.MeshBasicMaterial({color:kineticColors.flash,transparent:true,depthWrite:false,blending:T.AdditiveBlending})):null
  if(ring){ring.name='palm-pressure';group.add(ring)}
  const obj=new T.Object3D(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const z=new T.Vector3(0,0,1),dir=new T.Vector3(),azimuth=new T.Vector3()
  const plane=key==='glass'?new T.Quaternion().setFromEuler(new T.Euler(
    -(params.pitch??0)*Math.PI/180,(params.yaw??0)*Math.PI/180,0,'YXZ')):null
  const glow=new T.Color(),warm=new T.Color(kineticColors.warm),cold=new T.Color(kineticColors.cold)
  if(!stone)bits.setColorAt(0,cold)
  const history=Array.from({length:10},()=>new T.Vector3())
  const prevA=new T.Vector3(),prevB=new T.Vector3()
  let lastTime,lastSceneTime
  const sample=(out,ref,t,x,y,z)=>{
    const v=ref&&ctx.anchors?.sample?.(ref,Math.max(0,t))
    if(v)return group.worldToLocal(out.fromArray(v))
    return out.set(x,y,z)
  }
  function update(seconds,extra){
    const t=extra.tScene??seconds
    const p=Math.min(1,Math.max(0,seconds/ctx.duration))
    const env=smooth(0,.055,p)*(1-smooth(.79,1,p))
    sample(a,params.from,t,-4,1.3,0)
    sample(b,params.to,t,4,1.3,0)
    if(key==='recoil')sample(a,params.palm,t,0,1.4,0)
    // Wakes sample a separate history of sockets. For all other accents
    // these endpoints and clocks fully determine the instance transforms.
    if(key!=='wake'&&lastTime===seconds&&lastSceneTime===t&&prevA.equals(a)&&prevB.equals(b))return
    lastTime=seconds;lastSceneTime=t
    prevA.copy(a);prevB.copy(b)
    if(key==='wake')for(let j=0;j<history.length;j++){
      const dt=j/9*params.trailSpan
      sample(history[j],params.from,t-dt,Math.sin((t-dt)*3)*3,1.35,Math.cos((t-dt)*3)*2)
    }
    const progress=(p-.59)/.41
    if(ring){
      ring.position.copy(a)
      ring.position.x-=Math.max(0,progress)*1.15
      ring.rotation.y=Math.PI*.5
      ring.scale.setScalar(.08+.68*smooth(0,1,progress))
      ring.material.opacity=smooth(0,.14,progress)*(1-smooth(.56,1,progress))
    }
    let used=0
    for(let i=0;i<count;i++){
      const [x,y,v,w]=seeds[i]
      const angle=Math.PI*2*x
      const u=Math.cos(angle),h=Math.sin(angle)
      const point=obj.position
      let length=.08,radius=.02,tint=.5
      if(key==='ice'){
        const s=(p-.26*x)/.72
        if(s<0||s>=1)continue
        point.set((.8-s)*params.length,1.18+params.radius*(y-.5)*2.1,params.radius*(w-.5)*2.6)
        dir.set(-1,(.5-y)*.16,(.5-w)*.18)
        radius=(.028+.065*v)*Math.sin(Math.PI*s)
        length=radius*(4+7*w)
        tint=0
      }else if(key==='intercept'){
        const wave=i%2,hit=wave?.815:.475
        const age=(p-hit)*ctx.duration
        c.lerpVectors(a,b,wave?.64:.5)
        c.y+=wave?.45:-.02
        if(age<0){
          const q=1+age/(.38+y*.13)
          if(q<=0||i%4>1)continue
          point.lerpVectors(b,c,q)
          point.y+=h*(1-q)*.65
          point.z+=u*(1-q)*.98
          dir.subVectors(c,b)
          radius=.029*Math.sin(q*Math.PI)
          length=radius*12
          tint=0
        }else{
          const life=age/(.44+.32*v)
          if(life>=1)continue
          dir.set(u,h,w*2-1).normalize()
          point.copy(c).addScaledVector(dir,(2+5*y)*life)
          point.y-=1.1*life*life
          radius=(.018+.046*w)*(1-life)
          length=radius*8
          tint=w>.19?1:0
        }
      }else if(key==='wake'){
        const index=Math.min(8,Math.floor(w*9))
        const j=w*9-index
        point.lerpVectors(history[index],history[index+1],j)
        dir.subVectors(history[index],history[index+1])
        point.y+=h*w*params.width-.21*w*w
        point.z+=u*w*params.width
        radius=params.width*(.01+.045*v)*(1-.67*w)
        length=radius*(1.5+4*y)
        tint=warmTrail?1:0
      }else if(key==='glass'){
        const age=p-(params.impactAt??.43)-y*((params.lastImpactAt??.61)-(params.impactAt??.43))
        if(age<0||age>.27)continue
        const impulse=age/.27
        dir.set(u,h,.08+.56*v).normalize().applyQuaternion(plane)
        point.copy(dir).multiplyScalar((.32+impulse)*params.radius)
        point.y-=impulse*impulse*.27
        radius=(.01+.033*w)*(1-impulse)
        length=radius*3
        tint=y>.43?1:0
      }else if(key==='recoil'){
        if(progress<=0)continue
        point.copy(a).addScaledVector(dir.set(-1.3,u,h),progress*(.43+.75*v))
        radius=(1-progress)*.025
        length=radius*6
        tint=0
      }else if(stone){
        const delay=key==='collision'?.54:.045
        const age=(p-delay-.13*v)/(1-delay)
        if(age<=0)continue
        if(key==='collision')c.lerpVectors(a,b,.5)
        else c.set(0,0,0)
        dir.set(u,.17+1.6*y,h)
        const range=key==='fault'?params.maxRadius:key==='collision'?10:4
        const out=key==='fault'?(.17+.84*v):age*(.49+.96*w)
        point.copy(c).addScaledVector(dir,range*out)
        point.y=c.y+Math.max(0,(key==='fault'?2.9:6.8)*age*(1.44-age*1.72)*(y+.24))
        radius=(.05+.24*v)*smooth(0,.09,age)*(1-smooth(.69,1,age))
        length=radius*(.54+1.15*x)
      }else{
        const travel=key==='lance'?smooth(.08,.24,p):1
        point.lerpVectors(a,b,w*travel)
        dir.subVectors(b,a)
        azimuth.set(Math.cos(angle+t*6.),h,Math.sin(angle+t*6.))
        point.addScaledVector(azimuth,(key==='lance'?params.radius:params.width)*(.5+v*1.7))
        radius=(key==='lance'?.008:.015)*(1.+y)*smooth(.085,.18,p)
        length=radius*(3+11*v)
        tint=key==='lance'?1:0
      }
      if(radius<=0)continue
      if(stone)obj.rotation.set(3*x+t*w,4*w+t*y,5*y+3*t*v)
      else if(dir.lengthSq()>.000001)obj.quaternion.setFromUnitVectors(z,dir.normalize())
      else obj.quaternion.identity()
      obj.scale.set(radius,radius*(.5+.65*w),length).multiplyScalar(env)
      obj.updateMatrix()
      bits.setMatrixAt(used,obj.matrix)
      if(!stone)bits.setColorAt(used,glow.copy(cold).lerp(warm,tint))
      used++
    }
    bits.count=used
    if(!used)return
    upload(bits.instanceMatrix,used)
    if(bits.instanceColor)upload(bits.instanceColor,used)
  }
  function upload(attribute,used){
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0,used*attribute.itemSize)
    attribute.needsUpdate=true
  }
  return {update,dispose(){
    bits.removeFromParent();bits.dispose();mat.dispose();geo.dispose()
    if(ring){ring.removeFromParent();ring.geometry.dispose();ring.material.dispose()}
  }}
}
