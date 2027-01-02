import {Vector3,Vector4} from 'three'
import {copiesOf,motes} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {marched} from '../marched.js'

// The crown of a great blow into the lake, as one body of water that is more air
// than water: the rim of the hollow throws up a wall, the wall leans outwards,
// breaks up into fingers from its lip down and falls back, the hollow closes and
// throws a jet up in its middle, and round its foot a roll of spray runs out. All
// of it melts into each other and is marched through. Every drop keeps the speed
// it was thrown with: `speed1` is that speed, and all patterns are drawn over it,
// so they rise, slow down and fall as water does. What went in shines through it:
// fire on one side, the storm on the other.
const SLOTS=3,G=25,f=x=>x.toFixed(2)
const paint=`
// Place, width of the hollow and height. Its age, how much fire, how much storm, its number.
uniform vec4 uSeat,uRun,uFlash;
uniform vec3 uTint;
float fold,crumb,drawn;
float under(float a,float b,float k){return -join(-a,-b,k);}
float water(vec3 p,float fine){
  float t=uRun.x,w=uSeat.z,up=sqrt(${f(2*G)}*uSeat.w);
  vec2 q=p.xz-uSeat.xy;float r=length(q)+1e-3;vec2 way=q/r;
  vec4 g=grit(vec3(way*.95,uRun.w)),h=grit(vec3(way*3.1,uRun.w+2.7));
  float finger=smoothstep(.30,.70,.45*g.x+.55*h.x),v=up*(.60+.58*finger),top=max(.4,v*t-${f(G/2)}*t*t),k=clamp(p.y/top,0.,1.4);
  float base=w*(.66+.34*min(1.,t*2.6))+1.6*t,lean=(w*.52+.20*up)*(1.-exp(-1.3*t)),wall=base+lean*k*k*(.35+1.3*g.y)*(.30+.70*finger);
  float d=abs(r-wall)-mix(.13*w+.45,.05*w+.20,min(1.,k))*(1.+.7*t);
  d=under(d,(p.y-top)*.55,1.2);
  // The hollow has closed: a jet.
  float tj=t-(.42+.055*w);
  if(tj>0.){float vj=up*.98,high=vj*tj-${f(G/2)}*tj*tj;d=join(d,under(r-(.085*w+.35)*(1.35-.6*clamp(p.y/max(high,.5),0.,1.)),(p.y-high)*.6,.9),1.4);}
  // The roll of spray round its foot.
  float roll=base+w*(.35+.55*h.y)*(1.-exp(-2.2*t)),fat=(.12*w+.4)*(1.-exp(-4.*t))*(.55+.9*g.w);
  d=join(d,length(vec2((r-roll)*.62,(p.y-fat*.4)*1.5))-fat,2.2);
  drawn=min(1.,k);
  if(d>3.2)return d*.6;
  float speed1=(p.y+${f(G/2)}*t*t)/(up*max(t,.06)),off=(r-wall)*.16,loose=.85+1.9*min(1.1,t);
  vec4 a=grit(vec3(way*(1.9+off),speed1*1.15+uRun.w)),b=grit(vec3(way*(5.2+off*2.)+(a.yz-.5)*.25,speed1*2.9+off));
  float push=.95*(a.x-.5)+.80*(b.x-.5);fold=a.x;crumb=.5;
  if(fine>.5&&d-push*loose<1.1){
    // Fine threads along its way, and the drops they break into.
    vec4 c=grit(vec3(way*(13.+off*3.)+(b.yz-.5)*.3,speed1*7.+off*2.)),e=grit(p*.62-vec3(0.,1.,0.)*t*3.+c.yzw*.5);
    float thread=1.-abs(2.*c.x-1.),grain=1.-abs(2.*e.y-1.);
    crumb=.55*thread+.45*grain;push+=1.05*(thread-.62)+.55*(grain-.62);
  }
  float worn=smoothstep(.35,1.35,t*${f(G)}/up)*drawn;
  return (d-push*loose*(.7+.6*drawn)+worn*(.35+1.5*abs(2.*b.y-1.)+.9*crumb))*.6;
}
void main(){
  vec3 d;vec2 way=through1(d);float to=way.y;if(to<=way.x)discard;
  float t=uRun.x,w=uSeat.z,rise=sqrt(${f(2*G)}*uSeat.w)/${f(G)},gone=smoothstep(1.15,2.15,t/rise),unit=.055*w+.22,x=way.x+unit*dither(),veil=1.;
  vec3 light=vec3(0.),mid=vec3(uSeat.x,1.6,uSeat.y);
  for(int i=0;i<STEPS;i++){
    vec3 p=vEye+d*x;float D=water(p,1.),thick=fold,fine1=crumb,k=drawn,pace=max(D*.9,unit*(.42+.5*float(i)/float(STEPS)));
    float mass=smoothstep(.22,-.75,D)*(1.-gone)*mix(1.,.38,k)*smoothstep(3.,11.,x);
    if(mass>.006){
      vec3 l=uFlash.xyz-p,in1=mid-p;float l2=dot(l,l),far2=dot(in1,in1);
      float key1=clamp(.5+(water(p+KEY*unit*1.6,0.)-D)/(unit*1.9),0.,1.),shade=exp(-max(0.,-water(p+KEY*unit*4.,0.))*.55);
      float near=min(4.,10.*uFlash.w/(45.+l2)),white=smoothstep(.34,.80,.30*thick+.70*fine1);
      vec3 col=mix(vec3(.005,.012,.022),vec3(.34,.45,.60),(.05+.95*white*white)*(.12+.88*key1*sqrt(shade)));
      col+=uTint*near*(.05+.42*white)*(.30+.70*key1);
      // From the inside: only where little water is in its way.
      float inner=exp(-t*2.3)*w*w*.55/(w*w*.22+far2)*(1.15-.75*white),side=smoothstep(-.28,.28,(p.x-uSeat.x)/(length(p.xz-uSeat.xy)+.2)+.7*(thick-.5));
      vec3 hot=heated(min(1.05,.30+.62*inner))*uRun.y,cold=(mix(body2,glow2,.35)*1.1+vec3(.45,.75,1.15)*.7*inner)*uRun.z;
      col+=inner*(uRun.y<=0.?cold:uRun.z<=0.?hot:mix(hot,cold,side));
      float cut=1.-exp(-mass*pace*1.35);
      light+=veil*cut*col;veil*=1.-cut;if(veil<.03)break;
    }
    x+=pace;if(x>to)break;
  }
  float cover=1.-veil;if(cover<.004)discard;
  gl_FragColor=vec4(light,cover);
}`
const drop=grit+`
uniform float uT;
uniform vec4 uAt[${SLOTS}],uHow[${SLOTS}];
varying vec3 vLit;
vec4 mote(float x){
  int k=int(seat.x);vec4 at=uAt[k],how=uHow[k];
  float t=uT+(x-life)*5.-at.z-.16*trait.x,up=sqrt(${f(2*G)}*how.x),a=trait.w*6.2832;
  vLit=vec3(0.);
  if(how.x<=0.||t<=0.)return vec4(0.);
  // The same throw as that of the wall, each a little harder or softer.
  vec4 g=grit(vec3(cos(a)*.95,sin(a)*.95,how.w)),h=grit(vec3(cos(a)*3.1,sin(a)*3.1,how.w+2.7));
  float v=up*(.54+.58*smoothstep(.30,.70,.45*g.x+.55*h.x)+.34*trait.y),far=at.w*(.80+.25*trait.z)+(at.w*.52+.20*up)*(.5+1.6*trait.z)*(1.-exp(-1.3*t));
  vec3 p=vec3(at.x+cos(a)*far,v*t-${f(G/2)}*t*t,at.y+sin(a)*far);
  if(p.y<0.)return vec4(0.);
  vLit=vec3(smoothstep(0.,.12,t)*(.35+.65*trait.y),exp(-p.y*.07)*exp(-t*1.4),cos(a)>0.?how.z:-how.y);
  return vec4(p,(.05+.17*pow(trait.y,3.))*(.6+.045*at.w));
}
`
const dropPaint=`
uniform vec3 body,glow,body2,glow2;
varying vec3 vLit;
vec4 speck(vec2 q,float speed){
  float r=length(q);if(r>1.||vLit.x<.004)discard;
  float core=smoothstep(1.,.1,r)*vLit.x;
  vec3 c=vec3(.26,.32,.40)+(vLit.z>0.?mix(body2,glow2,.5)*vLit.z:mix(body,glow,.5)*-vLit.z)*vLit.y*1.6;
  return vec4(c*core,core*.75);
}
`
// list: [{t, x, z, wide, high, fire, storm}] in their order.
export function splashes(group,{roll,uniforms,detail,list}){
  const at={value:Array.from({length:SLOTS},()=>new Vector4())},how={value:Array.from({length:SLOTS},()=>new Vector4())},own={...uniforms,uGrit:{value:gritTile()},uAt:at,uHow:how},low=new Vector3(),high=new Vector3()
  const walls=at.value.map(()=>{const seat={value:new Vector4()},run={value:new Vector4()};return {seat:seat.value,run:run.value,...marched(group,{name:'Crown of the lake',order:4.15,steps:detail.pick(46,28,16),uniforms,own:{uSeat:seat,uRun:run},paint})}})
  const rain=motes(group,{name:'Rain of the crown',uniforms:own,detail,mote:drop,speck:dropPaint,stretch:5,order:6.28,copies:copiesOf(SLOTS*detail.copies(420,70),i=>[[i%SLOTS,0,0,0],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  const flies=c=>2.2*Math.sqrt(2*G*c.high)/G,mine=list.map((c,i)=>({...c,i}))
  return T=>{
    let any=false
    walls.forEach((wall,k)=>{
      const c=mine.findLast(c=>c.i%SLOTS===k&&T>=c.t),lives=c&&T<c.t+flies(c)
      wall.mesh.visible=Boolean(lives)
      if(!lives){how.value[k].set(0,0,0,0);return}
      const age=T-c.t,up=Math.sqrt(2*G*c.high),top=age<up/G*1.2?1.22*up*Math.min(age,1.22*up/G)-G/2*Math.min(age,1.22*up/G)**2:1.5*c.high,far=c.wide+1.6*age+Math.max(c.wide*.7,(c.wide*.52+.20*up)*1.65*(1-Math.exp(-1.3*age)))+3
      any=true;at.value[k].set(c.x,c.z,c.t,c.wide);how.value[k].set(c.high,c.fire,c.storm,c.i*3.7)
      wall.seat.set(c.x,c.z,c.wide,c.high);wall.run.set(age,c.fire,c.storm,c.i*3.7)
      wall.reset();wall.span(low.set(c.x-far,0,c.z-far),high.set(c.x+far,top+3,c.z+far));wall.fit()
    })
    rain.visible=any
  }
}
