import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stream,smooth} from '../math.js'
import {loss} from './loss.js'
import {classes} from './classes.js'

// Shared jump and breakup strips. Positions stay in the ship's arrival
// frame while its hull crosses the aperture, leaving the gate behind it.
const vertex=`
attribute vec4 lane;
uniform float time,style,radius;
varying vec4 streak;
void main(){
  float t=time,u=position.x,edge=position.y;
  float a=lane.y*6.2831853;
  float q=clamp(t+.44,0.,1.);
  vec3 p=vec3(0.);
  float light=1.,hot=0.;
  float strike=exp(-abs(t)*7.);
  if(lane.x==0.){
    vec4 view=modelViewMatrix*vec4(0.,0.,0.,1.);
    vec2 uv=vec2(2.*u-1.,edge);
    float size=style==3.?1.8:1.55;
    view.xy+=uv*radius*size;
    gl_Position=projectionMatrix*view;
    streak=vec4(uv,strike,-1.);
    return;
  }
  float k=lane.x-1.;
  float flare=style==3.?1.:.62;
  if(k<4.){
    float angle=6.2831853*u;
    float r=0.,w=.021+.021*lane.z;
    if(style==3.)w*=.51+.16*sin(angle*11.+time);
    float start=q-.044*k;
    if(style==0.){
      p.x=-2.3+4.*start;
      r=.19+1.01*start;
      light=.59*strike;
    }else if(style==1.){
      r=.81+.066*k+.068*sin(angle*9.+t*13.)+.052*sin(angle*21.-t*21.);
      r*=smoothstep(.0,.32,q)*(1.-smoothstep(.54,.91,q));
      p.x=-.48+.064*k+.146*sin(angle*6.+t*13.);
      light=.68+.3*sin(13.*angle+11.*t);
    }else{
      float v=style==3.?max(.0,t-.039*k):start;
      r=.04+1.64*(1.-exp(-3.1*max(0.,v)));
      light=style==3.?exp(-v*2.):.86;
      p.x=(v-.39)*.7;
    }
    p.yz=vec2(sin(angle),cos(angle))*(r+w*edge);
    p.x+=p.z*(style==1.?.43:.29);
    if(style==3.){
      // A pressure sheet expands across the ship, perpendicular to the
      // slower wave travelling down the spine of the broken drive.
      if(k<2.){
        p=vec3(p.y*1.82,p.x*.26,p.z*1.82);
        light*=(.37+.21*sin(angle*7.+t*.89))*(.72+.28*cos(angle*15.-time*2.));
      }else{
        p.yz*=1.24;
        light*=.082;
      }
    }
    hot=.3+.3*cos(angle*12.+t*13.+k);
  }else{
    vec3 dir=vec3(0.,sin(a),cos(a));
    float size=.003+.011*lane.w;
    float len=lane.w*lane.w;
    float life=1.;
    if(style==0.){
      float speed=4.+4.8*lane.z;
      float head=3.3*(q-.43)+lane.w-.53;
      p=dir*(.21+lane.z*.76)*(.55+.85*q);
      p.x=head-(1.-u)*speed*.54;
      p.yz*=1.+.27*(1.-u);
      life=.27+.51*strike;
    }else if(style==1.){
      float b=a+u*(.24+len*.6)+t*3.;
      float r=(.69+.51*lane.z)*smoothstep(.0,.32,q)*(1.-smoothstep(.54,.91,q));
      p=vec3(-.69+.39*lane.w+.1*u,r*sin(b),r*cos(b));
      p.x+=.43*p.z+.11*sin(b*5.+t*19.);
      life=.85;
    }else{
      float v=style==3.?max(.0,t-.061*lane.z):q*.81;
      dir.x=2.*lane.w-1.;
      dir=normalize(dir);
      p=dir*(.11+(.69+2.*len)*(1.-exp(-3.7*v)))*(.58+.42*u);
      life=.3+.95*exp(-v*2.);
      size*=style==3.?2.4:1.;
    }
    p+=edge*size*vec3(.23,cos(a),-sin(a));
    light=life*u*u;
    hot=lane.y*flare;
  }
  vec4 view=modelViewMatrix*vec4(p*radius,1.);
  gl_Position=projectionMatrix*view;
  streak=vec4(u,edge,light,hot);
}`

const fragment=`
uniform vec3 tint;
uniform float gain;
varying vec4 streak;
void main(){
  float a=streak.z*(1.-abs(streak.y));
  if(streak.w<0.){
    float r=length(streak.xy);
    a*=exp(-4.3*r)+.51*exp(-abs(streak.y)*86.)*(1.-min(r,1.))+.84*exp(-r*13.);
  }
  vec3 col=mix(tint,vec3(1.,.95,.94),clamp(streak.w,0.,.81));
  gl_FragColor=vec4(col,gain*a);
}`

function particles(seed,small){
  const next=stream(seed,721),lanes=[],pos=[],index=[]
  const n=small?42:99,steps=small?32:64
  for(let i=0;i<n;i++)lanes.push(i,next(),next(),next())
  for(let i=0;i<=steps;i++){
    const a=2*i
    pos.push(i/steps,-1,0,i/steps,1,0)
    if(i<steps)index.push(a,a+1,a+2,a+1,a+3,a+2)
  }
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('lane',new T.InstancedBufferAttribute(new Float32Array(lanes),4))
  geo.setIndex(index)
  geo.instanceCount=n
  return geo
}

export function transit(group,plan,unit,flight,ship,impact){
  const {config:c,rate}=plan
  if(!plan.entry&&!Number.isFinite(unit.destroyed))return null
  const spec=classes[unit.key],kind={warp:0,rift:1,pulse:2}[c.entry]
  const tint=new T.Color(spec.paint),time={value:0},style={value:kind??0},gain={value:0}
  const radius={value:Math.max(spec.radii[1],spec.radii[2])*.97}
  const material=fxMaterial({vertex,fragment,uniforms:{time,style,tint:{value:tint},gain,radius},
    depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending})
  const mesh=new T.Mesh(particles(c.seed+unit.id,c.compact),material)
  mesh.frustumCulled=false
  mesh.name='Jump aperture'
  mesh.renderOrder=10
  group.add(mesh)
  const station={group:new T.Object3D()}
  flight(unit.arrival,station,new T.Vector3())
  const breakup=loss(group,plan,unit,flight,ship,impact)
  const wreckRotation=breakup?new T.Object3D():null
  if(wreckRotation)flight(unit.destroyed,{group:wreckRotation},new T.Vector3())
  const color=kind===1?'#8497df':kind===2?'#70c6cb':spec.paint
  return t=>{
    const death=(t-unit.destroyed)*rate
    const age=(t-unit.arrival)*rate
    const down=death>=0
    breakup?.(death)
    const visible=(!plan.entry||age>-.365)&&!down
    const scale=plan.entry?smooth((age+.36)/.26):1
    ship.group.visible=visible
    ship.group.scale.setScalar(Math.max(.001,scale))
    ship.thrust.mesh.visible=visible&&scale>.2
    mesh.visible=down?death<1.53:!!plan.entry&&age>=-.44&&age<.54
    if(!mesh.visible)return
    const anchor=down?ship.group:station.group
    mesh.position.copy(anchor.position)
    mesh.quaternion.copy(down?wreckRotation.quaternion:anchor.quaternion)
    tint.set(down?'#ff3e0c':color)
    time.value=down?death:age
    style.value=down?3:kind
    gain.value=down?(1.62+1.14*smooth(death/.11))*(1-smooth((death-.07)/1.44)):
      1.47*smooth((age+.44)/.21)*(1-smooth((age-.036)/.49))
  }
}
