import * as T from 'three'
import {mulberry32} from '../core/rng.js'
import {fxMaterial} from '../core/material.js'
import {jumpDuration} from './transit.js'
import {disposeTree} from '../core/dispose.js'

const colors=[
  ['#51ccfc','#886ac8'],['#7ee2f4','#ff876a'],['#9ba7ff','#42d5dc'],['#ffb275','#cf638c'],
  ['#2edec1','#5092df'],['#77b8ff','#ec9a73'],['#fdb073','#569bef'],['#a499ff','#53e9eb']
]

// The vanishing point is a finite point ahead of the bow. Projecting it
// with the actual view offset keeps the corridor aligned in portrait too.
const vertex=`
attribute vec4 lane;
uniform vec3 bow,origin;
uniform float time,clearance,stream;
varying vec2 point,trail;
varying vec2 light;
void main(){
  vec3 eye=(viewMatrix*vec4(origin,1.)).xyz;
  vec3 axis=mat3(viewMatrix)*bow;
  vec4 target=projectionMatrix*vec4(eye+axis*max(4.,-.84*eye.z),1.);
  vec2 center=clamp(target.xy/max(.01,target.w),vec2(-.45),vec2(.45));
  vec2 screen=vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
  vec2 ndc=position.xy;
  light=vec2(-1.);
  trail=vec2(0.);
  if(lane.y>0.){
    float braking=smoothstep(.48,.82,time);
    float elapsed=stream-.45*max(0.,time-.48)*braking;
    float age=fract(lane.x+elapsed*lane.y);
    float radius=.17/(1.045-age);
    float extent=(.46+.33*lane.z)*(1.-.88*braking);
    float span=mix(radius*(1.-extent),radius,position.y);
    float angle=position.x+.045*elapsed+.059*sin(position.x*3.+elapsed);
    vec2 ray=vec2(cos(angle),sin(angle));
    float size=max(.008,lane.w*(.36+.7*radius));
    vec2 offset=span*ray+position.z*size*vec2(-ray.y,ray.x);
    ndc=center+screen*offset;
    float rise=smoothstep(.37,.84,age)*(1.-smoothstep(.96,1.,age));
    light=vec2(rise*(.63+.37*lane.z),lane.z);
    trail=position.yz;
  }
  point=(ndc-center)/screen;
  // The crossing surface passes just ahead of the bow, revealing
  // distant threats through the opening, always behind the player.
  vec4 front=projectionMatrix*vec4(0.,0.,min(-2.,eye.z-clearance),1.);
  gl_Position=vec4(ndc,front.z/front.w,1.);
}`

// A dark moving wall opens onto the actual sky. The streaks then add
// light to it in this same premultiplied batch. The last wisps coast
// past the stern while the drive starts, without a white frame.
const fragment=`
uniform vec3 gas,edge;
uniform float time,stream;
varying vec2 point,trail,light;
void main(){
  float opening=smoothstep(.43,.75,time);
  float veil=1.-smoothstep(.5,.775,time);
  float r=length(point);
  float a=atan(point.y,point.x+.00001);
  float angle=a*5.-.63*stream;
  float wave=.044*sin(angle)+.022*cos(a*9.+.8*time)+.012*sin(a*22.-time*1.1);
  float rim=.08+.123*smoothstep(.03,.46,time)+2.28*opening*opening;
  float delta=r*(1.+wave)-rim;
  float wall=smoothstep(-.032,.121,delta);
  if(light.x>=0.){
    float crossLane=trail.y*trail.y;
    float blur=min(1.,fwidth(trail.y));
    float softness=exp(-19.*crossLane/(1.+3.*blur*blur))/(1.+1.4*blur)+.29*exp(-3.8*crossLane);
    float tail=trail.x*trail.x*(1.-smoothstep(.91,1.,trail.x));
    float head=exp(-360.*(trail.x-.875)*(trail.x-.875));
    float power=(tail*.55+head*.39)*softness*light.x;
    vec3 dye=mix(gas,edge,smoothstep(.47,.99,light.y));
    vec3 col=mix(dye,vec3(.85,.94,1.),.43*head);
    gl_FragColor=vec4(col*power*(.16+.84*wall)*(1.-smoothstep(.58,.88,time)),0.);
    return;
  }
  float speed=7.6*stream;
  float depth=1./(.31+r);
  float ridges=sin(depth*4.8+speed+2.*wave);
  float streaming=sin(angle+depth*.62)+.62*cos(a*11.+speed*.23+depth);
  float folds=.5+.5*sin(a*29.+2.6*streaming+depth*1.1+speed*.28);
  float haze=.48+.17*ridges+.14*streaming+.16*folds;
  float swell=depth*9.+speed*2.7+.61*streaming+.74*folds;
  float fibers=.5+.5*sin(a*37.+1.8*streaming+swell*.34);
  float crests=exp(-3.9*(1.-cos(swell)))*(.17+.71*fibers);
  float plasma=exp(-abs(delta)*10.)*(.46+.43*folds+.12*ridges);
  float shock=exp(-abs(delta)*76.)+exp(-abs(delta-.049)*50.)*.36;
  float sun=exp(-abs(point.y)*49.-abs(point.x)*1.5);
  vec3 dye=mix(gas,edge,.49+.35*sin(angle+.67*depth)+.15*ridges);
  vec3 glow=dye*(.11+.18*haze)*wall+gas*plasma*.42;
  glow+=mix(gas,vec3(.93,.97,1.),.47)*(.4*shock+.12*sun);
  glow+=(vec3(.009,.014,.033)+.044*edge*haze)*smoothstep(.0,.11,r);
  glow+=wall*dye*(.11*crests+.054*fibers*folds);
  float opaque=mix(.995,.91*wall+.07,smoothstep(.43,.57,time))*veil;
  float entry=smoothstep(.0,.11,stream);
  gl_FragColor=entry*vec4(glow*veil,opaque);
}`

// The leading quad and all perspective ribbons share a single draw.
// Every lane fades before it recycles. Replaying a jump keeps its pattern.
function corridor(){
  const coords=[-1,-1,0,1,-1,0,1,1,0,-1,1,0],lanes=Array(16).fill(0)
  const index=[0,1,2,0,2,3],random=mulberry32(7519)
  for(let i=0;i<488;i++){
    const angle=random()*2*Math.PI,lag=random(),tint=random()
    const speed=i<110?2.36+random()*.46:1.04+random()*.84
    const width=i<110?.011+random()*.023:.0034+random()*.008
    const base=coords.length/3
    coords.push(angle,0,-1,angle,1,-1,angle,1,1,angle,0,1)
    for(let n=0;n<4;n++)lanes.push(lag,speed,tint,width)
    index.push(base,base+1,base+2,base,base+2,base+3)
  }
  const geo=new T.BufferGeometry().setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('lane',new T.Float32BufferAttribute(lanes,4))
  return geo
}

export function jump(scene){
  const time={value:0},origin={value:new T.Vector3()},bow={value:new T.Vector3()}
  const gas={value:new T.Color()},edge={value:new T.Color()}
  const clearance={value:0},stream={value:0}
  const material=fxMaterial({vertex,fragment,uniforms:{time,origin,bow,gas,edge,clearance,stream},
    colorspace:false,transparent:true,premultipliedAlpha:true,depthWrite:false})
  const front=new T.Mesh(corridor(),material)
  front.name='Slipstream'
  front.renderOrder=-501
  front.frustumCulled=false
  front.visible=false
  scene.add(front)
  let system=-1,disposed=false
  function update(left,player,index=0,charge=0){
    if(disposed)return
    time.value=T.MathUtils.clamp(1-left/jumpDuration,0,1)
    stream.value=time.value+charge/jumpDuration
    front.visible=left>0&&time.value<.88
    if(!front.visible)return
    const heading=player?.heading??0
    clearance.value=Math.max(3,1.65*(player?.radius??0))
    bow.value.set(Math.cos(heading),0,Math.sin(heading))
    origin.value.set(player?.x??0,player?.y??0,player?.z??0)
    if(index===system)return
    system=index
    const palette=colors[index%colors.length]
    gas.value.set(palette[0]).convertLinearToSRGB()
    edge.value.set(palette[1]).convertLinearToSRGB()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(front)
  }
  return {update,dispose}
}
