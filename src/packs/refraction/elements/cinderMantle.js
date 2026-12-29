import {OctahedronGeometry} from 'three'
import {bodies,copiesOf,mark,surface,volume} from '../../../core/formKit/parts.js'
import {tornFire} from '../../../core/formKit/tornFire.js'
import {grit} from '../../../core/matter/grit.js'
import {eased,frame,lamp,matter,scatter,structure} from './matter.js'

export const plan=seed=>structure(seed,118,7,12)

// The burn travels up the same ribs that carry the char, the flames and the
// sparks. High flames lag as a gust goes through the mantle.
const draft=frame+`
float breath(float y,float t){
  float strike=t-uHit-.066*(y-1.82);
  return peak(strike*5.)+.46*peak((strike-.91)*5.);
}
float lit(float h,float t){
  float start=.12+1.94*pow(sat(h/2.5),.9);
  return smoothstep(start,start+.39,t)*(1.-smoothstep(3.77,5.25,t+.21*h));
}
// Station runs from one front edge, around the back, to the other edge.
// At the shoulder the folds bunch up, at the hem they open into the wind.
vec3 rib(float station,float h,float t){
  float y=sat(h/2.5),hem=(1.-y)*(1.-y),up=breath(h,t);
  float sides=abs(station);
  // A kick in one shoulder runs to the opposite lapel, then to the hem.
  // The flame and every emitted coal sample this very same displaced rib.
  float delay=.039*(.5+.5*station*uDirection)+.082*abs(y-.74);
  float age=t-uHit-delay;
  float strain=-.24*peak((age+.078)*13.);
  float phase=max(0.,age);
  float lift=sin(23.*phase)*exp(-6.43*phase);
  float sheet=strain+lift*(1.18+.36*station*uDirection);
  float lag=max(0.,age-.073);
  float swing=sin(15.*lag)*exp(-4.37*lag);
  float shoulder=peak((y-.741)*6.81),collar=smoothstep(.72,.93,y);
  float gust=sin(t*3.1+y*4.3+station*1.72+uPattern);
  float flare=uLayout<.5?.71:uLayout<1.5?.98:.56;
  float width=uLayout<.5?1.27:uLayout<1.5?1.13:1.04;
  float twirl=uDirection*(1.-smoothstep(.31,1.84,t))*(2.1-.94*y);
  float yaw=twirl+.19*uDirection*sin(t*1.6)+.29*gust*hem;
  float gap=.32+.65*hem+.47*collar+.11*up+(.28+.33*hem)*sheet;
  float a=-1.5708+station*(3.1416-gap)+yaw+.24*uDirection*sheet+.34*uDirection*swing*hem;
  float ribs=cos(station*(.5*uCount)*TAU+.21*gust+uPattern);
  float fold=ribs*(.068+.16*hem+.027*shoulder);
  float r=.61+.34*shoulder+.89*flare*hem-.18*collar+.09*up+fold+sheet*(.25+.3*shoulder)+.71*hem*swing;
  vec2 p=polar(a)*r*uSize;
  p.x*=width*(1.+.21*up)+.17*hem;
  p.y=p.y*.76-.51*hem*uPath+hem*.37*gust;
  p+=breeze*.044*hem+vec2(.21*gust*hem,.045*sin(t*3.3+station));
  float y1=h+hem*(.07+.14*ribs+.12*gust)+collar*(.27*sides-.19*(1.-sides));
  p.x+=uDirection*(.14+.24*shoulder)*sheet;
  p.y-=.43*sheet+.81*swing*hem;
  y1+=sheet*(.24*shoulder+.18*y)+.72*hem*max(0.,swing)*(.5+.5*gust);
  return vec3(p.x,y1,p.y);
}
`

// A dark folded mantle remains between the burning seams. Its long edges
// catch first, erode, then lift away in the updraft after the pulse.
const wrap=draft+`
vec3 surface(vec2 uv){
  float h=uv.y*seat.y;
  float station=seat.x+(uv.x-.5)*seat.z;
  vec3 p=rib(station,h,uT);
  float s=rush(uT-3.68+.21*h-.52*trait.z,2.1);
  p+=s*(vec3(p.x*.62,.44+h*.21,p.z*.62)+wander(uT*.28,trait.w*7.)*.28);
  return p;
}
`
const charcoal=draft+grit+`
vec4 paint(Hit h){
  float x=h.uv.x,y=h.uv.y,height=y*h.seat.y;
  vec2 uv=vec2(x*2.,y*6.);
  vec4 g=grit(vec3(uv*1.35,h.seat.w));
  vec4 small=grit(vec3(uv*4.1+g.xw*1.46,uPattern));
  vec4 fibre=grit(vec3(x*4.8,y*3.31-uT*1.65,h.seat.w)+.36*g.yzw);
  float heat=lit(height,uT+.26*(g.x-.5)),pulse=breath(height,uT);
  float edge=min(x,1.-x);
  float fuel=heat+.65*(g.x-.5)+.46*(small.z-.5)-.38;
  fuel-=.69*smoothstep(.85,.99,y)+.41*(1.-smoothstep(.01,.12,y))-.13*edge;
  fuel-=.39*smoothstep(3.28,4.27,uT)*y+.25*smoothstep(.91,1.,abs(h.seat.x));
  if(fuel<=.0||y>.994||heat<=.0||h.pos.y<.0)discard;
  vec2 crack=broken2(uv+(g.yz-.5)*.8+(small.xw-.5)*.21+h.trait.w*3.);
  float vein=exp(-crack.x*26.)*(.46+.56*g.z);
  float rim=fresnel(h.normal,h.view,2.4)*.26;
  float seam=peak((edge+.089*(g.x-.5)+.038*(small.z-.5))*(10.+3.*fibre.z));
  float flash=peak((uT-.52-.73*height)*5.);
  float station=abs(h.seat.x+(x-.5)*h.seat.z);
  float lining=.31+.69*smoothstep(.31,.77,station);
  float piping=peak((station-.964+(g.x-.5)*.032)*33.);
  float fire=vein*(.27+.34*pulse+.39*small.x)+rim+exp(-fuel*6.)+.51*flash;
  fire+=seam*(.47+.88*fibre.x)+.41*pow(fibre.z,3.);
  fire=fire*lining+piping*(.86+.92*fibre.x);
  vec3 col=vec3(.014,.007,.012)*(.57+keyed(h.normal)*small.y);
  col+=(uDeep*sat(fire*1.62)+uBody*fire*fire+uGlow*smoothstep(1.13,1.74,fire))*(.48+pulse)*uPower;
  return vec4(col,1.);
}
`

// Low flames run up the folded edge. At the shoulders they lift clear,
// divide into two long tongues and tear apart at the ends.
const tongue=draft+`
vec3 wayOf(float v){
  float y=seat.y,up=breath(y,uT-v*.17);
  float w=uT*(3.+trait.x)-3.*v+seat.x*6.28;
  float h=seat.z*(.87+.16*sin(w)+up*.48)*v;
  float along=min(2.46,y+h);
  vec3 p=rib(seat.x,along,uT-.29*v);
  float lifted=max(0.,y+h-2.46);
  float spread=smoothstep(1.32,2.22,along);
  p.y+=lifted*.94+.11*h;
  vec2 side=vec2(sign(seat.x),.34*(trait.z-.5));
  float bend=sin(w*1.3+uT*1.55+12.*trait.y-6.*v);
  p.xz+=side*(.06+.27*h*spread+.32*lifted)*(.57+trait.x);
  p.xz+=vec2(.34*bend,.24*cos(1.7*w))*v*(1.+.47*spread);
  p.xz+=vec2(.36*sin(w*1.6),.42*cos(w*2.1))*v*v;
  p.xz+=breeze*v*v*.045;
  return p;
}
float girthOf(float v){
  float high=smoothstep(1.3,1.96,seat.y);
  return (.15+.19*trait.y+.23*high)*(.78+.36*breath(seat.y,uT))*(1.-v*.33);
}
`
const blaze=draft+`
uniform float life,pattern;
float powerOf(vec4 a,vec4 b,float v){
  float t=uT-.19*v,up=breath(a.y,t);
  warm=-.13+.19*up+.15*(b.w-.5)+.19*(uPower-1.);
  float strength=.82+.17*sin(t*5.2+a.w*6.3)+up*.18;
  return lit(a.y,t+.18*(b.w-.5))*strength;
}
`

function mantle({group,detail,roll,uniforms,own}){
  const ribs=[],fire=[]
  for(let i=0;i<own.count;i++){
    const span=2/own.count,a=-1+(i+.5)*span
    const h=roll.range(2.42,2.58)
    ribs.push([[a,h,span*1.018,i],[roll.next(),roll.next(),roll.next(),roll.next()]])
    const roots=[.04,1.82,.38*h,.57*h,.87*h,.19*h,1.94]
    for(const [j,y] of roots.entries()){
      const edge=i===0||i===own.count-1?Math.sign(a)*.973:a+span*roll.range(-.46,.46)
      const reach=j===1||j===6?1.47+1.11*Math.abs(a):1.23
      fire.push([[edge,y,reach*roll.range(.72,1.23),fire.length],
        [roll.next(),roll.next(),roll.next(),roll.next()]])
    }
  }
  surface(group,{name:'Charred mantle',columns:detail.pick(15,9,6),rows:detail.pick(48,31,19),
    copies:copiesOf(ribs.length,i=>ribs[i]),uniforms,detail,shape:wrap,paint:charcoal})
  const rows=fire.filter((_,i)=>i%7<detail.pick(7,6,5))
  tornFire(group,{name:'Forking fire',rows,uniforms:{...uniforms,deep:uniforms.uDeep,body:uniforms.uBody,
    glow:uniforms.uGlow,pattern:uniforms.uPattern},detail,way:tongue,power:blaze,run:37,long:4.53,torn:1.27,soot:.57,steps:[36,23,14]})
}

const hearth=frame+grit+`
vec4 mark(vec2 p,float r,float a){
  vec4 g=grit(vec3(p*3.,uPattern));
  float spin=a-uDirection*(uT*1.55-3.*r);
  float bed=peak((r-.8-.24*g.x)*3.2);
  float flow=bed*(.54+.46*sin(spin*4.+g.y*3.7));
  float fire=smoothstep(.0,.49,uT)*(1.-smoothstep(4.46,5.81,uT+.38*(g.x-.5)));
  fire*=1.-smoothstep(5.44,uDuration-.04,uT);
  float strike=uT-uHit;
  float wake=peak((r-.76-rush(strike,7.)*1.7+.22*g.w)*6.)*step(0.,strike)*exp(-4.*max(0.,strike));
  vec2 cells=broken2(p*4.9+g.xz*.97);
  float heat=(.36*flow+bed*(1.-smoothstep(.0,.13,cells.x))*(1.15+g.w)+wake)*fire;
  vec3 col=vec3(.015,.01,.014)*cells.y+(uDeep*heat+uBody*(.19*flow+heat*heat)+uGlow*peak((heat-1.8)*3.))*uPower;
  return vec4(col,sat((bed+.4*peak(r*1.12)+wake)*fire*2.));
}
`
const embers=draft+`
vec4 mote(float clock){
  float birth=seat.z*4.1,h=seat.y*2.5,t=clock*uDuration-birth;
  float spark=step(.58,seat.w);
  if(spark>.5){birth=uHit+.23*seat.z;h=1.38+.52*seat.y;t=clock*uDuration-birth;}
  float age=t/(.55+1.05*trait.z);
  if(age<0.||age>1.)return vec4(0.);
  vec3 p=rib(2.*seat.x-1.,h,birth);
  vec2 dir=normalize(p.xz+1e-4);
  p.xz=spun(uDirection*rush(t,2.3)*uPath)*p.xz+dir*(.36+2.35*spark)*trait.w*rush(t,6.6);
  p.y+=t*(1.13+trait.z*1.82+1.94*spark)-t*t*(.29+3.48*spark);
  p+=wander(t*.63,trait.x*54.)*t*.39;
  p.xz+=.18*breeze*t;
  float scale=lit(h,birth)*smoothstep(0.,.06,t)*(1.-smoothstep(.48,1.,age))*smoothstep(0.,.16,p.y);
  return vec4(p,scale*(.012+.033*pow(trait.x,3.)));
}
`

const peel=draft+`
void pose(inout vec3 p,inout vec3 n){
  float birth=uHit+seat.w*1.63,t=uT-birth;
  if(t<=0.){p=vec3(0.);return;}
  vec3 c=rib(seat.x,seat.y,birth);
  c.xz=spun(uDirection*rush(t,1.3)*uPath)*c.xz;
  c.xz+=normalize(c.xz+1e-5)*rush(t,3.)*trait.w*1.71+breeze*.17*t;
  c.y+=t*(1.15+1.86*trait.z)-1.51*t*t;
  float r=seat.z*smoothstep(0.,.17,t)*(1.-smoothstep(.72,1.66,t))*smoothstep(.0,.38,c.y);
  p*=r*vec3(.83,.19,1.4);
  p.xy=spun(trait.x*7.+t*9.)*p.xy;
  p.yz=spun(trait.y*7.+t*5.)*p.yz;
  p+=c;
}
`
const flake=draft+grit+`
vec4 paint(Hit h){
  vec3 n=normalize(cross(dFdx(h.pos),dFdy(h.pos))+1e-7);
  float heat=exp(-2.2*(uT-uHit-h.seat.w*1.63));
  float ember=grit(h.rest*2.6+h.seat.x).z*heat*(1.+fresnel(n,h.view,2.1));
  vec3 c=vec3(.016,.01,.015)*keyed(n)+(uDeep+uBody*ember*ember)*ember*uPower;
  return vec4(c,1.);
}
`

const smoke=draft+grit+`
float density(vec3 p){
  float h=p.y+1.;
  float burn=lit(2.,uT-.43-.38*h);
  vec3 g=vec3(p.x,h-uT*.76,p.z);
  vec4 q=grit(g*3.5+uSeed);
  vec4 b=grit(g*7.9+q.xyz*1.75);
  float d=length(p.xz+.33*(q.xz-.5))-.31*h-.12;
  float billow=.38*(q.y-.5)+.34*(b.x-.5);
  return burn*(1.-smoothstep(.72,.99,length(p)))*smoothstep(.08,.51,h)*(1.-smoothstep(-.25,.25,d+billow));
}
vec3 tint(vec3 p,float d,float depth){
  float litFromBelow=peak((p.y+.87)*1.84)*(.7+.5*d);
  return mix(vec3(.021,.017,.024)*(.37+d),uDeep*.44,litFromBelow*(1.-depth*.73));
}
`

export default function build(stage){
  const work=matter(stage,plan(stage.recipe.seed)),{group,detail,uniforms,picture,hit}=work
  mantle(work)
  const r=work.roll
  const flakes=copiesOf(detail.copies(detail.pick(172,88,43),18),()=>[
    [r.range(-1,1),r.range(.75,2.3),r.range(.025,.099),r.next()],[r.next(),r.next(),r.next(),r.next()]])
  bodies(group,{name:'Peeling ash',detail,uniforms,geometry:new OctahedronGeometry(1),copies:flakes,pose:peel,paint:flake})
  mark(group,{name:'The bed of coals',radius:3.11,uniforms,detail,paint:hearth})
  scatter(work,'Airborne coals',[2170,1170,610],embers)
  const plume=volume(group,{name:'Convection',centre:[0,3.26,0],radii:[1.85,1.92,1.58],
    uniforms,detail,density:smoke,tint:'',steps:[19,13,9],order:3,strength:2.4})
  return t=>{
    const f=eased(.04,1.96,t),age=t-hit,burst=Math.exp(-Math.pow(age*4.5,2))
    plume.visible=t>1.92
    picture.shaft=.15*burst
    lamp(work,0,.24+1.56*f,0,(3+7*f+22*burst)*eased(0,.35,t)*(1-eased(3.65,5.72,t)),10)
  }
}
