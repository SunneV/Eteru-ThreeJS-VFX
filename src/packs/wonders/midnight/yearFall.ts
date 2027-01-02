import {AdditiveBlending} from 'three'
import {copiesOf,mark,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {HIGH} from './timing.js'
import {BLOW,columns,heat,LIGHT,rhythm,SHUT} from './yearTime.js'

// The waterfall: strips of falling fire side by side, three deep. A strip is
// one place of a lower edge, drawn over the seconds of its fall, so that wind
// and beat of the moment when a spark left travel down with it.
const PUSH=.55,PULL=3.1
export const fall=rhythm+gl`
float fallTime(float y){return (sqrt(${PUSH*PUSH}+${2*PULL}*max(0.,y))-${PUSH})/${PULL};}
// Where the wind has carried what left the edge at x, s seconds ago.
vec3 carried(float x,float s,float left){
  float a=.6*sin(left*1.35*way+x*.55+pattern)+.4*sin(left*2.7+x*1.3);
  return vec3(.17*turn+.24*a*wild,0.,.16*sin(left*1.9+x*.8+1.7)*wild)*s*sqrt(s);
}
`
// trait: free, free, own number, 1 for the fine veil between the strands.
const strip=fall+gl`
vec3 surface(vec2 u){
  float t=now(),s=(1.-u.y)*fallTime(seat.y),left=t-s;
  if(t<${LIGHT}||t>${SHUT+1.8})return vec3(0.,-9.,0.);
  vec3 p=vec3(seat.x,seat.y-${PUSH}*s-${PULL/2}*s*s,seat.z)+carried(seat.x,s,left);
  p.x+=(trait.x-.5)*mix(.34,.55,trait.w)*s;p.z+=(trait.y-.5)*.9*s;
  p.x+=(u.x-.5)*seat.w*(1.+.55*s);
  p.y=max(p.y,.02);
  return p;
}
`
const water=fall+heat+gl`
vec4 paint(Hit h){
  float t=now(),whole=fallTime(h.seat.y),s=(1.-h.uv.y)*whole,left=t-s,x=h.uv.x*3.,a=0.,hot=0.,veil=h.trait.w;
  float open=litAt(h.seat.x,left-.05)*smoothstep(${SHUT+.15},${SHUT-.35},left+.3*h.trait.y);
  if(open<=0.||h.pos.y<.03)discard;
  // Denser and thinner strands wander along the edge and fall with the rest.
  // The dense ones reach the ground, and the night makes all of them fuller.
  float more=grown(left),full=smoothstep(.26,.62,lattice(vec3(h.seat.x*1.9+left*.5*turn,left*.8,pattern+h.seat.z*3.))+.10*more);
  float gain=mix((.24+1.25*full)*(1.+.9*beatOf(left)),.85,veil)*(.80+.62*more),wide1=h.seat.w*(1.+.55*s);
  for(int i=0;i<3;i++){
    float k=float(i),id=h.trait.z*37.+k*7.3,lane=k+.5+.30*sin(left*1.7+id*5.)*min(1.,s*2.);
    float d=abs(x-lane)/3.*wide1,wide=max(.0065,.62*fwidth(h.uv.x)*wide1);
    float e=left*(6.5+3.*fract(id*.37))+id,n=floor(e),f=e-n,c=cellular(vec3(n,id,3.7));
    float lives=whole*(.42+.95*c+.45*full),spark=exp(-3.2*f)*smoothstep(0.,.05,f)*(.22+1.6*c*c)*smoothstep(lives,lives*.6,s);
    a+=spark*exp(-d*d/(wide*wide));
    hot+=spark*exp(-d*d/(wide*wide))*(1.-.4*s);
  }
  float mist=(.050+.05*more*full)*(1.-abs(h.uv.x*2.-1.))*exp(-.9*s);
  a=(a+mist)*gain*open*smoothstep(0.,mix(.07,.35,veil),s)*smoothstep(.02,.26,h.pos.y);
  return vec4(cooling(clamp(.92-.40*s+.35*hot-.2*h.trait.x,.12,1.05)),min(1.,a*force));
}
`
// The ground drinks the light: a warm pool under the figures that spreads from
// beat to beat, wet stones that glitter, and at the last blow a flash, a broad
// front that runs out, and the long shine of the falling gold.
const pool=columns+rhythm+heat+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),after=t-${BLOW},more=grown(t),side=max(0.,abs(p.x)-wide),d=length(vec2(side,p.y*.85))*mix(1.12,.74,more),n=strata(vec3(p*1.1,pattern));
  float burns=smoothstep(${LIGHT+.35},${LIGHT+1.3},t)*smoothstep(${SHUT+1.4},${SHUT+.4},t)*(.80+.5*beatOf(t-.7)+.35*more);
  vec2 q=p*11.;vec3 c=cellular3(vec3(floor(q),5.));
  float stone1=smoothstep(.42,.08,length(fract(q)-.5+(c.xy-.5)*.5))*step(.55,c.z)*pow(.5+.5*sin(t*(5.+6.*c.y)+c.x*40.),3.);
  // Where the curtain lands the ground itself boils with light.
  float foot=exp(-side*side*6.)*exp(-pow(p.y*1.5+.5*(n-.5),2.)*3.),wet=lattice(vec3(p*vec2(9.,5.),t*6.));
  float bed=exp(-d*d*.42)*(.14+.60*n*n)+exp(-d*d*2.6)*(.10+.5*wet*n)+foot*(.10+.75*wet*wet)*more;
  // Far behind the curtain the ground is seen almost flat: there it stays calm.
  float light=burns*(bed+1.1*stone1*exp(-d*d*.16))*mix(.30,1.,smoothstep(-3.2,-.3,p.y)),hot=.26+.30*n+.55*stone1+.22*foot*more*burns;
  if(after>0.){
    float flash=exp(-7.*after),rain=exp(-.70*after)*(1.-exp(-3.*after))*smoothstep(3.9,2.6,after),front=12.*(1.-exp(-2.1*after)),off=r-front;
    float torn=lattice(vec3(p/max(r,.01)*7.,after*2.)),fine=lattice(vec3(p/max(r,.01)*31.,r*1.5-after*6.));
    float ring=(exp(-abs(off+.7*(torn-.5))*mix(4.,1.6,min(1.,after)))*(.5+.8*fine)+step(off,0.)*exp(off*.7)*pow(fine,2.)*.9)*exp(-1.9*after);
    float rays=pow(lattice(vec3(p/max(r,.01)*13.,3.)),2.)*exp(-.16*r);
    light+=flash*(exp(-r*r*.030)*(.16+.9*n*n)+1.3*rays)+rain*(exp(-r*r*.016)*(.14+.30*n)+1.5*stone1*exp(-r*r*.010))+ring;
    hot+=.38*flash*(.4+rays)+.35*ring;
  }
  light*=smoothstep(12.,8.,r);
  return vec4(cooling(min(1.15,hot)),min(1.,light*.85*force));
}
`
// Columns without a stroke, between two figures, get only a fine veil, so that
// the curtain has no holes.
function gapsOf(edges){
  const gaps=[]
  for(let i=1;i<edges.length;i++){
    const [a,b]=[edges[i-1],edges[i]],far=b[0]-a[0],n=Math.floor(far/.055)
    if(far<1)for(let k=1;k<=n;k++)gaps.push([a[0]+far*k/(n+1),Math.min(a[1],b[1])])
  }
  return gaps
}
export function waterfall(w,drawn){
  const {group,uniforms,detail,G,H,own:{roll}}=w,base={uniforms,detail},edges=drawn.edges
  const layers=detail.pick(3,2,2),every=detail.pick(3,4,7),rows=[],free=last=>[roll.next(),roll.next(),roll.next(),last]
  for(let k=0;k<layers;k++)for(let i=Math.floor(k*every/layers);i<edges.length;i+=every){
    const [x,y]=edges[i]
    rows.push([[x,HIGH+y+.05,(k-(layers-1)/2)*.24+roll.range(-.05,.05),every*.026*1.75],free(0)])
  }
  for(const [x,y] of gapsOf(edges))rows.push([[x,HIGH+y+.12,roll.range(-.15,.15),.17],free(1)])
  mark(group,{name:'Lit ground',radius:12,...base,paint:G+pool,order:1})
  surface(group,{name:'Waterfall',columns:1,rows:detail.pick(14,10,7),...base,copies:copiesOf(rows.length,i=>rows[i]),
    shape:H+strip,paint:H+water,transparent:true,blending:AdditiveBlending,order:4})
}
