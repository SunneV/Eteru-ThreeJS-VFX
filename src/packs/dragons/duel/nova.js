import {AdditiveBlending,Vector3} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {middle} from './flights.js'
import {DUEL} from './score.js'

// What the last blow throws over the whole sky, apart from its own body: a needle
// of light from one horizon to the other, a wave of fire and current that races
// over the sea of clouds, and what was left of both shots, in long burning arcs.
const {last}=DUEL,f=x=>x.toFixed(3)
const common=grit+`
uniform float uT;
uniform vec3 uHeart;
varying float vLeft,vLong;
varying vec2 vSide;
`
const needle=common+`
vec3 surface(vec2 u){
  float t=uT-${f(last)};vLeft=t<0.?0.:exp(-t*6.5)*smoothstep(0.,.02,t);vLong=0.;
  if(vLeft<.004)return vec3(0.,-99.,0.);
  vec3 eye=eyePoint(),go=normalize(uHeart-eye),x=normalize(cross(go,vec3(0.,1.,0.))),y=cross(x,go);
  float wide=(seat.x<.5?620.:90.)*(.12+.88*(1.-exp(-t*30.))),high=(seat.x<.5?9.:70.)*(.25+.75*exp(-t*10.));
  vSide=(u-.5)*2.;
  return uHeart+x*vSide.x*wide+y*vSide.y*high-go*6.;
}
`
const needlePaint=`
uniform vec3 body,glow,body2,glow2;
varying float vLeft,vLong;
varying vec2 vSide;
vec4 paint(Hit h){
  float x=abs(vSide.x),y=abs(vSide.y);vec3 c=mix(mix(body,glow,.55),mix(body2,glow2,.55),smoothstep(-.10,.10,vSide.x));
  float p=h.seat.x<.5?exp(-y*(9.+60.*x))*pow(1.-x,1.5)*(1.-y):pow(max(0.,1.-length(vSide)),3.);
  return vec4(mix(c,vec3(1.),exp(-x*9.)*.8)*p*vLeft*(h.seat.x<.5?3.4:2.2),min(1.,p*vLeft));
}
`
const wave=common+`
vec3 surface(vec2 u){
  float t=uT-${f(last)};vLeft=t<0.?0.:smoothstep(0.,.05,t)*exp(-t*1.05);vLong=t;
  if(vLeft<.01||t>3.)return vec3(0.,-99.,0.);
  float a=u.x*6.28318,s=seat.x,n=.25*sin(a*5.+t*1.3+s*2.)+.15*sin(a*9.-t*2.1+s*5.)+.10*sin(a*17.+t*3.),n2=.5*sin(a*31.+t*5.+s)*sin(a*13.-t*2.);
  float r=12.+(s<.5?345.:235.)*(1.-exp(-t*(s<.5?1.75:1.3)))+34.*n+11.*n2,back=(u.y-.12)*(26.+46.*t),crest=(9.+13.*n+6.*n2)*exp(-t*.7)*exp(-pow((u.y-.16)/.17,2.));
  vSide=vec2(cos(a),u.y);
  return vec3(uHeart.x+cos(a)*(r-back),uHeart.y-15.+crest*1.7+2.*n,uHeart.z+sin(a)*(r-back)*.92);
}
`
const wavePaint=grit+both+`
uniform float uT;
varying float vLeft,vLong;
varying vec2 vSide;
vec4 paint(Hit h){
  float v=vSide.y,a=h.uv.x*6.28318;
  vec4 n=grit(vec3(cos(a)*9.,sin(a)*9.,v*2.6-uT*1.7)),m=grit(vec3(cos(a)*27.+n.x*2.,sin(a)*27.,v*7.-uT*3.4));
  float front=smoothstep(0.,.10,v)*pow(max(0.,1.-v),1.7),torn=smoothstep(.34+.24*v,.66+.14*v,.55*n.x+.45*m.x+.12*(1.-v)),p=front*(.20+.80*torn)*vLeft;
  float hot=1.12*exp(-v*3.4)+.65*(m.y-.5)+.22*n.z;
  vec3 fire=heated(hot+.12)*1.5,cold=mix(mix(deep2,body2,.5),vec3(.72,.95,1.30)*1.8,smoothstep(.2,1.05,hot))+vec3(.62,.90,1.30)*smoothstep(.05,.0,abs(m.z-.5))*(1.-v)*1.7;
  return vec4(mix(fire,cold,smoothstep(-.10,.10,vSide.x+.35*(n.w-.5)))*p,min(1.,p)*.55);
}
`
// seat.x side, seat.y number.
const arc=common+`
vec3 flown(float t){
  float up=trait.x*2.-1.,turn=trait.y*3.14159-1.5708,flat1=sqrt(1.-up*up*.72);
  vec3 d=normalize(vec3((seat.x<.5?-1.:1.)*(.12+cos(turn))*flat1,up*.62+.30,sin(turn)*flat1));
  float speed=mix(95.,330.,trait.z*trait.z),drag=1.25;
  return uHeart+d*speed*(1.-exp(-drag*t))/drag-vec3(0.,5.4*t*t,0.);
}
vec3 surface(vec2 u){
  float t=uT-${f(last)}-.015*trait.w,lasts=1.3+1.5*trait.w;
  vLeft=t<0.||t>lasts?0.:pow(1.-t/lasts,.8);vLong=seat.y*3.7;vSide=(u-.5)*2.;
  if(vLeft<.01)return vec3(0.,-99.,0.);
  float tail=min(t,.16+.42*trait.y),q=t-tail*u.y;
  vec3 p=flown(q),o=flown(max(0.,q-.015))-flown(q+.015);
  if(seat.x>.5){float beat=floor(uT*26.+trait.w*7.)*.37;p+=((grit(vec3(u.y*3.4,beat,trait.x*9.)).yzw-.5)*9.+(grit(vec3(u.y*11.,beat,trait.y*9.)).yzw-.5)*3.4)*smoothstep(0.,.2,u.y);}
  vec3 eye=eyePoint(),side=normalize(cross(normalize(o+1e-5),eye-p)+1e-5);
  float wide=(seat.x<.5?mix(1.3,3.6,trait.z):1.5)*(u.y<.06?sqrt(u.y/.06):pow(1.-u.y,.75));
  return p+side*vSide.x*max(wide,.0021*distance(eye,p)*(1.-u.y));
}
`
const arcPaint=grit+both+`
uniform float uT;
varying float vLeft,vLong;
varying vec2 vSide;
vec4 paint(Hit h){
  float x=abs(vSide.x),v=h.uv.y,soft=pow(max(0.,1.-x*x),1.4);
  if(h.seat.x>.5){float core=smoothstep(.36,.0,x),a=vLeft*pow(1.-v,.8);return vec4((mix(body2,glow2,.35)*soft*.7+vec3(.66,.92,1.3)*core*2.5)*a,min(1.,core*a));}
  vec4 n=grit(vec3(v*7.-uT*2.1,vSide.x*.9,vLong)),m=grit(vec3(v*19.-uT*4.,vSide.x*2.3+n.y,vLong*1.7));
  float torn=smoothstep(.22+.34*v,.56+.24*v,.55*n.x+.45*m.x+.14),p=soft*torn*vLeft*pow(1.-v,.7);
  return vec4(heated(1.25*(1.-v)*(.45+.55*vLeft)+.5*(m.y-.5)+.10)*p*1.7,p*.45);
}
`
export function nova(group,{roll,uniforms,detail}){
  const own={...uniforms,uGrit:{value:gritTile()},uHeart:{value:middle(last,new Vector3())}},dice=()=>[roll.next(),roll.next(),roll.next(),roll.next()],many=detail.copies(84,20)
  const parts=[
    surface(group,{name:'Needle of the last blow',columns:32,rows:12,flat:true,transparent:true,blending:AdditiveBlending,order:6.75,detail,uniforms:own,shape:needle,paint:needlePaint,copies:copiesOf(2,i=>[[i,0,0,0],dice()])}),
    surface(group,{name:'Wave over the clouds',columns:detail.pick(220,140,70),rows:detail.pick(14,9,6),closed:true,flat:true,transparent:true,blending:AdditiveBlending,order:5.4,detail,uniforms:own,shape:wave,paint:wavePaint,copies:copiesOf(2,i=>[[i,0,0,0],dice()])}),
    surface(group,{name:'What is left of both',columns:2,rows:detail.pick(40,24,12),flat:true,transparent:true,blending:AdditiveBlending,order:6.2,detail,uniforms:own,shape:arc,paint:arcPaint,copies:copiesOf(many,i=>[[i%2,i,0,0],dice()])})]
  return T=>{for(const p of parts)p.visible=T>=last&&T<last+3}
}
