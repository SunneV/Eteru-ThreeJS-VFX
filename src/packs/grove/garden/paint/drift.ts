import {InstancedBufferGeometry,InstancedInterleavedBuffer,InterleavedBufferAttribute,PlaneGeometry} from 'three'
import {inked} from '../../shaders.js'
import {mulberry32} from '../../../../core/rng.js'
import {ink,stream} from '../mesh/geometry.js'
import {displacement} from './wind.js'

// Both an individual leaf and a clutch of powder start on an actual shoot.
// Powder lifts on release, breaks apart, then settles faster than the leaves.
export function driftGeometry(plant,lod,density){
  const anchors=[]
  for(const s of plant.sprays){
    if(s.fixed)continue
    const i=Math.max(1,s.path.length-2)
    anchors.push({at:s.path[i],rig:s.rig[i],weight:s.weights[i],color:s.color})
  }
  for(const c of plant.clouds)if(!c.fixed)anchors.push(c)
  if(!anchors.length)return
  const rand=mulberry32(plant.streams.debris),data=[]
  const n=Math.floor([110,78,43,24][lod]*Math.min(1,density))
  for(let i=0;i<n;i++){
    const anchor=anchors[Math.floor(rand()*anchors.length)]
    const {at,weight,color}=anchor
    const rgb=ink(color)
    const flakes=i%3===0?4:1
    for(let k=0;k<flakes;k++){
      data.push(...at,weight,rand(),rand(),rand(),rand(),...rgb,k?1:0,...anchor.rig)
    }
  }
  const mist=stream(plant.stream,62371)
  const [radius]=plant.extent
  for(let i=0;i<Math.floor(n*.86);i++){
    const [x,y,z,rx,ry,rz]=plant.lobes[Math.floor(mist()*plant.lobes.length)]
    const a=mist()*6.28318,r=.6+mist()*.74
    const px=x+Math.cos(a)*(rx*r+radius*.17),pz=z+Math.sin(a)*(rz*r+radius*.17)
    const py=y+(mist()-.53)*(ry*1.52+plant.height*.28)
    data.push(px,py,pz,0,mist(),mist(),mist(),mist(),0,0,0,2,0,0,0,0)
  }
  const g=new InstancedBufferGeometry(),quad=new PlaneGeometry()
  g.setIndex(quad.index)
  for(const [name,attr] of Object.entries(quad.attributes))g.setAttribute(name,attr)
  const buf=new InstancedInterleavedBuffer(new Float32Array(data),16)
  g.setAttribute('anchor',new InterleavedBufferAttribute(buf,4,0))
  g.setAttribute('flight',new InterleavedBufferAttribute(buf,4,4))
  g.setAttribute('hue',new InterleavedBufferAttribute(buf,4,8))
  g.setAttribute('elastic',new InterleavedBufferAttribute(buf,4,12))
  g.instanceCount=data.length/16
  return g
}

const vary=`
  varying float pollen;
  varying vec2 brushUV;
  varying vec4 drift;
`
export const driftVertex=displacement+vary+`
  attribute vec4 anchor,flight,hue;
  uniform vec3 light,glow;
  void main(){
    brushUV=uv;
    pollen=hue.w;
    // Camera-facing grains are expanded in view space, so restore the
    // object scale that the rest of the plant receives from modelView.
    float unit=length(modelViewMatrix[0].xyz);
    vec3 start=anchor.xyz;
    vec3 p=bend(start,anchor.w);
    float flake=hue.w;
    if(flake>1.5){
      float a=flight.y*6.2831853+time*.62831853*(1.+floor(flight.z*2.));
      p=start+min(height,reach*1.72)*.032*vec3(sin(a),cos(a),sin(a+flight.z));
      p.xz+=height*downwind(wind*gust*flight.w*.113,0.);
      vec4 view=modelViewMatrix*vec4(p,1.);
      float scale=min(height,reach*2.08);
      view.xy+=position.xy*unit*scale*(.0079+.018*flight.w);
      float fade=(.48+.38*sin(2.*a+flight.x*6.28))*(1.-gate)*smoothstep(.0,.135,p.y/height);
      drift=vec4(mix(glow,vec3(.87,.97,1.),snow),fade);
      gl_Position=projectionMatrix*view;
      return;
    }
    float release=detachment(start);
    float birth=flake>.5?release+flight.x*.43:1.55+flight.x*4.54;
    float life=mix(2.48+flight.y*1.25,1.34+.91*flight.y,flake);
    float t=clamp((time-birth)/life,0.,1.);
    float phase=t*12.+flight.y*6.28;
    float across=sin(phase)*.077+.31*(flight.z-.5);
    float glide=(.65+flight.z*.57)*t*(1.-t*.26);
    p.xz+=height*downwind(wind*glide*mix(.83,.56,flake),across*t);
    p.y+=height*t*(.14+.09*flight.w+.12*cos(phase)-(.77+.21*flake)*t);
    float fade=smoothstep(.0,.08,t)*(1.-smoothstep(.72,1.,t))*smoothstep(.0,.044,p.y/height);
    float howMany=flake>.5?snow*min(1.,releaseForce()):(1.-snow*.8)*smoothstep(.03,.89,wind);
    float radius=height*(.006+.026*flight.w)*mix(1.,.51,flake);
    float turn=phase*(.76+flight.z*.55);
    vec3 c=hue.r<0.?light*(1.+.23*flight.z):hue.rgb;
    vec4 view;
    if(flake>.5){
      view=modelViewMatrix*vec4(p,1.);
      view.xy+=position.xy*unit*radius;
    }else{
      // Spin about a tumbling stem in plant space. Opposite corners curl
      // along the midrib, so a falling leaf flashes as its underside turns.
      float tilt=sin(.91*phase+flight.w*5.)*1.35;
      vec3 u=vec3(cos(turn),0.,sin(turn));
      vec3 axis=vec3(-u.z*sin(tilt),cos(tilt),u.x*sin(tilt));
      vec3 n=cross(u,axis);
      vec3 fold=u*(.73*position.x)+axis*position.y+n*(.46*position.x*position.y);
      view=modelViewMatrix*vec4(p+radius*fold,1.);
      c*=.81+.28*abs(n.y)+.11*n.x;
    }
    drift=vec4(mix(c,vec3(.88,.96,1.),flake),fade*howMany*(1.-gate));
    gl_Position=projectionMatrix*view;
  }
`
export const driftFragment=vary+inked+`
  uniform sampler2D sheet;
  uniform vec4 leafRect;
  void main(){
    if(pollen>1.5){
      float d=length(brushUV-.5)*2.;
      if(d>1.)discard;
      float core=exp(-d*d*9.);
      vec3 c=mix(drift.rgb,vec3(1.,1.,.92),core*.71);
      gl_FragColor=vec4(inked(c),clamp(drift.a*(core+.46*exp(-d*d*3.)),0.,.9));
    }else if(pollen>.5){
      vec2 p=brushUV-.5;
      float core=1.-smoothstep(.04,.44,length(p));
      float splinter=1.-smoothstep(.025,.19,length(p-vec2(.24,-.18)));
      float alpha=max(core,.65*splinter)*drift.a;
      if(alpha<.015)discard;
      gl_FragColor=vec4(inked(drift.rgb*(.85+.15*core)),alpha);
    }else{
      vec4 dab=texture2D(sheet,leafRect.xy+brushUV*leafRect.zw);
      if(dab.a*drift.a<.025)discard;
      gl_FragColor=vec4(inked(drift.rgb*(.82+.21*dab.r)),drift.a*dab.a);
    }
  }
`
