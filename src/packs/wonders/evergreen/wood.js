import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {inked,REACH,TALL,tree,WHEN} from './tree.js'

const trunk=tree+gl`
vec3 surface(vec2 u){
  float t=now(),a=u.x*6.28318,tip=tipOf(t),y=u.y*tip;
  // Roots spread a little, the young top is thin and bends.
  float foot=exp(-y*5.),r=(.020+.120*(1.-y/${TALL})+.12*foot*(.8+.35*sin(a*5.+pattern)))*pow(clamp((tip-y)/(.35+.25*tip),0.,1.),.7)*(.30+.70*smoothstep(.3,4.2,tip));
  return (stemAt(y,t)+vec3(cos(a)*r,y-.03,sin(a)*r))*size;
}
`
const bark=inked(tree)+gl`
float key1(vec3 n){return .8*keyed(n);}
vec4 paint(Hit h){
  float t=now(),y=h.pos.y/size,n=strata(vec3(h.uv.x*9.,y*2.2,pattern)),left=leftOf(y,n,t);
  if(left<0.)discard;
  float ridge=smoothstep(.35,.7,lattice(vec3(h.uv.x*16.,y*3.+n*2.,4.)));
  vec3 col=mix(vec3(.020,.011,.008),vec3(.13,.066,.034),ridge*(.35+.65*keyed(h.normal)));
  float fresh=smoothstep(.55,.0,tipOf(t)-y)*(1.-smoothstep(${WHEN.grow+2.6},${WHEN.grow+3.4},t));
  col=mix(col,vec3(.07,.20,.045)*(.4+key1(h.normal)),smoothstep(1.3,.1,tipOf(t)-y));
  col+=mix(body,glow,.3)*(1.5*fresh*fresh+.25*fresh*n)+vec3(.02,.05,.10)*fresnel(h.normal,h.view,3.)+body*.10*lampsOn(h.pos/size,t);
  return vec4(burnt(col,left),1.);
}
`
// A twig is a flat spray of needles. seat: height, angle, place along the
// bough, side and length (0 = the bough itself). trait: number of the bough,
// own number, tilt of the spray, width. A height below zero is the shoot at
// the top of the stem, which rides up with it.
const twig=tree+gl`
vec3 surface(vec2 u){
  float t=now(),k=u.x*2.-1.,v=u.y,id=trait.x,s=t-bornAt(max(0.,seat.x),id)-.32*seat.z;
  if(seat.x<0.)s=t-${WHEN.grow+.12};
  float grown=sprung(s*1.1)*step(0.,s);
  if(s<=0.)return vec3(0.,-9.,0.);
  if(seat.x<0.){
    float y=tipOf(t)-.05-.34*seat.z,l=seat.w*grown;
    vec3 out2=vec3(cos(seat.y),0.,sin(seat.y)),go1=normalize(vec3(0.,1.,0.)+out2*(.30+.35*seat.z)),flat2=vec3(-out2.z,0.,out2.x);
    float sway1=.10*sin(t*3.+trait.y*30.-v*2.)*v;
    return (stemAt(y,t)+vec3(0.,y,0.)+go1*l*v+out2*l*(.18*v*v+sway1*.5)+(flat2*cos(trait.z)+cross(flat2,go1)*sin(trait.z))*k*trait.w*.8+go1*abs(k)*trait.w*.4)*size;
  }
  float main1=step(abs(seat.w),1e-4),at=mix(seat.z,.06+.94*v,main1);
  vec3 c=boughAt(seat.x,seat.y,id,at,t),go=normalize(boughAt(seat.x,seat.y,id,min(1.,at+.05),t)-boughAt(seat.x,seat.y,id,at-.05,t)+1e-6);
  vec3 flat1=normalize(cross(go,vec3(0.,1.,0.))+vec3(1e-5)),up=cross(flat1,go),dir=go;
  if(main1<.5){
    float l=abs(seat.w)*grown,side=sign(seat.w),flutter=(.05*sin(t*3.1+trait.y*40.-v*2.)+.05*dot(windOf(t-.4*trait.y),vec2(1.)))*v;
    dir=normalize(go*(.92+.5*(1.-grown))+flat1*side*.92*grown+up*(.12+flutter));
    c+=dir*l*v-vec3(0.,1.,0.)*l*(.24*v*v-.10*v*v*v);
  }
  vec3 out1=normalize(cross(dir,up)+1e-6),high=cross(out1,dir);
  float wide=trait.w*(.35+.65*min(1.,grown));
  vec3 p=c+(out1*cos(trait.z)+high*sin(trait.z))*k*wide+dir*abs(k)*wide*.55+high*.018*(1.-k*k);
  return p*size;
}
`
const needles=inked(tree)+gl`
vec4 paint(Hit h){
  float t=now(),k=h.uv.x*2.-1.,v=h.uv.y,id=h.trait.x,own=h.trait.y,main1=step(abs(h.seat.w),1e-4);
  vec3 p=h.pos/size;
  float top1=step(h.seat.x,0.),rows=mix(21.,46.,main1),far=abs(k),n=v*rows-far*mix(2.4,3.4,main1),i=floor(n),f=abs(fract(n)-.5),wide=fwidth(n);
  float dice1=cellular(vec3(i,step(0.,k)*3.+1.,own*91.)),end=1.-pow(v,mix(5.,7.,main1)),reach=(.62+.38*dice1)*(.30+.70*end);
  float slim=.40*(1.-.75*pow(min(1.,far/reach),2.));
  // Far away single needles would flicker: they grow together there.
  float needle=smoothstep(slim+wide*.5,slim-wide*.5,mix(f,.18,smoothstep(.55,1.3,wide)))*step(far,reach),stem=step(far,.055);
  if(max(needle,stem)<.5)discard;
  float grain=strata(p*3.1+pattern),left=leftOf(p.y,mix(grain,dice1,.55)+.5*(own-.5),t);
  if(left<0.)discard;
  float s=mix(t-bornAt(max(0.,h.seat.x),id)-.32*h.seat.z,(t-${WHEN.grow+2.6})*1.5,top1),young=exp(-2.4*max(0.,s-.25)),tips=smoothstep(.25,1.,far/reach);
  float outer=length(p.xz)/lengthOf(max(0.,h.seat.x),.5),deep1=mix(smoothstep(.10,1.,outer),1.,top1),above=smoothstep(-.35,.55,h.normal.y);
  vec3 round1=normalize(vec3(p.x,.55*length(p.xz)+.05,p.z)),soft1=normalize(round1+.7*h.normal);
  float key=keyed(soft1),lee=pow(max(0.,1.-abs(dot(soft1,h.view))),2.5);
  // Watercolour greens: a cold pool within, warm tips without.
  vec3 col=mix(vec3(.001,.010,.013),vec3(.006,.066,.038),deep1*(.30+.70*key));
  col=mix(col,vec3(.026,.180,.062),tips*deep1*(.25+.75*key)*(.55+.45*dice1));
  col=mix(col,vec3(.15,.36,.085),.60*pow(tips,3.)*deep1*key*smoothstep(.42,.70,grain));
  col=mix(col,vec3(.11,.30,.050)*(.4+.8*key),.65*exp(-.75*max(0.,s))*(.35+.65*tips));
  col*=(.70+.62*grain)*(.42+.58*above);
  col+=vec3(.012,.042,.085)*lee*(.4+.6*deep1);
  col=mix(col,vec3(.050,.038,.018)*(.4+key),stem*.7);
  // Snow lies where the spray looks up.
  float heap=smoothstep(.36,.62,lattice(p*vec3(1.7,2.6,1.7)+pattern+id*5.))*smoothstep(.35,.85,outer);
  float lies=smoothstep(.15,.6,h.normal.y)*heap*smoothstep(.62,.30,far+1.1*(lattice(vec3(v*5.+own*9.,k*1.7,id*17.))-.5)+.45*(1.-smoothstep(${WHEN.grow+2.5},${WHEN.hang+3.0},t)))*(1.-top1);
  col=mix(col,vec3(.25,.36,.55)*(.24+.85*key),lies*.88);
  float lamps=lampsOn(p,t),star=starOn(p,t)*(.35+.65*max(0.,h.normal.y));
  vec3 amber=vec3(1.,.60,.24);
  col+=(col*mix(3.6,.80,lies)+vec3(.060,.030,.004))*amber*lamps*(.45+.55*tips);
  col+=(col*mix(3.2,.90,lies)+vec3(.030,.020,.006))*glow*star;
  // Growing wood carries the spark that woke it in its tips.
  float end1=mix(smoothstep(.35,1.,h.seat.z+v*.3),smoothstep(.55,1.,v),max(main1,top1));
  col+=mix(body,glow,.15)*young*(1.5*pow(tips,1.5)*(.55+.45*dice1)*pow(end1,1.5)+.05);
  return vec4(burnt(col,left),1.);
}
`
// Tiers of boughs: fewer and shorter towards the top, each turned against the
// one below.
export function boughsOf({roll,tiers,direction}){
  const rows=[]
  for(let i=0;i<tiers;i++){
    const h=i/(tiers-1),n=Math.round(14.5-9*h**.8),first=roll.range(0,6.283)
    for(let j=0;j<n;j++)rows.push({h:Math.min(1,Math.max(0,h+roll.range(-.018,.018))),a:first+direction*(j+roll.range(-.16,.16))/n*6.283,id:roll.next()})
    // A second, shorter set fills the gap to the next tier.
    if(i<tiers-1)for(let j=0;j<Math.round(n*.7);j++)rows.push({h:h+.5/(tiers-1)+roll.range(-.01,.01),a:first+(j+.5)/Math.round(n*.7)*6.283,id:-1.15+.3*roll.next(),short:.8})
  }
  return rows
}
export function wood(group,{base,H,roll,detail,boughs}){
  const shoots=detail.pick(16,11,7)
  surface(group,{name:'Trunk',columns:detail.pick(14,9,6),rows:detail.pick(30,18,10),closed:true,...base,shape:H+trunk,paint:H+bark})
  const pairs=detail.pick(10,7,4),fat=detail.pick(1,1.12,1.45)
  const sprays=Array.from({length:shoots},(_,i)=>[[-1,i*2.4,i/shoots,roll.range(.30,.46)],[.5,roll.next(),i%2?.6:-.6,.085*fat]])
  for(const {h,a,id,short=1} of boughs){
    const long=(REACH+(.26-REACH)*h**.8)*(.9+.2*id),n=Math.max(2,Math.round(pairs*(.45+.55*long/REACH)*short))
    for(const tilt of detail.pick([-.62,.62],[-.5,.5],[0]))sprays.push([[h,a,0,0],[id,roll.next(),tilt,.125*fat]])
    for(let j=0;j<n;j++)for(const side of [-1,1]){
      const v=(j+(side>0?.62:.18)+roll.range(-.12,.12))/n*.80+.14,l=long*(.40-.27*v)*short+.07
      for(const tilt of detail.pick([-.55,.55],[.2],[0]))sprays.push([[h,a,v,side*l*roll.range(.88,1.12)],[id,roll.next(),tilt,.098*fat*roll.range(.9,1.15)]])
    }
  }
  surface(group,{name:'Boughs',columns:2,rows:detail.pick(6,5,3),...base,copies:copiesOf(sprays.length,i=>sprays[i]),shape:H+twig,paint:H+needles})
}
