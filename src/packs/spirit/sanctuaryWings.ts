import {instancedPlane} from '../../core/geometry/index.js'

// Quill attachments, the wrist bend, and the tips of the flight feathers.
// Lower primaries reach forward to cup the flower. Smaller rows overlap
// the same skeleton, with successively softer, rounder vanes.
const primaries=[
  [1.32,3.54,3.11,4.21,3.35,6.06,.295],
  [1.66,3.58,3.54,4.01,4.06,5.63,.336],
  [1.73,3.48,3.57,3.77,4.53,5.11,.337],
  [1.74,3.34,3.64,3.50,4.77,4.57,.352],
  [1.64,3.19,3.66,3.27,4.88,3.93,.371],
  [1.51,3.08,3.52,3.02,4.85,3.31,.385],
  [1.38,2.99,3.26,2.82,4.69,2.69,.374],
  [1.22,2.81,3.21,2.49,4.43,2.08,.369],
  [1.06,2.66,3.05,2.14,4.07,1.56,.367],
  [.97,2.52,2.77,1.82,3.61,1.09,.371],
  [.68,2.43,2.39,1.52,3.08,.75,.352],
  [.55,2.18,2.07,1.21,2.54,.52,.314],
  [.38,1.99,1.72,.93,1.96,.48,.28]
]

export function plumage(detail,random){
  const root=[],bend=[],tip=[]
  const count=primaries.length
  for(let row=0;row<4;row++){
    const reach=[1,.736,.503,.31][row],size=[1,.92,.72,.69][row]
    for(let i=0;i<count;i++){
      const f=i/(count-1),[x,y,bx,by,X,Y,w]=primaries[i]
      const salt=random(),splay=random()-.5
      const u=reach+.054*splay,crest=Math.sin(Math.PI*f)
      const baseX=x*(1-.245*row),baseY=y-.14*row+.14*crest
      const h=by+.5*(1-f)*row
      const z=-1.24+.61*f+.38*row
      const endX=X*u+.17*(1-u)+.4*crest*(1-u)
      const endY=Y*u+(.97+3.3*(1-f))*(1-u)+.14*splay
      const endZ=z+(.61+1.24*f*f)*u+.17*salt
      for(const side of [-1,1]){
        root.push(baseX,baseY,z,side)
        bend.push(.17*baseX+.84*bx*u+.27*row,h*u+baseY*(1-u)-.33*(1-f),z+.27-.17*crest,row)
        tip.push(endX,endY,endZ,w*size*(.92+.19*salt))
      }
    }
  }
  return instancedPlane({segX:Math.max(4,Math.round(10*detail)),segY:Math.max(10,Math.round(29*detail)),
    count:root.length/4,attributes:{root:[root,4],bend:[bend,4],tip:[tip,4]}})
}

const vertex=`
attribute vec4 root,bend,tip;
varying vec4 quill;
varying vec3 eye;
varying vec2 stride;
void main(){
  float s=2.*uv.x-1.,v=uv.y,side=root.w,row=bend.w;
  float low=clamp(1.05-tip.y*.17,0.,1.);
  float delay=.052*low+.012*row;
  float spread=smoothstep(.046+delay,.335+delay,phase);
  float veil=smoothstep(.39,.55,phase);
  float release=smoothstep(.745+delay,.94+delay,phase);
  float stroke=exp(-sq((phase-.36-delay)*15.));
  float fall=sin((phase-.34)*28.)*exp(-max(0.,phase-.34)*11.)*spread;
  float t=v*mix(.36,1.,spread),t1=1.-t;
  vec3 p=root.xyz*t1*t1+2.*bend.xyz*t1*t+tip.xyz*t*t;
  vec2 d=normalize(mix(bend.xy-root.xy,tip.xy-bend.xy,t)+vec2(.0001));
  float vane=pow(max(0.,sin(PI*v)),.603-.066*row);
  float w=tip.w*vane*(1.08-.12*v)*(1.+.17*s);
  p.xy+=vec2(-d.y,d.x)*s*w;
  p.z+=w*(.36-.61*abs(s)+.31*s)+.035*sin(tip.y*8.)*v;
  float fold=1.-spread;
  float mass=clamp((p.x-.13)*.205,0.,1.);
  float bow=sin(1.7*clock+low*1.6+salt*TAU)*.122;
  p.y+=mass*(bow+.46*stroke-.35*veil+.22*fall);
  p.x*=1.+.068*stroke-.11*veil*low;
  p.z+=mass*(.59*veil+.22*fall+.47*bow);
  p.xy=mix(p.xy,vec2(.13+.21*p.x,1.31+(p.y-1.6)*.58),fold);
  p.z-=1.17*fold;
  p.x+=.32*release*(1.-low);
  p.y+=release*(.63+1.6*mass);
  p.z+=.77*release*low;
  p.x*=side*.941;
  p.y=2.28+.89*(p.y-2.28);
  p.xz+=wind*(.021*mass+.08*release);
  vec4 view=modelViewMatrix*vec4(p,1.);
  eye=-view.xyz;
  quill=vec4(s,v,row,low);
  stride=vec2(spread,release);
  gl_Position=projectionMatrix*view;
}`
const fragment=`
varying vec4 quill;
varying vec3 eye;
varying vec2 stride;
void main(){
  float s=quill.x,v=quill.y,row=quill.z,low=quill.w;
  float d=abs(s),edge=1.-d;
  float shaft=v-(.066+.023*row)*d*(1.17-.38*v)+.006*sin(13.*v+s*3.);
  float barb=shaft*(48.-5.*row)+low*4.+salt;
  float mark=abs(fract(barb*.217+.19*sin(11.*barb+low))-.5);
  float split=1.-smoothstep(.007,.048+fwidth(mark)*.45,mark);
  float tooth=sin(barb*TAU*1.67)*.012+.015*sin(28.*barb);
  float contour=edge+tooth-.21*split*smoothstep(.31,.77,v);
  float dissolve=v+.09*sin(13.*s+19.*v)+.03*sin(barb*TAU);
  float fade=smoothstep(-.05,.11,contour)*smoothstep(.02,.53,stride.x);
  float loss=smoothstep(-.12,.08,1.09-1.32*stride.y-dissolve);
  if(fade*loss<.035)discard;
  vec3 n=normalize(cross(dFdx(eye),dFdy(eye))+vec3(.000001));
  float light=abs(dot(n,normalize(vec3(.24,.74,.72))));
  float ridge=exp(-d*45.)+.27*exp(-d*8.);
  float silk=.5+.5*cos(TAU*barb+.31*sin(4.*s));
  float grain=sin(TAU*3.*barb)*max(0.,1.-1.4*fwidth(barb));
  float shade=.38+.21*light+.15*silk+.039*grain-.21*d;
  float ivory=smoothstep(.28,1.14,v+.18*s+.01*row);
  vec3 shadow=lo*.92+mid*(.13+.015*row);
  vec3 bone=mix(mid,hi,.71+.21*light);
  vec3 color=mix(shadow,bone,ivory)*shade;
  float trim=exp(-abs(contour-.041)*31.)*smoothstep(.24,.52,v);
  float gilding=exp(-abs(shaft-.77-.05*sin(11.*low))*93.);
  float pulse=exp(-sq((v+low*.34-.4-.78*sin(2.84*clock-low))*7.));
  float sweep=exp(-sq((low-.1-3.1*(phase-.38))*8.));
  color+=mid*(.21*ridge+.38*trim+.2*gilding+.19*sweep);
  color+=hi*(.079*ridge+.056*trim+.13*pulse*(.46+silk));
  color+=mid*(1.-loss)*1.1;
  gl_FragColor=vec4(color*strength*.72,fade*loss);
}`
export const featherInk={vertex,fragment}
