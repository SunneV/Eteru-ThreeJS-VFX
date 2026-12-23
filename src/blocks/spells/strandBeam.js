import {AdditiveBlending} from 'three'
import {copiesOf,surface} from '../../effects/formKit/index.js'

// A beam of plasma on one strip that faces the eye: a white heart, five
// strands that wind round it, a torn sheath and pulses that run forward. It is
// drawn along x, `uSpan` metres long, from -uSpan/2 to +uSpan/2.
// beam: radius, how far its front has come (0 to 1), how thick it still is,
// brightness.
const shape=`
uniform float uSpan;
uniform vec4 beam;
vec3 surface(vec2 u){
  float s=u.y*beam.y*uSpan;
  vec3 p=vec3(s-.5*uSpan,0.,0.),side=normalize(cross(vec3(1.,0.,0.),eyePoint()-p)+1e-5);
  float open=smoothstep(-.02,.09,s/max(1.,uSpan));
  return p+side*(u.x-.5)*2.*beam.x*5.2*(.35+.65*open);
}
`
const paint=`
uniform float life,second,uSpan,pattern;
uniform vec4 beam;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  if(beam.w<=.003||beam.y<=.001)discard;
  float s=h.uv.y*beam.y*uSpan/(beam.x*6.5),x=(h.uv.x*2.-1.)*5.2,T=life*second;
  float nose=(1.-h.uv.y)*beam.y*uSpan/(beam.x*9.);
  x/=max(.12,sqrt(min(1.,nose)));
  float broad=strata(vec3(s*.62-T*9.,x*.34,pattern)),fine=lattice(vec3(s*2.7-T*27.,x*1.35+broad*2.,pattern+4.));
  float pulse=pow(.5+.5*sin(s*1.25-T*21.+3.*lattice(vec3(s*.4-T*4.,1.,pattern))),2.);
  float thick=max(.06,beam.z),off=(broad-.5)*.9;
  float core=exp(-pow((x+off*.7)/((.34+.24*pulse)*thick),2.));
  float strands=0.;
  for(int i=0;i<5;i++){
    float n=float(i),a=s*(.95+.17*n)-T*(12.+2.3*n)+n*1.2566+pattern+1.9*lattice(vec3(s*.33-T*3.4,n,pattern));
    float c=sin(a)*(1.0+.85*lattice(vec3(s*.55-T*6.,n+9.,pattern)))*mix(.35,1.,thick),d=abs(x-c);
    strands+=(exp(-d*d*34.)+.20*exp(-d*3.4))*(.62+.38*cos(a));
  }
  // The sheath tears into tongues that lag behind.
  float far=abs(x)-(.75+2.5*(broad-.36)+.55*pulse)*mix(.5,1.,thick);
  float sheath=smoothstep(.75,-.55,far)*(.22+1.0*fine*fine)*smoothstep(0.,.35,thick);
  float halo=exp(-abs(x)*1.05)*.20;
  vec3 hot=mix(glow,vec3(1.),.45);
  vec3 col=hot*core*1.55+mix(body,glow,.62)*strands*.72*(.75+.7*pulse)+mix(deep,body,.30+.7*fine)*sheath*.72+body*halo;
  float tip=smoothstep(0.,.12,nose),edge=smoothstep(5.2,3.4,abs(x))*smoothstep(1.,.75,abs(h.uv.x*2.-1.));
  return vec4(col,min(1.,(core+strands*.8+sheath+halo)*edge*tip)*beam.w);
}
`
// Rings of pressed air that the beam pushes through.
const ringShape=`
uniform float uSpan,life,second;
uniform vec4 beam;
vec3 surface(vec2 u){
  float f=fract(life*second*(1.5+.5*trait.y)+trait.x),r=beam.x*(1.5+4.6*f)*(.8+.4*trait.z),a=u.x*6.2832;
  float s=pow(f,.8)*beam.y*uSpan;
  return vec3(s-.5*uSpan-(u.y-.5)*beam.x*2.6,cos(a)*(r+(u.y-.5)*beam.x*1.6),sin(a)*(r+(u.y-.5)*beam.x*1.6));
}
`
const ringPaint=`
uniform float life,second,pattern;
uniform vec4 beam;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float f=fract(life*second*(1.5+.5*h.trait.y)+h.trait.x),v=abs(h.uv.y*2.-1.),n=lattice(vec3(cos(h.uv.x*6.2832)*3.1,sin(h.uv.x*6.2832)*3.1,h.trait.w*20.+pattern+f*5.));
  float line=exp(-v*v*9.)*smoothstep(.25,.75,n)*(1.-f)*(1.-f)*smoothstep(0.,.12,f)*beam.w*beam.z;
  if(line<.005)discard;
  return vec4(mix(body,glow,.6)*1.5,line*.75);
}
`
export function strandBeam(group,{name,uniforms,detail,roll,rings=5,order=5}){
  const own={...uniforms,uSpan:{value:1},beam:{value:[.1,0,1,0]}}
  const mesh=surface(group,{name,columns:detail.pick(6,4,2),rows:detail.pick(48,28,14),uniforms:own,detail,shape,paint,transparent:true,blending:AdditiveBlending,order})
  const waves=rings?surface(mesh,{name:name+'-air',columns:detail.pick(40,26,16),rows:2,copies:copiesOf(detail.copies(rings,2),(i,n)=>[[0,0,0,i+1],[(i+roll.next()*.6)/n,roll.next(),roll.next(),roll.next()]]),
    uniforms:own,detail,shape:ringShape,paint:ringPaint,transparent:true,blending:AdditiveBlending,order}):null
  return {mesh,waves,uniforms:own,set(radius,front,thick,power){own.beam.value=[radius,front,thick,power]}}
}
