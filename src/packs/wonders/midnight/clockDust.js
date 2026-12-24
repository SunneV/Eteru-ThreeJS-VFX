import {copiesOf,motes} from '../../../core/formKit/index.js'
import {gl,TONES} from '../kit.js'
import {rolling} from './clockRoll.js'
import {ways,works} from './clockTime.js'

// All loose matter of the clock in one draw. seat.y tells what a grain is:
// 0 thrown out by a tick, 1 carried by a stream, 2 dust that hangs still in
// the great breath, 3 sparks of the blow, 4 gold and glass that rain down,
// 5 motes that live around the clock, 6 sparks the running wheels strike from
// the ground.
const mote=works+ways+'uniform vec4 gears[4];\n'+rolling+gl`
vec3 ballAt(float a,float h){return vec3(vec2(cos(a),sin(a))*sqrt(max(0.,1.-h*h)),h).xzy;}
vec4 mote(float l){
  float t=l*cycle,k=seat.x,kind=seat.y,id=trait.z,s=t-BLOW;
  vec4 none=vec4(0.);
  vec3 d=ballAt(seat.z,trait.x*2.-1.);
  if(kind<1.5){
    float since=t-FIRST-STEP*k;
    vec4 m=manner[int(k+.5)];
    // Leaves and petals are larger than sparks.
    float big=mix(1.,3.1,step(.1,fract(m.x)));
    if(kind<.5){
      float b=since/(.55+1.0*trait.y);if(b<0.||b>1.)return none;
      float q=(1.-exp(-3.2*since))/3.2,speed=(m.x>1.5&&m.x<1.9?1.:m.x>.9&&m.x<1.5?2.:1.)*(2.+7.*seat.w*seat.w);
      vec3 p=hung(streamAt(k,.02))+(d+vec3(0.,.2,.55))*speed*q*size;
      p+=wander(since*.7+id,id*31.)*wild*.20*since;
      // Fire rises, everything else has weight.
      p.y+=(m.x<.2?.9:-1.7*m.z-.7)*since*since;
      return vec4(p,(.012+.026*trait.w*trait.w)*big*(1.-b*b)*smoothstep(0.,.05,b));
    }
    if(s>0.)return none;
    float v=fract(trait.x+t*.115*(.6+.8*trait.y)*(.5+.5*m.w));
    float shown=smoothstep(0.,.04,headOf(k)-v)*smoothstep(0.,.05,v-tailOf(k)+.05);
    if(since<0.||shown<=0.||v<tailOf(k))return none;
    vec3 p=streamAt(k,v)+(d*(.05+.30*seat.w*seat.w)*m.y+wander(t*.23+id,id*50.)*.10*wild)*sin(3.1416*min(1.,v+.06));
    float glint=.55+.45*sin(t*(3.+5.*trait.y)+id*50.);
    return vec4(hung(p),(.008+.020*trait.w*trait.w)*big*shown*glint*smoothstep(1.,.86,v));
  }
  if(kind<2.5){
    // It comes out of the night, stands still, and in the end it falls in.
    float on=smoothstep(10.6+1.3*trait.y,11.9+1.3*trait.y,t);if(on<=0.||s>.02)return none;
    float pull=smoothstep(10.8,13.8,t)*.10+pow(max(0.,(t-13.0)/1.),3.)*.80,far=(1.1+4.4*sqrt(trait.x))*(1.-pull);
    vec3 p=vec3(cos(seat.z+turn*pull*1.6)*far,sin(seat.z+turn*pull*1.6)*far,(seat.w-.25)*3.2*(1.-pull)+.35)+wander(t*.03+id,id*50.)*.10*wild;
    return vec4(max(hung(p),vec3(-99.,.04,-99.)),(.008+.022*trait.w*trait.w)*on*(.6+.4*sin(t*2.+id*40.)));
  }
  if(kind<3.5){
    float b=s/(.7+1.7*trait.y);if(b<0.||b>1.)return none;
    vec3 p=hung(vec3(0.,0.,.4))+(d*(4.+17.*seat.w*seat.w)*(1.-exp(-2.2*s))/2.2*force+wander(s*.8+id,id*31.)*wild*.22*s)*size;
    p.y-=1.9*s*s;
    if(p.y<.03)p.y=.03+.14*abs(sin(s*9.+id*7.))*(1.-b);
    return vec4(p,(.014+.034*trait.w*trait.w)*(1.-b*b)*smoothstep(0.,.02,b));
  }
  if(kind<4.5){
    // Heavy flakes sink fast, light ones float; they lie down and go on
    // winking until the end.
    float s0=.10+.9*trait.y,e=s-s0;if(e<0.)return none;
    float far=6.2*sqrt(trait.x),up=8.2*seat.w+1.4;
    vec3 p=vec3(cos(seat.z)*far*(1.+.10*e),up+.8*(1.-exp(-3.*e)),sin(seat.z)*far*.75+.4)+wander(e*.28*way+id,id*50.)*wild*.34*vec3(1.,.4,1.);
    p.y=max(.03,p.y-(.60+1.25*trait.w)*e-.08*e*e);
    float lies=step(p.y,.031),wink=pow(.5+.5*sin(t*(5.+9.*id)+id*60.),3.);
    return vec4(p,(.012+.040*pow(trait.z,3.))*(.35+1.2*wink)*smoothstep(0.,.25,e)*(1.-smoothstep(4.2,5.,s+.4*trait.x))*mix(1.,.7,lies));
  }
  if(kind>5.5){
    int i=int(k);
    if(i>3)return none;
    float land=landingOf(i).x,s0=mix(land,rolls[i].w+.5,pow(trait.x,1.3)),e=s-s0,b=e/(.35+.75*trait.y);
    if(b<0.||b>1.)return none;
    vec3 go=headingOf(i),p=rolledAt(i,s0),v=-go*rolls[i].y*exp(-.62*s0)*(.2+.9*seat.w)+d*(.5+1.5*seat.w)+vec3(0.,1.2+2.4*trait.y,0.);
    // The first touch throws a whole sheaf.
    p.y=.04;
    p+=v*(trait.x<.12?1.9:1.)*(1.-exp(-1.6*e))/1.6;p.y=max(.03,p.y-3.4*e*e);
    return vec4(p,(.012+.022*trait.w*trait.w)*(1.-b*b));
  }
  if(s>0.)return none;
  float b=fract(trait.x+t*.09*(.6+.8*trait.y)),r=mix(2.9,4.3,seat.w)+.4*b,a=seat.z+turn*t*.10*(1.+trait.y);
  vec3 p=vec3(cos(a)*r,sin(a)*r+.5*b,(trait.y-.35)*2.2)+wander(t*.13+id,id*50.)*.25*wild;
  return vec4(hung(p),(.007+.019*trait.w*trait.w)*sin(3.1416*b)*(.45+.55*sin(t*4.*(.5+id)+id*40.))*smoothstep(.4,1.2,t)*(1.-smoothstep(10.8,12.4,t)));
}
`
const speck=TONES+gl`
uniform vec3 hue[12],hot[12];
uniform vec4 manner[12];
mat2 spun1(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float core=pow(1.-r,1.8),cross1=max(exp(-13.*abs(f.x))*(1.-abs(f.y)),exp(-13.*abs(f.y))*(1.-abs(f.x)));
  if(vSeat.y<1.5){
    int k=int(vSeat.x+.5);
    float kind=manner[k].x,l=core;
    if(fract(kind)>.1){
      // A leaf or a petal: a pointed oval with a bright rib.
      vec2 q=f*spun1(vTrait.z*6.28);float w=.52*(1.-q.y*q.y)*(1.+.35*q.y),in1=smoothstep(w,w-.14,abs(q.x));
      l=in1*(.45+.55*smoothstep(.10,.0,abs(q.x)))+.10*core;
    }else if(kind>.5&&kind<1.5)l=exp(-9.*abs(f.x))*(1.-abs(f.y))+core*.4;
    else if(kind<2.5&&kind>1.5)l=smoothstep(1.,.75,r)*(.22+.8*pow(r,4.))+smoothstep(.35,.0,length(f-vec2(-.3,.35)));
    else if(kind>3.5){float a=atan(f.y,f.x);l=smoothstep(.95,.1,r)*pow(abs(cos(a*3.)),18.)+core*.5;}
    else if(kind>2.5)l=cross1*.8+core;
    return vec4(mix(hue[k],hot[k],min(1.,l*.75))*(1.+1.4*l),min(1.,l));
  }
  vec3 warm1=mix(body,glow,.35+.65*core);
  if(vSeat.y>3.5&&vSeat.y<4.5&&fract(vTrait.z*7.)>.60)warm1=mix(hue[int(vSeat.x+.5)],hot[int(vSeat.x+.5)],.45);
  if(vSeat.y>1.5&&vSeat.y<2.5&&vTrait.z>.5)warm1=mix(vec3(.35,.55,1.),glow,core);
  return vec4(warm1*(1.+2.2*core+cross1),min(1.,core+.75*cross1));
}
`
export function dust(group,{w,base,train}){
  const {roll,crowd,M}=w,free=()=>roll.next()
  const parts=[[0,crowd(900,150)],[1,crowd(840,120)],[2,crowd(420,60)],[3,crowd(520,80)],[4,crowd(1100,140)],[5,crowd(260,40)],[6,crowd(420,60)]].flatMap(([kind,n])=>Array.from({length:n},(_,i)=>[kind,i%(kind===6?4:12)]))
  motes(group,{name:'Sparks and dust',...base,uniforms:{...base.uniforms,...train.uniforms},mote:M+mote,speck,stretch:3.4,copies:copiesOf(parts.length,i=>[[parts[i][1],parts[i][0],roll.range(0,6.283),free()],[free(),free(),free(),free()]])})
}
