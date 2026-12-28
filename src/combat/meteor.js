import * as T from 'three'
import {uploadPrefix} from './uploads.js'
import {fxMaterial} from '../core/material.js'
import {instancedFromOwned} from '../core/geometry/index.js'
import {stone,plasma} from '../packs/bolide/rock.js'
import {sat,smooth,stream} from './plan.js'
import {volume} from './volume.js'
import {birdPoint} from './phoenix.js'
import {waterWeight} from '../reactions/shoreMask.js'

const up=new T.Vector3(0,1,0),front=new T.Vector3(0,0,1),tau=2*Math.PI
const U=value=>({value})
export const meteorRadius=e=>e.variant==='phoenix'?3:e.variant==='cataclysm'?1.85:1.15

// The director and renderer sample one path at absolute time. The irregular
// mantle extends beyond the unit sphere, so stop it above an intact dome.
export function meteorPoint(e,t,out){
  if(e.pace)return birdPoint(e,t,out)
  const u=sat((t-e.launch)/Math.max(.0001,e.strike-e.launch))
  const f=u*(.16+.84*u)
  out.lerpVectors(e.origin,e.landing,f)
  if(e.groupWard)out.y+=meteorRadius(e)*1.24*f
  return out
}

// Keep the existing bolide crust and plasma shaders, with the combat
// trajectory driving their world-space body slots instead of preset paths.
export function mantle(root,colors,count,compact){
  const vectors=()=>U(Array.from({length:9},()=>new T.Vector4()))
  const uniforms={heads:vectors(),roots:vectors(),tails:vectors(),clock:U(0),seed:U(0),heat:U(0),
    ink:U(colors[1]),gold:U(colors[2]),white:U(colors[3]),wind:U(new T.Vector2())}
  const common=`
    uniform vec4 heads[9],roots[9],tails[9];
    uniform vec3 ink,gold,white;
    uniform vec2 wind;
    uniform float clock,seed,heat;
    const float kind=0.,TAU=6.28318530718,PI=3.14159265359;
    float noise2(vec2 p){return noise(p);}
    float cloud(vec2 p){return fbm(p);}
    vec3 grade(vec3 col){return col;}
  `
  const shader=(pair,add)=>fxMaterial({
    uniforms,chunks:['sat','rot','hash21_a','noise2d','fbm3'],
    vertex:common+pair[0],fragment:common+pair[1].replace('FINAL',''),
    transparent:add,depthWrite:!add,forceSinglePass:true,side:add?T.DoubleSide:T.FrontSide,
    blending:add?T.AdditiveBlending:T.NormalBlending
  })
  const slots=Array.from({length:count},(_,i)=>i),forms=[]
  for(const slot of slots){
    for(let i=0;i<(slot?2:4);i++)forms.push(slot,i)
    for(let i=0;i<(slot?3:14);i++)forms.push(slot,8+i)
  }
  const rock=new T.Mesh(instancedFromOwned(new T.IcosahedronGeometry(1,compact?7:14),count,{body:[slots,1]}),shader(stone,false))
  const flare=new T.Mesh(instancedFromOwned(new T.PlaneGeometry(1,1,compact?24:40,compact?6:12),forms.length/2,{form:[forms,2]}),shader(plasma,true))
  rock.frustumCulled=flare.frustumCulled=false
  rock.name='Meteor mantle'
  flare.name='Ablation filaments'
  flare.renderOrder=4
  root.add(rock,flare)
  return uniforms
}

// A bounded ray march in wake space. Z points back along the flight path.
// Rendering the exit hull keeps the plume visible inside a tracking shot.
export function wake(root,colors){
  const uniforms={body:U(colors[1]),edge:U(colors[2]),core:U(colors[3]),stamp:U(0),strength:U(0)}
  const mat=fxMaterial({
    uniforms,transparent:true,side:T.BackSide,depthWrite:false,
    vertex:`
      varying vec3 eye,exitPoint;
      void main(){
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        exitPoint=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`
      varying vec3 eye,exitPoint;
      uniform mat4 projectionMatrix,modelViewMatrix;
      uniform vec3 body,edge,core;
      uniform float stamp,strength;
      void main(){
        vec3 ray=normalize(exitPoint-eye);
        vec3 distanceToSide=(exitPoint+sign(ray))/(ray+vec3(.000001));
        float span=min(length(exitPoint-eye),min(distanceToSide.x,min(distanceToSide.y,distanceToSide.z)));
        if(span<=.00001)discard;
        const int steps=26;
        vec3 delta=ray*(span/float(steps));
        vec3 p=exitPoint-ray*span+delta*.5;
        vec3 depthPos=p,acc=vec3(0.);
        float alpha=0.;
        // The two noise terms add at most 3*(.058+.026)=.252.
        // Width, offset and the .085 edge then fit inside
        // .827-.19*h+.11*min(4.*h,1.) <= .8895 for 0 <= h <= 1.
        // Test a slightly wider cylinder before the first sample.
        float along=clamp(-dot(p.xy,ray.xy)/max(dot(ray.xy,ray.xy),1.e-10),0.,span);
        vec2 closest=p.xy+ray.xy*along;
        if(dot(closest,closest)>.81)discard;
        for(int i=0;i<steps;i++){
          float h=.5+.5*p.z;
          vec3 q=p*vec3(6.,6.,14.)-vec3(0.,0.,stamp*12.);
          float turbulent=dot(sin(q+sin(q.zxy*1.6)),cos(q.yzx))*.058;
          turbulent+=dot(cos(q*2.7),sin(q.zxy*2.1))*.026;
          vec2 offset=vec2(sin(h*12.-stamp*3.),cos(h*17.-stamp*2.))*.12*h;
          float width=.49-.36*h+.11*sin(h*4.);
          float r=length(p.xy-offset);
          float d=width-r+turbulent;
          float mass=smoothstep(-.085,.14,d)*smoothstep(.03,.19,h)*(1.-smoothstep(.32,.99,h));
          float lum=clamp(1.34*d+.43-.92*h+turbulent*1.36,0.,1.);
          vec3 rgb=mix(vec3(.051,.035,.043),body,smoothstep(.03,.54,lum));
          rgb=mix(rgb,edge,smoothstep(.42,.88,lum));
          rgb+=core*pow(lum,6.)*1.43;
          float a=clamp(mass*span*.133,0.,1.);
          if(alpha<.04)depthPos=p;
          acc+=(1.-alpha)*rgb*a;
          alpha+=(1.-alpha)*a;
          if(alpha>.986)break;
          p+=delta;
        }
        if(alpha<.009)discard;
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(depthPos,1.);
        gl_FragDepth=.5+.5*clip.z/clip.w;
        gl_FragColor=vec4(acc/max(alpha,.001),alpha*strength);
      }`
  })
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),mat)
  mesh.name='Meteor wake'
  mesh.renderOrder=3
  root.add(mesh)
  return (pos,axis,radius,length,t,strength)=>{
    mesh.visible=strength>.001
    if(!mesh.visible)return
    mesh.position.copy(pos).addScaledVector(axis,length*.5-radius*.45)
    mesh.scale.set(2.35*radius,2.35*radius,length*.5)
    mesh.quaternion.setFromUnitVectors(front,axis)
    uniforms.stamp.value=t
    uniforms.strength.value=strength
  }
}

// Separate counter-rotating rings, engraved with radial ticks and nested
// triangles. The small seal at the caster precedes the large gate in the sky.
function inscription(root,colors){
  const u={stamp:U(0),glow:U(0),edge:U(colors[2]),core:U(colors[3]),ink:U(colors[1])}
  const mat=fxMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,
    blending:T.AdditiveBlending,forceSinglePass:true,
    vertex:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragment:`
      varying vec2 p;
      uniform float stamp,glow;
      uniform vec3 edge,core,ink;
      float line(float d,float w){return 1.-smoothstep(w,w+max(.001,fwidth(d)),abs(d));}
      float sector(float a,float n){return (fract(a*n/6.2831853+.5)-.5)*6.2831853/n;}
      void main(){
        float r=length(p);
        if(r>.995)discard;
        float a=atan(p.y,p.x)+stamp;
        float v=sector(a,6.);
        float d=r*cos(v);
        float sparks=line(d-.526,.004)+line(r*cos(sector(a+.5236,6.))-.526,.003);
        float ring=line(r-.95,.005)+line(r-.906,.002)+line(r-.683,.006)+line(r-.61,.002);
        float ticks=line(sector(a,72.),.007)*step(.828,r)*step(r,.89);
        vec2 local=vec2(sector(a-stamp*1.6,18.)*r,r-.758);
        float marks=line(abs(local.x)+abs(local.y)*.65-.042,.004)+line(length(local)-.019,.003);
        float spokes=line(v,.006)*smoothstep(.05,.42,r)*(1.-smoothstep(.53,.69,r));
        float hot=min(1.,marks+ring+ticks+sparks*.75+spokes*.66);
        float halo=exp(-19.*abs(r-.685))+.72*exp(-31.*abs(r-.914));
        gl_FragColor=vec4(mix(ink,edge,hot)+core*hot*.72,glow*min(1.,hot+.28*halo));
      }`})
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  mesh.name='Meteor inscription'
  root.add(mesh)
  mesh.renderOrder=5
  return (pos,normal,size,angle,gain)=>{
    mesh.visible=gain>.002&&size>.001
    if(!mesh.visible)return
    mesh.position.copy(pos)
    mesh.scale.setScalar(size)
    mesh.quaternion.setFromUnitVectors(front,normal)
    u.stamp.value=angle
    u.glow.value=gain
  }
}

export function createMeteor(group,plan,cast,colors,emit){
  const root=new T.Group(),bodies=new T.Group()
  root.name='Meteor invocation'
  root.add(bodies)
  group.add(root)
  const count=plan.config.variant==='cataclysm'?7:1
  const {compact,shore}=plan.config
  const uniforms=mantle(bodies,colors,count,compact)
  const plume=wake(root,colors),blast=volume(root,colors,0)
  const [charm,crown,gate,echo,mark,shock]=Array.from({length:6},()=>inscription(root,colors))
  const debris=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({
    roughness:1,color:0x42343b,emissive:colors[1],emissiveIntensity:.064,flatShading:true
  }),compact?32:96)
  debris.name='Meteor fragments'
  debris.frustumCulled=false
  debris.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(debris)
  const position=new T.Vector3(),axis=new T.Vector3(),side=new T.Vector3(),cross=new T.Vector3()
  const point=new T.Vector3(),dir=new T.Vector3(),chip=new T.Object3D()
  const radial=(out,a)=>out.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(cross,Math.sin(a))

  return function update(t,b,muzzle,shots){
    const e=shots[0],age=t-e.strike,elapsed=t-e.launch
    root.visible=t>=b.ready&&age<1.78
    if(!root.visible)return
    const radius=meteorRadius(e),ward=e.groupWard
    const coast=!ward&&e.variant==='comet'&&Number.isFinite(shore)
    const wind=sat((t-b.ready)/(b.release-b.ready))
    const fall=sat(elapsed/(e.strike-e.launch))
    const gain=smooth(wind*1.65)*(1-smooth(elapsed/.63))
    const open=smooth((elapsed+.5)/.61)*(1-smooth((elapsed-.56)/.93))
    const heat=smooth((elapsed+.05)/.87)
    const fade=1-smooth(age/(ward?.29:.19))
    const grow=smooth((elapsed+.16)/.38)
    const power=radius*grow*fade
    const rand=stream(e.seed,531)
    const phase=rand()*tau

    meteorPoint(e,t,position)
    axis.subVectors(e.origin,e.landing)
    if(ward)axis.y-=1.24*radius
    axis.normalize()
    side.set(axis.y,-axis.x,0).normalize()
    cross.crossVectors(axis,side)
    // The staff concentrates a rising vortex before the sky gate opens.
    charm(muzzle,up,(.36+wind*.96)*gain,t*1.55,gain*.93)
    point.copy(muzzle).addScaledVector(up,.17+wind*.84)
    crown(point,up,.24+wind*.61,-t*1.88,gain*.72)
    if(gain>0)for(let i=0;i<80;i++){
      const u=(t*.78+i*.381966)%1,a=phase+i*2.4+t*4+u*5
      const r=(.15+.73*u)*(1.3-.52*wind)
      point.copy(muzzle)
      point.x+=r*Math.cos(a);point.z+=r*Math.sin(a);point.y+=u*(.38+1.67*wind)
      dir.set(-Math.sin(a),.73,Math.cos(a))
      emit(point,dir,.009,.035+u*.098,colors[i%4?2:3],gain*(1-u)*2)
    }
    gate(e.origin,axis,(3.4+3.1*open)*radius,t*.41,open*.79)
    if(open>.01)for(let i=0;i<120;i++){
      const a=i*2.39996+t*.61
      const u=(t*1.42+i*.381966)%1
      const reach=radius*(3.4+3.1*open)*(.94-.49*u)
      radial(dir,a)
      point.copy(e.origin).addScaledVector(dir,reach).addScaledVector(axis,-u*radius*1.53)
      dir.multiplyScalar(-1).addScaledVector(axis,-.58)
      emit(point,dir,.014*radius,(.13+u*.44)*radius,colors[i%3?2:3],Math.sin(Math.PI*u)*open)
    }
    point.copy(e.origin).addScaledVector(axis,-1.34*radius)
    echo(point,axis,(2.3+open)*radius,-t*.86,open*.79)
    const warning=smooth((elapsed+.36)/.8)*(1-smooth((age+.12)/.15))
    point.copy(e.landing).y+=.044
    mark(point,up,(2.72-.93*fall)*radius,t*.93,warning*(ward?.36:.74))
    bodies.visible=power>.003
    uniforms.seed.value=e.seed%811*.037
    uniforms.clock.value=t
    uniforms.heat.value=.23+.77*heat
    for(let i=0;i<count;i++){
      const angle=i*2.39996+phase+t*.84
      radial(dir,angle)
      const scale=i?.105+rand()*.21:1
      point.copy(position)
      if(i)point.addScaledVector(dir,radius*(1.39+rand()*.74)).addScaledVector(axis,radius*(.65+rand()*2.75))
      uniforms.heads.value[i].set(point.x,point.y,point.z,fade)
      uniforms.roots.value[i].set(0,0,age,power*scale)
      uniforms.tails.value[i].set(-axis.x,-axis.y,-axis.z,1)
    }
    plume(position,axis,radius,radius*(2+heat*8.6),t,grow*(.2+.8*heat)*(1-smooth(age/.56)))
    if(power>.003)for(let i=0;i<208;i++){
      const z=(rand()+t*(.33+.31*rand()))%1
      radial(dir,i*2.4+phase+z*2.1+t*.67)
      const r=power*(.86+rand()*.48+z*.91)
      point.copy(position).addScaledVector(dir,r).addScaledVector(axis,power*(z*(1.26+heat*9.4)-.45))
      dir.multiplyScalar(.23).add(axis)
      emit(point,dir,.008+rand()*.021,.053+rand()*.42*heat,colors[i%4?2:3],(1-z)*fade*1.63)
    }
    const hit=age>=0?1-smooth(age/(ward?.46:1.04)):0
    const expansion=smooth(age/.62)
    const r=radius*(.54+2.42*expansion)
    point.copy(e.landing).addScaledVector(up,ward?radius*.97:.19+expansion*radius*.96)
    blast(point,up,r*1.4,r*1.4,ward?radius*.89:r*1.42,t,hit*hit,3,expansion,e.seed)
    point.copy(e.landing).y+=.083
    shock(point,up,radius*(.41+4.15*(1-(1-sat(age/.84))**3)),phase-t,hit*.83)
    // A separate stream keeps ballistic chips stable as the plume turns off.
    const fragments=stream(e.seed,900)
    if(hit>0)for(let i=0;i<132;i++){
      const angle=i*2.39996+phase
      if(coast&&waterWeight(.77*Math.cos(angle),.77*Math.sin(angle),shore)>.5)continue
      const u=sat((age-(i*.618%1)*.056)/.64)
      const reach=radius*(.37+(4.2+Math.cos(i*13.4))*(1-(1-u)**3))
      dir.set(Math.cos(angle),.27+Math.sin(i*17.4)*.21,Math.sin(angle))
      point.copy(e.landing).addScaledVector(dir,reach)
      point.y+=.04+Math.sin(u*Math.PI)*radius*.42
      emit(point,dir,.01+hit*.027,radius*(.17+.63*(1-u)),colors[i%3?4:5],hit*(1-u)*2.1)
    }
    debris.count=0
    for(let i=0;i<debris.instanceMatrix.count;i++){
      const x=fragments(),a=i*2.39996+phase,speed=.62+fragments()*.92
      const size=radius*(.046+x*x*.15)
      if(age<0){
        if(!bodies.visible||i>=32)break
        radial(dir,a+t*.94)
        chip.position.copy(position).addScaledVector(dir,radius*(1.16+.86*x))
          .addScaledVector(axis,radius*speed*x*3.1)
        chip.scale.setScalar(size*.64*grow)
      }else{
        const q=age-x*.078
        if(q<0)continue
        const rise=(4.5+7.82*x)*q-9.81*q*q
        if(rise<0)continue
        dir.set(Math.cos(a),0,Math.sin(a))
        chip.position.copy(e.landing).addScaledVector(dir,radius*(.48+speed*(1-Math.exp(-q*2.4))*3.44))
        chip.position.y+=size+rise
        const bank=coast?1-waterWeight(.77*dir.x,.77*dir.z,shore):1
        if(bank<.01)continue
        chip.scale.setScalar(size*(1-smooth(age/1.76))*bank)
        dir.y=1.65-3.1*q
        emit(chip.position,dir,.018,.35*speed,colors[i%3?2:3],hit*1.65)
      }
      chip.scale.x*=.67
      chip.scale.z*=1.24
      chip.rotation.set(a+t*x*6,t*speed*4,a)
      chip.updateMatrix()
      debris.setMatrixAt(debris.count++,chip.matrix)
    }
    debris.visible=debris.count>0
    uploadPrefix(debris.instanceMatrix,debris.count)
  }
}
