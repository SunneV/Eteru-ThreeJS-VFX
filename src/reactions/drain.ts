import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {lcg} from '../core/rng.js'

const tau=2*Math.PI
const {smoothstep,clamp}=T.MathUtils
const fade=(x,a,b)=>smoothstep(x,a,b)
const vec=()=>new T.Vector3()
const shape=Array.from({length:73},(_,i)=>Math.sin(i/72*Math.PI))

// Resolve the transfer once, after shield and damage resolution. The carrier
// has a separate clock from the outgoing ray and never awards mana or HP.
export function returnWindow(e,speed){
  if(e.defense==='evade'||(!e.damage&&!e.absorbed))return null
  const start=e.contact+.045
  const distance=e.end.distanceTo(e.origin)
  const blocked=!!e.absorbed
  const duration=blocked?.38:clamp(distance/speed,.18,.94)
  return {start,duration,arrival:start+duration,blocked}
}

function pulse(group,color,compact){
  const gain={value:0},age={value:0}
  const material=fxMaterial({
    uniforms:{tint:{value:color},gain,age},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertex:`varying vec2 xy;
      void main(){
        xy=uv*2.-1.;
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
        mv.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`varying vec2 xy;
      uniform float gain,age;
      uniform vec3 tint;
      void main(){
        float r=length(xy),a=atan(xy.y,xy.x);
        float star=pow(abs(cos(a*3.+age*.72)),18.)*exp(-r*6.);
        float rim=exp(-abs(r-.33-.22*age)*83.)*(.45+.4*cos(a*14.-age*3.));
        float w=exp(-r*r*5.)*.26+star*1.1+rim*.83;
        gl_FragColor=vec4((tint*w+vec3(1.,.91,.73)*exp(-r*r*55.))*gain,1.);
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
  mesh.name='Return pulse'
  mesh.renderOrder=10
  group.add(mesh)
  return (pos,radius,strength,phase)=>{
    mesh.visible=strength>.008
    if(!mesh.visible)return
    mesh.position.copy(pos)
    mesh.scale.setScalar(radius*(compact?.87:1))
    gain.value=strength;age.value=phase
  }
}

// Fixed arc samples keep the packet's phase identical at every quality.
// The secondary filaments wind around the same centreline.
function conduit(group,color,compact,solo,profile?){
  const paths=compact?1:profile?2+Math.round(3*(profile.density-.62)):3,steps=compact?24:72
  const positions=new T.BufferAttribute(new Float32Array(paths*(steps+1)*6),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(paths*(steps+1)*4),2)
  const geo=new T.BufferGeometry(),indices=[]
  for(let k=0;k<paths;k++)for(let j=0;j<=steps;j++){
    const b=(k*(steps+1)+j)*2
    uv.setXY(b,j/steps,2*k);uv.setXY(b+1,j/steps,2*k+1)
    if(j<steps)indices.push(b,b+1,b+2,b+1,b+3,b+2)
  }
  geo.setAttribute('position',positions).setAttribute('uv',uv).setIndex(indices)
  const phase={value:0},clock={value:0},gain={value:0}
  const material=fxMaterial({
    uniforms:{phase,clock,gain,tint:{value:color}},side:T.DoubleSide,forceSinglePass:true,
    transparent:true,depthWrite:false,blending:T.NormalBlending,
    vertex:`varying vec2 coord;
      void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragment:`varying vec2 coord;
      uniform vec3 tint;
      uniform float phase,clock,gain;
      void main(){
        float u=coord.x,v=mod(coord.y,2.)*2.-1.;
        float core=1.-step(1.5,coord.y);
        float line=exp(-abs(v-.14*sin(23.*u-clock*3.))*15.);
        float w=exp(-pow(abs(u-phase)*17.,2.));
        float tail=exp(-abs(u-phase+.053)*10.)*smoothstep(-.03,.03,phase-u);
        float border=exp(-abs(abs(v)-.74)*24.);
        float crossfall=smoothstep(.03,.52,1.-abs(v));
        float grain=.53+.47*sin(90.*u-clock*15.+v*3.);
        vec3 c=tint*(.17+.84*line+border*(.7+grain)+w*2.+tail*.8);
        c+=vec3(.88,1.,1.)*(line+.24*grain)*w*3.;
        float alpha=(.45+.22*core+.3*line+.54*w+.42*border)*crossfall*gain;
        gl_FragColor=vec4(c,clamp(alpha,0.,1.));
      }`
  })
  const ribbon=new T.Mesh(geo,material)
  ribbon.frustumCulled=false;ribbon.renderOrder=8;ribbon.name='Returning current'
  group.add(ribbon)
  const samples=Array.from({length:73},vec),distances=new Float32Array(73)
  const side=vec(),rise=vec(),direction=vec(),mid=vec(),point=vec(),width=vec()
  const object=new T.Object3D(),rand=lcg(profile?.seed??2291)
  const wisps=Array.from({length:compact?0:solo?54:15},()=>[rand(),rand()*tau,rand()])
  const sparks=compact?null:new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }),wisps.length)
  if(sparks){sparks.frustumCulled=false;sparks.renderOrder=9;group.add(sparks)}
  const head=pulse(group,color,compact)
  function sample(u,out){
    const d=distances[72]*clamp(u,0,1)
    // The accumulated lengths are monotone, including a zero-length chord.
    let lo=1,hi=72
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(distances[mid]<d)lo=mid+1
      else hi=mid
    }
    return out.lerpVectors(samples[hi-1],samples[hi],(d-distances[hi-1])/Math.max(1e-6,distances[hi]-distances[hi-1]))
  }
  return (t,start,end,progress,opacity,offset)=>{
    const active=opacity>.003
    ribbon.visible=active
    if(sparks)sparks.visible=active
    if(!active){head(start,0,0,0);return}
    phase.value=progress;clock.value=t;gain.value=opacity
    direction.subVectors(end,start).normalize()
    side.set(0,1,0).cross(direction)
    if(side.lengthSq()<1e-6)side.set(1,0,0)
    side.normalize()
    rise.crossVectors(direction,side).normalize()
    for(let i=0;i<=72;i++){
      const u=i/72,w=shape[i]
      const at=samples[i].lerpVectors(start,end,u)
      at.addScaledVector(rise,w*(offset+.18*Math.sin(t*2.-u*tau)))
      at.addScaledVector(side,w*.42*(profile?.depth??1)*Math.sin(t*2.+u*tau+(profile?.spin??0)))
      if(i)distances[i]=distances[i-1]+at.distanceTo(samples[i-1])
    }
    for(let j=0;j<=steps;j++){
      const u=j/steps,w=shape[compact?3*j:j],a=u*11.-t*2.7
      const focus=Math.exp(-((u-progress)**2)*210)
      sample(u,mid)
      for(let k=0;k<paths;k++){
        const angle=profile?a*profile.turbulence+tau*k/Math.max(1,paths-1):a+Math.PI*k
        const drift=Math.sin(angle)
        point.copy(mid)
        if(k)point.addScaledVector(side,w*.42*Math.cos(angle)).addScaledVector(rise,w*.38*drift)
        const radius=(k?.042:.112)*(solo?1:.76)*(.55+.55*w+focus*1.25)
        width.copy(rise).addScaledVector(side,.62*drift).normalize().multiplyScalar(radius)
        const b=(k*(steps+1)+j)*2
        point.sub(width).toArray(positions.array,3*b)
        point.addScaledVector(width,2).toArray(positions.array,3*b+3)
      }
    }
    positions.needsUpdate=true
    const strength=fade(progress,-.04,.06)*(1-fade(progress,.94,1.06))*opacity
    head(sample(progress,point),solo?.96:.61,2.1*strength,progress)
    if(!sparks)return
    object.quaternion.setFromUnitVectors(width.set(0,0,1),direction)
    for(let i=0;i<wisps.length;i++){
      const [q,a,f]=wisps[i]
      const u=clamp(progress-q*.37,0,1),rad=q*(solo?.54:.3),angle=a+q*7+t*4
      sample(u,object.position).addScaledVector(side,rad*Math.sin(angle)).addScaledVector(rise,rad*Math.cos(angle))
      object.scale.setScalar(strength*(1-q)*(.013+f*.044))
      object.scale.z*=2.6
      object.updateMatrix()
      sparks.setMatrixAt(i,object.matrix)
    }
    sparks.material.color.copy(color).multiplyScalar(2.8)
    sparks.instanceMatrix.needsUpdate=true
  }
}

export function drainCombat(group,plan,cast,colors){
  const {compact,transferSpeed}=plan.config
  const socket=vec()
  const packets=plan.events.flatMap(e=>{
    const window=returnWindow(e,transferSpeed)
    if(!window)return []
    const holder=new T.Group()
    holder.name=window.blocked?'Ward absorption':'Mana return'
    group.add(holder)
    const color=new T.Color().copy(colors[1])
    const update=window.blocked?null:conduit(holder,color,compact,false)
    const flare=pulse(holder,color,compact)
    return [t=>{
      const age=t-window.start,p=age/window.duration
      holder.visible=age>=0&&t<window.arrival+.17
      if(!holder.visible)return
      if(window.blocked){
        color.set('#4fcaff')
        flare(e.end,.55+.55*p,1.3*(1-fade(p,.18,1)),p)
        return
      }
      const hand=cast.hero.point('hand_R',socket)
      // What comes back is the matter of the spell, not a white thread.
      color.copy(colors[1]).lerp(colors[2],.22).multiplyScalar(.95)
      update(t,e.end,hand,p,fade(p,0,.065)*(1-fade(p,.96,1.14)),.88)
      flare(hand,.78,1.75*fade(p,.96,1)*(1-fade(t-window.arrival,0,.17)),p)
    }]
  })
  return t=>{for(const update of packets)update(t)}
}

function vessel(group,color,compact){
  const shell=new T.Group()
  group.add(shell)
  const amount={value:0}
  const mat=fxMaterial({
    uniforms:{tint:{value:color},amount},
    vertex:`varying vec3 nv,viewRay,local;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        nv=normalMatrix*normal;viewRay=-mv.xyz;local=position;
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`uniform float amount;uniform vec3 tint;
      varying vec3 nv,viewRay,local;
      void main(){
        float edge=pow(1.-abs(dot(normalize(nv),normalize(viewRay))),2.);
        float level=local.y-.07*sin(8.*local.x+4.*local.z)-(amount-.5)*1.02;
        float seam=exp(-abs(level)*50.);
        float fluid=1.-smoothstep(-.03,.03,level);
        vec3 col=tint*(.08+edge*2.+seam*1.7+fluid*(.5+.78*amount));
        gl_FragColor=vec4(col+vec3(.44,.8,.99)*(edge*edge+seam),1.);
      }`
  })
  const orb=new T.Mesh(new T.IcosahedronGeometry(.55,compact?1:3),mat)
  shell.add(orb)
  const rim=new T.MeshBasicMaterial({transparent:true,opacity:.83,depthWrite:false,blending:T.AdditiveBlending})
  const rings=Array.from({length:compact?1:3},(_,i)=>{
    const ring=new T.Mesh(new T.TorusGeometry(.74+i*.137,.014,5,compact?32:84,5.3),rim)
    shell.add(ring)
    return ring
  })
  return (position,f,angle)=>{
    shell.position.copy(position)
    amount.value=f
    orb.rotation.y=angle
    rim.color.copy(color).multiplyScalar(.7+f*.8)
    rings.forEach((ring,i)=>ring.rotation.set(.63*Math.cos(angle+i*1.8),.9*Math.sin(angle+i),i*1.8+angle))
  }
}

export function drainSolo(group,r){
  const compact=r.lod>=2,water=new T.Color(r.colors[1]),ice=new T.Color(r.colors[2])
  const left=vessel(group,water,compact),right=vessel(group,ice,compact)
  const giver=pulse(group,ice,compact),receiver=pulse(group,water,compact)
  const variant=r.variationProfile
  const flow=conduit(group,ice,compact,true,variant&&{...variant,seed:r.seed})
  const a=vec(),b=vec()
  return t=>{
    const p=(t/r.duration)%1,angle=p*tau
    a.set(3.1+.36*Math.sin(angle),2.65+.54*Math.cos(angle),.47*Math.sin(angle))
    b.set(-3.1+.27*Math.cos(angle),1.9+.48*Math.sin(angle),-.6*Math.cos(angle))
    const age=((p*2)%1-.18)*r.duration*.5
    const duration=6.6/(r.transferSpeed??12),u=age/duration
    const restore=fade(age,1.08,1.58)
    const send=fade(age,-.08,.04)*(1-restore),arrive=fade(age,duration-.03,duration+.08)*(1-restore)
    right(a,.9-.76*send,angle)
    left(b,.13+.78*arrive,-angle)
    giver(a,1.84,.5+1.24*(1-send),1-send)
    receiver(b,1.96,.28+1.71*arrive,arrive)
    flow(t,a,b,u,.53+.46*send,1.1*(variant?.density??1))
  }
}
