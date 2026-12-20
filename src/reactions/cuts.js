import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {instancedPlane} from '../core/geometry/instanced.js'
import {lcg,randomFloats} from '../core/rng.js'
import {smooth} from '../combat/plan.js'
import {receivers,followSurface,surfaceMesh} from './cutsPlane.js'

// Project the swept blade, not the attacker's direction. A perpendicular
// stroke still has a well-defined tangent when its tip leaves the plane.
export function bladeScar(beat,hit,radius){
  const inv=hit.rotation.clone().invert()
  const at=(hit.event.contact-beat.cutStart)/(beat.cutEnd-beat.cutStart)
  const path=beat.path,first=new T.Vector2(),direction=new T.Vector2()
  const a=new T.Vector3(),b=new T.Vector3(),centre=hit.uv.clone()
  let nearest=Infinity,started=false
  for(let i=0;i<path.length;i++){
    const distance=Math.abs(i/(path.length-1)-at)
    if(distance>.17)continue
    a.copy(path[i].base).sub(hit.point).applyQuaternion(inv)
    b.copy(path[i].tip).sub(hit.point).applyQuaternion(inv)
    const u=Math.abs(a.z-b.z)>1e-6?a.z/(a.z-b.z):.85
    const cross=u>=0&&u<=1
    const p=a.lerp(b,cross?u:.85)
    direction.set(p.x,p.y)
    if(!started){first.copy(direction);started=true}
    if(cross&&distance<nearest){nearest=distance;centre.copy(direction)}
  }
  direction.sub(first)
  if(direction.lengthSq()<1e-7)direction.set(Math.cos(beat.tilt),Math.sin(beat.tilt))
  direction.normalize()
  centre.clampLength(0,.68*radius)
  return {centre,direction}
}

export function crossing(previous,line,length){
  if(!previous)return line.centre.clone()
  const delta=previous.centre.clone().sub(line.centre)
  const determinant=line.direction.cross(previous.direction)
  if(Math.abs(determinant)<1e-4)return line.centre.clone()
  const t=delta.cross(previous.direction)/determinant
  const s=delta.cross(line.direction)/determinant
  return Math.max(Math.abs(t),Math.abs(s))<length?
    line.centre.clone().addScaledVector(line.direction,t):line.centre.clone()
}

const etching=`
  uniform vec4 lineA,lineB;
  uniform vec3 hot,body;
  uniform float age,priorAge,gain,halfLength,steel;
  vec3 groove(vec2 p,vec4 stroke,float clock){
    if(clock<0.)return vec3(0.);
    vec2 d=(p-stroke.xy)/halfLength;
    float x=dot(d,stroke.zw);
    float y=dot(d,vec2(-stroke.w,stroke.z));
    float tooth=noise(vec2(78.*x,62.))-.5;
    y+=tooth*.008;
    float reach=mix(-.27,1.04,smoothstep(0.,.072,clock));
    float alive=(1.-smoothstep(.85,1.,abs(x)))*(1.-smoothstep(reach-.21,reach,x));
    float width=.024*(1.15-.74*x*x);
    float aa=clamp(fwidth(y),.004,.068);
    float edge=1.-smoothstep(width*.18,width*.73+aa,abs(y-width*1.1));
    float channel=1.-smoothstep(width,width+aa,abs(y));
    float glow=exp(-6.*clock);
    float plume=exp(-9.*abs(y))*glow;
    float flash=exp(-11.*abs(x-reach+.18)-13.*abs(y)-9.*clock);
    return vec3(channel,edge*(.44+1.18*glow),plume+1.85*flash)*alive;
  }
  vec4 shade(vec2 p){
    vec3 cut=max(groove(p,lineA,age),groove(p,lineB,priorAge));
    vec3 col=vec3(.004,.008,.018)+hot*cut.y*(1.22-.39*steel)+body*cut.z*1.94;
    return vec4(col,gain*min(1.,cut.x+.95*cut.y+1.6*cut.z));
  }
`

// A single instanced draw contains hot grazing filaments and tumbling chips.
function sparks(group,colors,seed,compact,steel){
  const n=compact?4:steel?67:42
  const next=lcg(seed),random=randomFloats(4*n,next)
  const geo=instancedPlane({count:n,attributes:{seed4:[random,4]}})
  const uniforms={hot:{value:colors[2]},body:{value:colors[1]},age:{value:0},
    direction:{value:new T.Vector2()},breaking:{value:0},scale:{value:1}}
  const mat=fxMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,
    vertex:`
      attribute vec4 seed4;
      uniform float age,scale,breaking;
      uniform vec2 direction;
      varying vec2 uv0;
      varying float chip,alpha;
      void main(){
        chip=mod(float(gl_InstanceID),4.)<.1?1.:0.;
        vec4 r=seed4;
        float dt=max(0.,age-.032*r.w);
        float speed=(3.3+6.6*r.x)*(1.-.52*chip);
        float spread=(r.y-.5)*(1.26+chip*2.5);
        vec2 travel=direction*cos(spread)+vec2(-direction.y,direction.x)*sin(spread);
        vec3 velocity=vec3(travel,.12+1.08*r.z)*speed;
        float lifetime=(.26+.32*r.z)*mix(1.,1.4,chip);
        alpha=smoothstep(.0,.013,dt)*(1.-smoothstep(lifetime*.3,lifetime,dt))*mix(1.,breaking,chip);
        vec3 p=velocity*dt*(1.-.42*dt);
        p.y-=5.8*dt*dt;
        vec4 mv=modelViewMatrix*vec4(p*scale,1.);
        vec3 v=velocity*(1.-.84*dt)-vec3(0.,11.6*dt,0.);
        vec2 axis=normalize((modelViewMatrix*vec4(v,0.)).xy+vec2(.0001));
        if(chip>.5)axis=vec2(cos(dt*14.+r.w),sin(dt*14.+r.w));
        float w=mix(.008+.012*r.y,.039+.076*r.y,chip);
        float len=mix((.04+.18*r.x)*(1.-.71*dt),.12+.07*r.z,chip);
        mv.xy+=scale*(axis*position.x*len+vec2(-axis.y,axis.x)*position.y*w);
        uv0=position.xy;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragment:`
      uniform vec3 hot,body;
      varying vec2 uv0;
      varying float chip,alpha;
      void main(){
        float fac=(1.-smoothstep(.16,1.,abs(uv0.y)))*smoothstep(-1.,.62,uv0.x);
        if(chip>.5)fac=(1.-step(.92,abs(uv0.x)+abs(uv0.y)))*(.38+.55*step(.0,uv0.x+uv0.y));
        vec3 color=mix(body,hot,clamp(.65+.45*uv0.x-.34*chip,0.,1.));
        gl_FragColor=vec4(color*mix(2.42,1.31,chip),fac*alpha);
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Tangential parry sparks'
  mesh.frustumCulled=false
  mesh.renderOrder=11
  group.add(mesh)
  return (hit,t,scale)=>{
    mesh.visible=!!hit&&t-hit.event.contact<.85
    if(!mesh.visible)return
    uniforms.age.value=t-hit.event.contact
    uniforms.scale.value=scale
    uniforms.breaking.value=Number(hit.broken)
    uniforms.direction.value.copy(hit.line.direction)
    mesh.position.copy(hit.origin)
    mesh.quaternion.copy(hit.rotation)
  }
}

function cuts(group,receiver,colors,compact,steel){
  const {hits,radius,solo}=receiver
  const length=radius*.86
  const uniforms={hot:{value:colors[2]},body:{value:colors[1]},gain:{value:0},steel:{value:Number(steel)},
    age:{value:-1},priorAge:{value:-1},lineA:{value:new T.Vector4()},lineB:{value:new T.Vector4()},halfLength:{value:length}}
  const mesh=surfaceMesh(group,receiver,'Etched guard',uniforms,etching,compact)
  const emit=sparks(group,colors,hits[0].event.seed,compact,steel)
  for(const [i,hit] of hits.entries()){
    const {centre,direction}=hit.line
    hit.stroke=new T.Vector4(centre.x,centre.y,direction.x,direction.y)
    let prev=hits[i-1]?.line
    // Each dome strike has a different tangent plane. Do not copy an old
    // incision to the new point of contact.
    if(receiver.field)prev=null
    const p=hit.broken?crossing(prev,hit.line,length):centre
    hit.origin=new T.Vector3(p.x,p.y,.03).applyQuaternion(hit.rotation).add(hit.point)
  }
  return t=>{
    const i=hits.findLastIndex(h=>h.event.contact<=t)
    const hit=hits[i],prev=receiver.field?null:hits[i-1]
    emit(hit,t,solo?1.48:1)
    mesh.visible=!!hit
    if(!hit)return
    const age=t-hit.event.contact
    const gain=solo?1:followSurface(receiver,hit,t,mesh)
    mesh.visible=gain>.001
    uniforms.age.value=age
    uniforms.gain.value=gain
    uniforms.lineA.value.copy(hit.stroke)
    uniforms.priorAge.value=prev?t-prev.event.contact:-1
    if(prev)uniforms.lineB.value.copy(prev.stroke)
  }
}

export function cutsCombat(group,plan,cast,colors){
  const updates=receivers(plan,cast,true).map(receiver=>{
    const steel=!!receiver.plate||plan.config.guardSurface==='steel'
    for(const hit of receiver.hits)hit.line=bladeScar(plan.beats[hit.event.beat],hit,receiver.radius)
    return cuts(group,receiver,colors,plan.config.compact,steel)
  })
  return t=>{for(const update of updates)update(t)}
}

export function cutsSolo(group,r){
  const compact=r.lod>=2,steel=r.guardSurface==='steel'
  const root=new T.Group()
  root.name='Parry study'
  root.position.y=2.48
  root.rotation.set(-.06,.36,-.09)
  group.add(root)
  const radius=2.08
  const colors=r.colors.map(c=>new T.Color(c))
  const hits=[.46,.8].map((at,i)=>({
    event:{contact:at*r.duration,seed:r.seed},point:new T.Vector3(),rotation:new T.Quaternion(),broken:!steel&&i===1,
    line:{centre:new T.Vector2(),direction:new T.Vector2(i?-.88:.82,i?.48:.57).normalize()}
  }))
  const etch=cuts(root,{radius,solo:true,hits},colors,compact,steel)
  const uniforms={clock:{value:0},age:{value:-1},steel:{value:Number(steel)},hot:{value:colors[2]},
    body:{value:colors[0]},alpha:{value:1}}
  const mat=fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      varying vec2 q;
      void main(){
        q=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragment:`
      varying vec2 q;
      uniform vec3 body,hot;
      uniform float steel,age,alpha,clock;
      void main(){
        float r=length(q)/2.08,theta=atan(q.y,q.x);
        float b=abs(fract(theta*1.90986+.5)-.5);
        float edge=r*cos(b*.5236);
        float inside=1.-smoothstep(.966,.975,edge);
        float flare=age<0.?0.:exp(-8.*age);
        float ring=exp(-abs(r-.3-age*2.8)*63.)*step(0.,age)*flare;
        float glint=pow(.5+.5*cos(theta*3.+clock*2.),9.);
        float bright=exp(-abs(edge-.958)*92.)*(.54+glint*2.);
        float rune=step(.49,fract(theta*9.5493))*exp(-abs(edge-.848)*90.);
        float petal=abs(r-(.42+.18*cos(theta*12.)));
        float petals=exp(-petal*93.)*(1.-steel)*.63;
        float bands=bright+rune+exp(-abs(edge-.782)*170.)*.65+petals;
        float brush=noise(vec2(r*212.,theta*4.));
        vec3 metal=vec3(.15,.23,.32)*(.35+glint+.31*brush);
        vec3 glass=vec3(.013,.109,.19)*(.4+2.*b+.35*glint);
        vec3 base=mix(glass,metal,steel)+body*pow(r,3.)*.28;
        vec3 col=inside*(base+body*bands*.55)+hot*(bright+.36*rune+2.35*ring);
        col+=hot*(flare*exp(-5.*r)*3.+.16*petals);
        float strength=inside*mix(.48+.69*b,.96,steel)+bright+ring;
        gl_FragColor=vec4(col,alpha*min(1.,strength));
      }
    `
  })
  const disk=new T.Mesh(new T.PlaneGeometry(7.5,7.5),mat)
  disk.name='Parry receiver'
  disk.renderOrder=4
  root.add(disk)
  // Solid rear bevel keeps the receiver readable edge-on.
  const rim=new T.Mesh(new T.TorusGeometry(radius,.066,compact?3:7,12),
    new T.MeshBasicMaterial({color:steel?'#8b9baf':'#eab16d',transparent:true,depthWrite:false}))
  rim.position.z=-.064
  rim.name='Parry bevel'
  rim.renderOrder=3
  root.add(rim)
  return t=>{
    const last=hits.findLast(h=>h.event.contact<=t)
    const age=last?t-last.event.contact:-1
    uniforms.clock.value=t
    uniforms.age.value=age
    uniforms.alpha.value=smooth(t/.25)*(1-smooth((t/r.duration-.87)/.13))
    rim.material.opacity=.85*uniforms.alpha.value
    root.rotation.y=.36+.14*Math.sin(t*1.68)+(last?.12*Math.exp(-10*age)*Math.sin(28*age):0)
    etch(t)
  }
}
