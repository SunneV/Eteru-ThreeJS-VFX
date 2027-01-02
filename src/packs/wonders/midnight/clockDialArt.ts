import {gl} from '../kit.js'
import {GLASS} from './clockGlass.js'

// Stars and thin constellations, deep in the glass of the dial.
export const sky=gl`
vec2 starOf(vec2 i){return i+.5+.62*(cellular3(vec3(i,pattern+5.)).xy-.5);}
float lineTo(vec2 q,vec2 a,vec2 b){vec2 d=b-a;float s=clamp(dot(q-a,d)/dot(d,d),0.,1.);return length(q-a-d*s);}
vec3 heavens(vec2 p,float px){
  vec2 q=p*1.75+.35*sin(p.yx*1.7+pattern),i=floor(q),mid=starOf(i);
  float d=length(q-mid),near=9.,w=cellular(vec3(i,pattern));
  if(w>.42)near=min(near,lineTo(q,mid,starOf(i+vec2(1.,0.))));
  if(cellular(vec3(i-vec2(1.,0.),pattern))>.42)near=min(near,lineTo(q,mid,starOf(i-vec2(1.,0.))));
  if(cellular(vec3(i,pattern+3.))>.55)near=min(near,lineTo(q,mid,starOf(i+vec2(0.,1.))));
  if(cellular(vec3(i-vec2(0.,1.),pattern+3.))>.55)near=min(near,lineTo(q,mid,starOf(i-vec2(0.,1.))));
  float wink=.7+.3*sin(now()*(1.5+3.*w)+w*50.);
  vec3 c=vec3(1.,.86,.62)*(.17*hair(near,.004,px*1.75)*smoothstep(.10,.2,d)+wink*(1.2*exp(-d*d*700.)+.12*exp(-d*22.)));
  vec2 q2=p*7.5,i2=floor(q2);vec3 r=cellular3(vec3(i2,pattern+9.));
  return c+mix(vec3(.90,.88,.92),vec3(1.,.78,.48),r.z)*exp(-dot(q2-i2-.2-.6*r.xy,q2-i2-.2-.6*r.xy)*(60.+90.*r.z))*step(.45,r.x)*(.12+.55*r.y);
}
`

// Cracks of light. Each cut of the glass springs open at its own second and
// the crack runs along it, thick at its root and thin at its end. The drawn
// line leaves the straight cut and wanders, on both pieces the same way.
export const cracks=gl`
// Metres to the hair cracks that leave the great ones: borders of small cells.
float splinters(vec2 q){
  vec2 i=floor(q),f=q-i;
  float a=9.,b=9.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){
    vec2 g=vec2(float(x),float(y));
    float d=length(g+cellular3(vec3(i+g,pattern)).xy-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d;
  }
  return .5*(b-a);
}
vec3 cracked(vec3 col,vec2 p,float r,float px,float asleep){
  float t=now(),power=vRim.z,long1=max(vRun.y,1e-3),x=clamp(vRun.x/long1,0.,1.),ran=(t-vRun.z)*22.-vRun.x,open1=smoothstep(0.,.10,ran);
  float bow1=(strata(vec3(p*4.6,pattern+4.))-.5)*.36*min(long1,.55)*4.*x*(1.-x),d=abs(vRim.x-vRim.y*bow1);
  float n=lattice(vec3(p*3.7,pattern+8.)),loud=step(vRun.z,12.4),wide=(.0010+(.0105+.012*loud)*power*n*n+.0022*(1.-mood.w))*(1.2-.34*r)*(1.+1.0*mood.w)*mix(1.,.5,smoothstep(.0,.5,.5-ran));
  // The light goes back into the heart just before the blow.
  float reach=mix(3.4,.25,stir.w),rest=1.-smoothstep(reach-.7,reach,r),front=stir.w>0.&&stir.w<1.?exp(-pow((r-reach+.35)*3.4,2.)):0.;
  float crack=hair(d,wide,px),glowed=exp(-d*mix(60.,22.,mood.w)),tip=exp(-3.5*abs(ran-.12))*step(0.,ran),pulse=.72+.28*sin(t*9.-r*6.+n*5.);
  float side1=hair(splinters(p*4.7)/4.7,.0011,px)*smoothstep(.20,.02,d)*smoothstep(.42,.62,lattice(vec3(p*2.1,pattern+21.)))*smoothstep(.1,.6,ran);
  vec3 cold=mix(vec3(.86,.80,.74),glow,.45),fire1=mix(cold,mix(body,glow,.30),mood.w);
  col*=(1.-.45*asleep)*(1.-.62*stir.w);
  float light=crack*(.22+.55*power+(.55+1.5*loud)*(1.-mood.w)+1.7*tip+1.5*mood.y+1.9*mood.w*(.45+1.1*n))+glowed*(.03+.16*loud*(1.-mood.w)+.5*tip+.35*mood.y*power+.62*mood.w*power*n)+side1*(.30+.7*mood.w+.8*mood.y);
  // A thin mirror of the crack lies in the depth of the glass.
  light+=.12*hair(d-.022,.002,px);
  return col+fire1*open1*light*pulse*(rest+1.6*front);
}
`
