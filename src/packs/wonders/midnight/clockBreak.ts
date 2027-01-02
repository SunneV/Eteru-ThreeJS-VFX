import {AdditiveBlending} from 'three'
import {copiesOf,mark,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {works} from './clockTime.js'
import {RIM} from './clockSigns.js'

// What the clock leaves in the night, all of it burning matter with a tail.
// seat.x: 0 a crown of gold that hangs over like a willow, 1 sparks the arcs
// of the rim throw off along their circle, 2 beams through the cracks.
const start=works+gl`
// trait: seconds it burns, own number, length of its tail, girth.
vec3 crownAt(vec4 seat,vec4 trait,float s){
  float h=seat.z,q=(1.-exp(-2.1*s))/2.1;
  vec3 p=hung(vec3(0.,0.,.4))+vec3(vec2(cos(seat.y),sin(seat.y))*sqrt(max(0.,1.-h*h)),h).xzy*vec3(1.,.86,.92)*seat.w*q*size*force;
  p.y+=1.6*q-.92*s*s/(1.+.30*s);
  // The night wind takes the crown to one side.
  p.x+=turn*.07*s*s;
  return p;
}
// What a star has left hangs in the air, spreads, sinks and is blown about.
vec3 leftAt(vec4 seat,vec4 trait,float e,float old){
  vec3 p=crownAt(seat,trait,e);
  p.y-=.10*old+.16*old*old;
  p.x+=turn*.10*old*old;
  return p+wander(e*.36*way+old*.16,trait.w*7.+trait.y*3.)*wild*(.010+.11*old)*vec3(1.,.55,1.);
}
// A spark leaves the running rim at its own moment and flies straight on.
vec3 wheelAt(vec4 seat,vec4 trait,float s){
  float s0=seat.z,q0=(1.-exp(-1.9*s0))/1.9,a=seat.y-turn*3.*q0,e=max(0.,s-s0),q=(1.-exp(-2.1*e))/2.1;
  vec3 out1=vec3(sin(a),cos(a),0.),go=vec3(cos(a),-sin(a),0.)*-turn;
  vec3 p=hung(out1*${RIM}*(1.+.85*q0*force)+(go*seat.w+out1*seat.w*.35+vec3(0.,0.,(trait.y-.4)*3.))*q);
  p.y-=1.5*e*e+2.3*s0*s0/(1.+.25*s0);
  return p;
}
// Of a trail that is t seconds old: the second its head and its end stand
// for, both counted from the start.
vec2 reachOf(float k,vec4 trait,float t){
  float head=min(t,trait.x);
  return vec2(head,min(max(0.,t-(k<.5?1.9+.9*trait.z:.30+.25*trait.z)),head));
}
// Metres across a trail that has hung in the air for a while: a thread at its
// head, wide and loose behind.
float wideAt(float k,float old,float girth){return k<.5?(.030+.40*old/(1.+.55*old))*(.60+.75*girth):.050*(.7+.6*girth);}
`
const tail=start+gl`
vec3 surface(vec2 u){
  float s=now()-BLOW,k=seat.x;
  vec3 none=vec3(0.,-9.,0.);
  if(k>1.5){
    // Beams that push through the cracks while the glass still holds. The last
    // gulp takes them back.
    float on=smoothstep(-.62+.32*trait.y,-.20,s)*(1.-stir.w);
    if(on<=0.||s>0.)return none;
    vec3 a=vec3(cos(seat.y)*seat.z,sin(seat.y)*seat.z,.05+.2*mood.w),go=normalize(vec3(a.xy*.62,1.1)),p=hung(a+go*u.y*seat.w*on),toEye=eyePoint()-p;
    return p+normalize(cross(stand*go,toEye)+1e-5)*(u.x-.5)*(.05+.42*u.y)*trait.w;
  }
  float t=s-(k<.5?0.:seat.z);
  if(t<0.||t>trait.x+(k<.5?1.55:.6))return none;
  vec2 r=reachOf(k,trait,t);
  float e=mix(r.x,r.y,u.y),old=t-e;
  vec3 p=k<.5?leftAt(seat,trait,e,old):wheelAt(seat,trait,e+seat.z),q=k<.5?leftAt(seat,trait,e+.03,old):wheelAt(seat,trait,e+seat.z+.03);
  p.y=max(p.y,.03);
  vec3 toEye=eyePoint()-p,side=normalize(cross(q-p,toEye)+1e-5);
  return p+side*(u.x-.5)*max(wideAt(k,old,trait.w)*(k<.5?.25+.75*smoothstep(0.,.45,e):1.),.0034*length(toEye));
}
`
const embers=start+gl`
vec3 cooling(float heat){vec3 c=mix(deep*.30+body*.05,body,smoothstep(.04,.45,heat));return mix(c,glow,smoothstep(.75,1.5,heat))*(.25+1.45*heat);}
vec4 paint(Hit h){
  float s=now()-BLOW,k=h.seat.x,x=abs(h.uv.x*2.-1.),v=h.uv.y;
  if(k>1.5){
    float dust=lattice(vec3(h.trait.y*60.,v*3.-now()*2.,h.uv.x*2.)),l=pow(1.-x,1.8)*pow(1.-v,1.5)*smoothstep(0.,.05,v)*(.35+.8*dust)*.55*(1.-stir.w);
    return vec4(mix(body,glow,.35+.5*(1.-v))*1.5*force,min(1.,l));
  }
  float t=s-(k<.5?0.:h.seat.z),burn=h.trait.x,own=fract(h.trait.y*37.+h.trait.w*5.);
  vec2 r=reachOf(k,h.trait,t);
  float e=mix(r.x,r.y,v),old=t-e,lead=exp(-old*18.)*step(t,burn+.05),a,heat;
  if(k>.5){
    float cool=exp(-2.4*old)*(1.-smoothstep(burn*.62,burn+.5,t)),grain=lattice(vec3(e*105.+h.uv.x*3.,own*60.,floor(t*18.)*.35)),keep=smoothstep(.90-.95*cool,1.18-.62*cool,grain+.2);
    a=pow(1.-x,2.)*((.30+.75*keep)*min(1.,cool*2.2)+lead);
    heat=cool*(.34+.62*keep)+1.2*lead;
  }else{
    // Behind the head runs a thread that soon breaks up. What stays is a loose
    // cloud of grains: each has its place across the trail, winks, and goes
    // out at its own time.
    float gone=smoothstep(burn*.95,burn+1.5,t+.35*(own-.5)),wide=wideAt(0.,old,h.trait.w),grit=0.,seed=0.;
    vec2 q=vec2((h.uv.x-.5)*wide*21.+3.5,e*46.);
    for(int j=0;j<2;j++){
      vec2 c=floor(q);vec3 g=cellular3(vec3(c,own*91.+float(j)*7.));
      float live=smoothstep(.0,.35,(2.7-2.2*gone)*(.25+.75*g.z)-old),wink=.35+.65*pow(.5+.5*sin(t*(9.+17.*g.x)+g.y*40.),2.),d=length((fract(q)-.25-.5*g.xy)*vec2(1.,.8));
      float one=smoothstep(.27,.05,d)*step(.30,fract(g.z*13.+g.x))*live*wink;
      if(one>grit){grit=one;seed=g.z;}
      q=q*1.73+5.3;
    }
    float thread=smoothstep(.055,.0,x*wide*.5)*exp(-1.7*old),veil=pow(1.-x,1.6)*exp(-1.5*old)*.15;
    // In the middle of the break there is nothing left to burn.
    float hollow=smoothstep(.02,.24,e);
    a=((thread*.85+veil)*hollow+grit*smoothstep(0.,.12,old)*pow(1.-x,.7)*mix(.35,1.,hollow))*(1.-gone)+lead*smoothstep(.06,.0,x*wide*.5);
    heat=.95*exp(-.62*old)*(.50+.75*grit)+.45*thread+1.0*lead;
    // When its star has gone out, a trail has no end that could be seen.
    a*=mix(1.,smoothstep(0.,.45,v+.25*(grit-.5)),smoothstep(burn-.15,burn+.45,t));
    // At first they all stand in one place.
    heat*=mix(.55,1.,smoothstep(.15,.9,t));
    a*=mix(.16,1.,smoothstep(.05,.50,t))*mix(pow(1.-v,1.5),1.,smoothstep(.25,1.1,t));
  }
  if(a<.006)discard;
  // Gold from end to end, and at its tip each frond carries one colour of the
  // year.
  vec3 col=cooling(heat);
  if(k<.5){
    int i=int(min(11.,h.trait.y*12.));
    col=mix(col,mix(hue[i],hot[i],.30*smoothstep(.9,1.7,heat))*(.45+1.15*heat),.90*exp(-old*5.5)*smoothstep(.05,.35,t));
  }
  return vec4(col*force,min(1.,a));
}
`
// The ground under it: light that falls from the dial, a wave at the blow and
// gold that has come down. The light lies on stones and grains, so that it
// never looks like a painted disc.
const land=works+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-BLOW,n=strata(vec3(p*1.4,pattern)),grit=lattice(vec3(p*17.,pattern+3.)),rough=n*(.35+1.1*grit*grit);
  vec3 warm1=mix(body,glow,.15);
  // Behind the clock the ground rises: there the light has to be gone.
  float back=smoothstep(-2.6,-.6,p.y+.9*(n-.5));
  // Before the clock its light lies as a face drawn out: rings and hours.
  vec2 q=(p-vec2(0.,1.2))*vec2(1.,.62);float far=length(q),hour=abs(fract(atan(q.x,q.y)*1.9098593)-.5);
  float pool=exp(-r*r*.16)*rough*back,drawn=exp(-pow((far-2.6)*2.6,2.))*.5+smoothstep(.34,.5,hour)*exp(-pow((far-1.9)*2.6,2.))*.45;
  float light=smoothstep(.2,1.,t)*mood.x*step(s,0.)*pool*(.30+drawn)*.8;
  vec3 col=warm1*light;
  if(beat.x>-.5&&s<0.){
    // A tick lights the side on which its numeral stands.
    float k=min(beat.x,11.),at=(k+1.)*.5235988;vec2 to=(p-vec2(1.7*sin(at),1.0))*vec2(.62,.80);
    col+=beat.x<11.5?hue[int(k)]*exp(-dot(to,to)*(.55+.25*cos(at)))*rough*back*.95*exp(-3.4*beat.y)*(1.-.35*cos(at)):mix(body,glow,.3)*pool*1.5*stir.y;
  }
  if(s>0.){
    // The wave tears into dust before it is far.
    vec2 d=p/max(r,1e-3);
    float front=7.2*(1.-exp(-1.9*s)),torn=strata(vec3(d*3.4,pattern+s*1.4)),fine=lattice(vec3(d*24.,r*2.-s*5.)),off=r-front*(.72+.56*torn);
    float ring=(exp(-abs(off)*3.2)*(.25+1.1*fine*fine)+step(off,0.)*exp(off*1.1)*pow(fine,3.)*.9)*exp(-2.6*s)*smoothstep(5.6,2.4,r)*back*(.4+grit);
    float fire1=exp(-1.15*s)*(1.-exp(-22.*s))*pool*1.9;
    // Glitter that has landed: stones of light that wink.
    vec2 g=p*11.,c=floor(g);vec3 e=cellular3(vec3(c,3.));
    float stone1=smoothstep(.36,.06,length(fract(g)-.5+(e.xy-.5)*.5))*step(.76,e.z)*pow(.5+.5*sin(t*(4.+5.*e.x)+e.x*40.),3.)*smoothstep(.5,2.0,s+e.y)*(1.-smoothstep(4.0,5.0,s+.5*e.y))*exp(-r*r*.03)*back;
    col+=mix(warm1,glow,.35)*ring*1.5+warm1*fire1+mix(mix(body,glow,.45),hue[int(e.x*11.99)],.45)*stone1*2.6;
  }
  float seen=max(col.r,max(col.g,col.b));
  return seen<.004?vec4(0.):vec4(col/min(1.,seen)*force,min(1.,seen)*smoothstep(1.,.75,r/11.));
}
`
// The crown is no even ball: its trails run in fronds, a strong one in the
// middle of each and thinner ones round it.
function crownOf({roll,crowd},{layout}){
  const total=crowd(196,44),fronds=roll.int(12,16),colours=roll.int(0,11),[top,deep,flat]=[[.98,1.55,1],[.80,1.05,1.12],[.98,1.75,.92]][layout]
  return Array.from({length:total},(_,i)=>{
    const f=i%fronds,ring=Math.floor(i/fronds),h0=top-deep*(f+.5)/fronds,out=ring?Math.sqrt(ring/(total/fronds)):0,turned=ring*2.39996+f,wide=.30
    const h=Math.max(-.98,Math.min(.99,h0+Math.sin(turned)*out*wide)),a=f*2.39996+.3*Math.sin(f*5.1)+Math.cos(turned)*out*wide/Math.max(.35,Math.sqrt(1-h0*h0))
    const speed=(12.6+1.6*Math.sin(f*3.7+colours))*flat*(layout===2&&f%3===2?.62:1)*(1-.34*out*out)*roll.range(.93,1.05)
    return [[0,a,h,speed],[roll.range(2.15,2.45)-.45*out,((f*5+colours)%12+roll.range(.1,.9))/12,roll.next(),ring?roll.next()*.7:1]]
  })
}
export function breaking(group,{w,base,own}){
  const {roll,detail,thin,G,H}=w,free=()=>roll.next()
  const wheel=thin(Array.from({length:110},(_,i)=>[[1,(i+free())/110*6.2832,.85*free()**1.3,roll.range(4.5,9.5)],[roll.range(.6,1.15),free(),free(),free()]]))
  const beams=thin(Array.from({length:26},(_,i)=>[[2,i*2.39996+roll.range(-.3,.3),2.2*Math.sqrt((i+.5)/26),roll.range(1.6,3.8)],[0,free(),free(),roll.range(.6,1.5)]]))
  const rows=[...crownOf(w,own),...wheel,...beams]
  mark(group,{name:'Light on the ground',radius:11,...base,paint:G+land,order:1})
  surface(group,{name:'Burning trails',columns:1,rows:detail.pick(64,36,20),...base,copies:copiesOf(rows.length,i=>rows[i]),shape:H+tail,paint:H+embers,transparent:true,blending:AdditiveBlending,order:6})
}
