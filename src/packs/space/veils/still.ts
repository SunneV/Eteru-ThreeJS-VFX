import * as T from 'three'
import {frame,seats,skin} from './skin.js'

// Stillwater: the shell is a sheet of water nobody sees until it moves.
// Rings leave the contact, meet at the far side and come back, while single
// drops fall behind the front and draw smaller rings of their own.
const most=9
const head=`
  uniform vec4 drops[${most}];
  uniform float rings;
  vec3 ringAt(float a,float s){
    float lag=a-s*8.6;
    float near=.3+.7*exp(-.9*max(0.,-lag));
    float env=(1.-smoothstep(0.,.14,lag))*near*exp(-.8*s/(1.+.8*linger));
    return vec3(cos(lag*rings),sin(lag*rings),1.)*env;
  }
`
const body=`
    vec3 slope=vec3(0.);
    float height=0.,stir=0.;
    for(int i=0;i<6;i++){
      float s=wakes[i].w,live=wakeForce[i];
      if(s<0.)break;
      vec3 at=wakes[i].xyz,away=dir*dot(dir,at)-at;
      away/=max(.06,length(away));
      float arc=wakeArc(dir,at),gain=1./sqrt(.3+sin(min(arc,3.14)));
      vec3 out1=ringAt(arc,s),home=ringAt(6.2832-arc,s)*.8;
      slope+=away*live*gain*(out1.x-home.x);
      height+=live*gain*(out1.y+home.y);
      stir+=live*(out1.z+home.z);
    }
    // A calm sheet in view still breathes, and the rain goes on falling on it.
    float calm=max(rouse,bare),woken=step(0.,wakes[0].w);
    for(int i=0;i<${most};i++){
      vec3 at=drops[i].xyz;
      float q=mix(fract(cycle*.4774648+drops[i].w*1.7)*1.5,wakes[0].w-drops[i].w-wakeArc(at,wakes[0].xyz)*.12,woken);
      float live=step(0.,q)*step(drops[i].w,50.)*mix(calm,1.,woken);
      q=max(0.,q);
      float a=length(dir-at),lag=a-q*1.25;
      float env=live*(1.-smoothstep(0.,.05,lag))*exp(-5.*max(0.,-lag))*exp(-1.5*q)*smoothstep(0.,.05,a);
      slope+=(dir-at)/max(.05,a)*cos(lag*40.)*env*2.1;
      height+=sin(lag*40.)*env*1.9;
      stir+=env*.7;
    }
    height+=calm*.5*sin(dir.y*21.+2.*sin(dir.x*3.+cycle)+cycle*3.);
    slope.y+=calm*.35*cos(dir.y*21.+2.*sin(dir.x*3.+cycle)+cycle*3.);
    float lit=awake(wake.x)*min(1.,.35+stir+calm);
    vec3 n=normalize(dir/radii);
    n=normalize(n-slope*.42);
    vec3 r=reflect(look,n);
    float fres=pow(max(0.,1.-abs(dot(look,n))),2.6);
    float sky=smoothstep(-.25,.2,r.y)*(1.-smoothstep(.2,.85,r.y));
    float moon=pow(max(0.,dot(r,normalize(vec3(.45,.72,.53)))),46.)+.7*pow(max(0.,dot(r,normalize(vec3(-.7,.35,.6)))),70.);
    float caustic=pow(sat(.5+.5*height),7.)*min(1.,stir+.4*calm);
    f=lit*(.05+.42*fres+.2*sky+.75*moon+.85*caustic);
    color=mix(ink,hue,sat(.25+.8*sky+.5*caustic+.4*fres));
    white=sat(moon+.55*caustic*caustic);
`
// The rings lift the surface too, so the silhouette trembles with them.
const bump=`
    for(int i=0;i<3;i++){
      float s=wakes[i].w,a=wakeArc(n,wakes[i].xyz),lag=a-s*8.6;
      p+=n*.035*step(0.,s)*wakeForce[i]*sin(lag*13.)*(1.-smoothstep(0.,.2,lag))*exp(-.8*max(0.,-lag))*exp(-1.6*s);
    }
`
export function still(fx,rng){
  const count=6+Math.floor(rng()*4)
  const places=seats(most,rng,1.7).sort(()=>rng()-.5)
  frame(fx.uniforms,{rings:15+rng()*12,
    drops:places.map((p,i)=>new T.Vector4(...p,i<count?.08+.62*rng():99))})
  skin(fx,'Water sheet',{head,body,bump,fine:true})
  return []
}
