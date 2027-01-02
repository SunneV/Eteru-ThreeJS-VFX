import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {cards} from './plume.js'

// The reactor itself. Card 0 is the point that swallows the light and the
// blinding flash, 1 and 2 are tilted pressure rings, 3 is the faint sphere
// that runs ahead of them. Rings lie in space, the others face the lens.
const vertex=`
attribute vec4 plane;
attribute vec3 across,up;
uniform float core,size;
uniform vec3 heart;
varying vec2 disc;
varying vec3 state;
void main(){
  float kind=plane.x,t=max(0.,core-plane.y);
  float reach=kind<.5?size*(core<0.?1.1:5.2):size*(.25+plane.z*(1.-exp(-plane.w*t)));
  disc=position.xy;
  state=vec3(kind,t,core);
  vec4 view;
  if(kind>.5&&kind<2.5)view=modelViewMatrix*vec4(heart+(across*position.x+up*position.y)*reach,1.);
  else{
    view=modelViewMatrix*vec4(heart,1.);
    // Before the release the point shines through. The flash then stands
    // behind the plates, which cut their outline out of it.
    float lift=core<0.?min(.6,.9*size/max(1.,-view.z)):0.;
    if(kind<.5)view.xyz*=1.-lift;
    view.xy+=position.xy*reach*(kind<.5?1.-lift:1.);
  }
  gl_Position=projectionMatrix*view;
}`
const fragment=`
varying vec2 disc;
varying vec3 state;
uniform vec3 coreColor,ringColor,fireColor;
uniform float seed;
void main(){
  float r=length(disc),t=state.y,kind=state.x;
  vec3 color=vec3(0.);
  float edge=1.-smoothstep(.82,1.,r);
  if(kind<.5){
    if(state.z<0.){
      // The last light collapses into one point with a dark halo.
      float k=smoothstep(-.4,-.02,state.z);
      float ring=exp(-abs(r-.62*(1.-k*k)-.02)*42.)*k*(1.-k)*3.;
      color=coreColor*(exp(-r*r*900.)*6.*k+exp(-r*34.)*1.4*k+ring*.35);
      color+=coreColor*exp(-abs(disc.y)*180.)*exp(-abs(disc.x)*7.)*k*k*1.2;
    }else{
      float a=atan(disc.y,disc.x+.00001);
      float rays=.5+.5*sin(a*7.+seed)*sin(a*13.-seed*2.);
      float flash=exp(-9.5*t),glow=exp(-1.9*t);
      color=coreColor*flash*(.017/(r*r+.006)*(1.-smoothstep(.12,.8,r))+.55*exp(-r*7.5)*(.15+1.5*rays));
      color+=coreColor*flash*2.3*exp(-abs(disc.y)*150.)*exp(-abs(disc.x)*2.6);
      color+=mix(fireColor,ringColor,.4)*glow*(.42*exp(-r*r*46.)+.11*exp(-r*5.));
      color*=smoothstep(0.,.02,state.z)*.4+.6;
    }
  }else if(kind<2.5){
    float a=atan(disc.y,disc.x+.00001);
    vec2 v=vec2(cos(a),sin(a));
    float wave=n2(v*5.+seed)*.6+n2(v*17.-seed+t*.6)*.4;
    float rim=.93-(kind<1.5?.035:.014)*wave;
    float width=kind<1.5?mix(60.,24.,exp(-2.*t)):90.;
    float front=exp(-abs(r-rim)*width);
    float inner=smoothstep(.1,rim,r)*step(r,rim)*pow(r,5.);
    float streaks=.35+1.3*n2(vec2(a*11.+seed,r*2.-t*.8))*n2(v*31.+r*3.);
    float life=kind<1.5?exp(-1.15*t):exp(-2.3*t);
    color=ringColor*front*(1.2+1.6*wave)*life*(kind<1.5?2.3:.38)+coreColor*front*exp(-4.*t)*3.4;
    color+=mix(fireColor,ringColor,r)*inner*streaks*life*(kind<1.5?1.05:.12);
    color*=smoothstep(0.,.03,t);
  }else{
    float rim=exp(-abs(r-.9)*30.)+.22*smoothstep(.3,.9,r)*step(r,.9);
    color=coreColor*rim*exp(-3.4*t)*.5*smoothstep(0.,.03,t);
  }
  gl_FragColor=vec4(color*edge,1.);
}`

export function nova(parent,shared,context){
  const {manner,random,big,size,impact}=context
  const planes=[],across=[],up=[]
  const normal=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  function card(kind,delay,reach,speed,tilt){
    planes.push(kind,delay,reach,speed)
    normal.set(...tilt as [number,number,number]).normalize()
    a.set(.3,.2,1).cross(normal).normalize()
    b.crossVectors(normal,a)
    across.push(a.x,a.y,a.z)
    up.push(b.x,b.y,b.z)
  }
  const lean=random()>.5?1:-1
  card(0,0,1,1,[0,0,1])
  card(1,.01,big?3.6:2.6,big?1.05:2.6,[.34*lean,.86,.5])
  card(2,.07,big?2.5:1.7,big?1.7:3.4,[-.72*lean,.4,.62])
  card(3,0,big?4.4:2.8,big?2.1:3.8,[0,0,1])
  const color=hex=>({value:new T.Color(hex)})
  const mesh=new T.Mesh(cards({plane:[planes,4],across:[across,3],up:[up,3]}),fxMaterial({vertex,fragment,
    chunks:['hash21_a','n2'],transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    uniforms:{...shared,size:{value:size},heart:{value:impact?impact.clone().multiplyScalar(.3):new T.Vector3()},seed:{value:random()*40},
      coreColor:color(manner.core),ringColor:color(manner.ring),fireColor:color(manner.fire)}}))
  mesh.name='Core flash and pressure rings'
  mesh.renderOrder=12
  parent.add(mesh)
  return mesh
}
