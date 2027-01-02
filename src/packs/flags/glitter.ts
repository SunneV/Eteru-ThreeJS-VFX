import {copiesOf,motes} from '../../core/formKit/index.js'
import {gl} from '../../shared/showKit.js'
import {lights3,rising} from './climb.js'
import {LONG,MIDDLE,SHOW,STAFF,TALL} from './timing.js'

// Loose sparks around a flag, all in one draw. seat and trait: free numbers,
// seat.w is what it is, trait.w its colour.
//   0 drawn over the grass to a foot  1 shed by a rising spark  2 the fountain at the staff
//   3 thrown by a blow  4 drifts by while the flag waves  5 hops where the rain lands  6 crackles in the air
//   7 is drawn into the flag before it breaks
const crumbs=gl`
uniform float hang,size1,gone;
vec3 round1(float a,float h){return vec3(vec2(cos(a),sin(a))*sqrt(max(0.,1.-h*h)),h).xzy;}
vec4 crumb(float l){
  float t=l*cycle,k=seat.w,s,b;vec4 none=vec4(0.);
  // Nothing hops on the grass or smoulders in it under a flag that hangs in the air.
  if(modelMatrix[3].y>1.&&(k<.5||(k>4.5&&k<5.5)||(k>5.5&&k<6.5&&trait.z>.72)))return none;
  if(k<.5){
    // seat: the foot, the moment. It comes in along the ground and rises there.
    float from=trait.x*.62,to=seat.z+.12*trait.y;s=(t-from)/max(.2,to-from);
    if(s<0.||s>1.)return none;
    float r=(1.-s*s)*(1.4+2.6*trait.y),a=trait.z*6.2832+turn*2.6*s*s;
    vec3 p=vec3(seat.x+cos(a)*r,.05+.55*trait.y*sin(3.14159*s)+.5*s*s*s,seat.y+sin(a)*r)+wander(t*.7,trait.x*30.)*.12*wild;
    return vec4(p,(.022+.055*trait.y*trait.y)*smoothstep(0.,.15,s)*(1.-.4*s));
  }
  if(k<1.5){
    float at=mix(seat.z,${SHOW.blow-.02},trait.z);s=t-at;b=s/(.25+.75*trait.x*trait.x);
    if(b<0.||b>1.)return none;
    vec4 foot=vec4(seat.xyz,.55+.6*fract(seat.x*3.7));
    vec3 go=riseAt(foot,at)-riseAt(foot,at-.02),d=round1(trait.y*6.2832,fract(trait.x*9.7)*2.-1.);
    vec3 p=riseAt(foot,at)+(d*(.5+1.5*trait.x)-go*10.)*(1.-exp(-3.*s))/3.+wander(s*.8,trait.y*30.)*.3*s*wild;
    p.y=max(.03,p.y-1.5*s*s);
    return vec4(p,(.014+.030*trait.y*trait.y)*(1.-b*b));
  }
  if(k<2.5){
    float turn1=(t-${SHOW.blow-.25})/1.15+seat.z,n=floor(turn1);s=fract(turn1)*1.15;
    float at=${SHOW.blow-.25}+(n-seat.z)*1.15;
    if(at<${SHOW.blow-.25}||at>gone+.25)return none;
    vec3 own=cellular3(vec3(trait.x*90.,trait.y*70.,n));
    // It breathes with the gusts and dies down when the flag has broken.
    float power=(3.4+2.3*own.x)*(.85+.15*sin(at*2.3+pattern)),a=own.y*6.2832,up1=power*s-4.1*s*s;b=s/(.55+.60*own.z);
    if(b>1.||up1<-.2)return none;
    vec3 p=vec3(${STAFF}*size1+cos(a)*(.05+(.25+.85*own.z)*s),max(.03,.05+up1),sin(a)*(.05+(.25+.85*own.z)*s));
    p.x+=.35*s*s;
    return vec4(p,(.012+.026*own.x*own.x)*(1.-b*b));
  }
  if(k<3.5){
    bool second=seat.z>.5;s=t-(second?gone:${SHOW.blow});b=s/(.30+.75*trait.x);
    if(b<0.||b>1.)return none;
    vec3 d=round1(seat.x*6.2832,seat.y*2.-1.),p=(second?vec3(0.,${MIDDLE},0.):CORE)+d*(7.+24.*trait.y*trait.y)*(1.-exp(-4.6*s))/4.6*force+wander(s,trait.z*30.)*.4*s*wild;
    p.y=max(.03,p.y-1.6*s*s);
    return vec4(p,(.020+.036*trait.z*trait.z)*(1.-b*b));
  }
  if(k<4.5){
    float from=mix(${SHOW.stands-.6},gone-.8,trait.x);s=t-from;b=s/(1.3+1.4*trait.y);
    if(b<0.||b>1.)return none;
    // A wreath around the flag, a stream behind it, or a veil under it.
    float a=seat.x*6.2832,u=seat.y;
    vec3 p=hang<.5?vec3(cos(a)*(${LONG*.60}+u),${MIDDLE}+sin(a)*(${TALL*.62}+.6*u),(seat.z-.5)*2.4)
      :hang<1.5?vec3(${LONG*.42}+2.*u,${MIDDLE-TALL/2}+${TALL}*seat.x,(seat.z-.5)*1.6):vec3((seat.x-.5)*${LONG*1.1},1.1+1.5*u,(seat.z-.5)*3.);
    p+=vec3(.55+.5*trait.z,.12,0.)*s+wander(s*.28*way,trait.z*50.)*.55*wild;
    return vec4(p,(.012+.024*trait.z*trait.z)*sin(3.14159*b));
  }
  if(k<5.5){
    float at=gone+.75+1.35*seat.z;s=t-at;b=s/(.35+.45*trait.x);
    if(b<0.||b>1.)return none;
    vec3 d=round1(trait.y*6.2832,.55);float up1=1.3+2.2*trait.z*trait.z;
    vec3 p=vec3((seat.x-.42)*${LONG*1.35},.03,(seat.y-.5)*6.)+vec3(d.x,0.,d.z)*1.2*s;p.y+=max(0.,up1*s-4.6*s*s);
    return vec4(p,(.012+.024*trait.x*trait.x)*(1.-b*b)*(.4+.6*step(.4,fract(t*13.+trait.y*9.))));
  }
  if(k>6.5){
    // From the grass and out of the dark, faster and faster, into the heart.
    float from=gone-.95+.45*trait.x;s=(t-from)/(gone-.04-from);
    if(s<0.||s>1.)return none;
    float left=1.-pow(s,2.4),a=seat.x*6.2832+turn*1.5*(1.-left);
    vec3 p=vec3(0.,${MIDDLE},.4)+vec3(cos(a)*(4.8+1.8*seat.y),max(sin(a)*(4.2+1.4*seat.y),${.1-MIDDLE}),(seat.z-.5)*4.)*left;
    return vec4(p,(.016+.034*trait.y*trait.y)*smoothstep(0.,.2,s)*smoothstep(1.,.82,s));
  }
  // The last of them crackle low in the grass when everything else is dark.
  bool late=trait.z>.72;
  float at=late?gone+${(SHOW.last-SHOW.rip-.75).toFixed(2)}+.45*seat.z:gone+.35+1.25*seat.z;s=t-at;b=s/.22;
  if(b<0.||b>1.)return none;
  vec3 p=vec3((seat.x-.45)*${LONG*1.25}*(1.+.2*seat.z),${MIDDLE}+(seat.y-.5)*${TALL*1.3}-2.3*seat.z*seat.z,(trait.x-.5)*4.);
  p.y=late?.12+.9*seat.y*seat.y:max(.2,p.y);
  return vec4(p,(.05+.09*trait.y)*sin(3.14159*b)*(.5+.5*step(.5,fract(b*4.+trait.z))));
}
// What drifts past the eye goes out before it covers the picture.
vec4 mote(float l){vec4 a=crumb(l);if(!isOrthographic&&a.w>0.)a.w*=smoothstep(.8,5.,-(modelViewMatrix*vec4(a.xyz,1.)).z/length(modelViewMatrix[0].xyz));return a;}
`
const speck=lights3+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float k=vSeat.w,core=pow(1.-r,3.),ray1=max(exp(-22.*abs(f.x))*pow(1.-abs(f.y),2.),exp(-22.*abs(f.y))*pow(1.-abs(f.x),2.));
  vec3 gold=vec3(1.,.50,.12),c=k>6.5?mix(gold,lightOf(vTrait.w),.4):k<1.5?mix(gold,lightOf(vTrait.w),.55):k<2.5?gold:lightOf(vTrait.w),hot=mix(c,vec3(1.,.96,.88),.62);
  return vec4(mix(c,hot,min(1.,core*1.2))*(1.1+2.0*core+.8*ray1),min(1.,core*1.1+.75*ray1));
}
`
export function glitter(w){
  const {group,own,M,uniforms,detail,roll,crowd,heart,feet}=w
  const kinds=[crowd(260,40),crowd(520,80),crowd(330,60),crowd(420,70),crowd(150,24),crowd(420,60),crowd(190,30),crowd(260,40)],rows=[]
  kinds.forEach((n,k)=>{for(let i=0;i<n;i++){
    const foot=feet[i%feet.length],free=[roll.next(),roll.next(),roll.next(),roll.next()]
    rows.push([k<2?[foot[0],foot[1],foot[2],k]:[roll.next(),roll.next(),k===3?i%5<3?1:0:roll.next(),k],free])
  }})
  motes(group,{name:'Glitter',fit:true,uniforms:{...uniforms,hang:{value:own.layout},size1:{value:own.size}},detail,mote:M+rising(heart)+crumbs,speck,stretch:3,order:9,copies:copiesOf(rows.length,i=>rows[i])})
}
