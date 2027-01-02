import {BIRD} from './birdPath.js'

// The body of the phoenix. Tail root, belly, breast and neck are one mass along
// a spine: a deep breast that carries such wings, a neck that tapers into the
// skull, see birdHead.js. Contour feathers lie on it like tiles, so it is made
// of the same fire as the wings. All moments are seconds of the take, `v` runs
// from the root of the tail (0) to the tip of the beak (1).
// The neck ends inside of the skull.
export const ENDS=.83
// Who spits holds its skull above the way of what comes out by this much (tangent),
// and stretches its neck there by `lean` metres of the bird.
export const SPITS={tan:.445,lean:.24}
const f=x=>x.toFixed(2)
// `acts` replaces the turns of the head and the moments of a cry, see birdPath.js.
export function birdBodyOf({take:TAKE,rises:RISES,opens:OPENS,cries:CRIES,leaves:LEAVES,hits:HITS},acts?){
const S=TAKE.toFixed(1)
const birdSpine=`
// It grows into its size when the wings open: such wings need a body.
float stoutAt(float T){return mix(1.,1.75,smoothstep(${f(OPENS)},${f(OPENS+.7)},T));}
// It looks round before it leaves the ground: turns of the head, in radians.
${acts?.looks??`float looksAt(float T){
  return 1.15*smoothstep(4.72,4.98,T)*(1.-smoothstep(5.45,5.68,T))+.75*smoothstep(10.95,11.15,T)*(1.-smoothstep(${f(CRIES-.6)},${f(CRIES-.3)},T));
}`}
${acts?`// It spits at something: the head turns there on the shortest way, and because
// what it spits runs out between its jaws, the skull is held a little above it.
vec3 bare,bound;
vec3 swung(vec3 v,vec3 a,vec3 b){float c=dot(a,b);vec3 x=cross(a,b);return v*c+cross(x,v)+x*dot(x,v)/(1.+max(c,-.98));}
vec3 spitting(vec3 b1,vec3 over,vec4 to){
  bare=normalize(b1);
  float a=acos(clamp(dot(bare,to.xyz),-1.,1.)),s=sin(a);
  bound=s<.01?bare:normalize(bare*sin(a-a*to.w)+to.xyz*sin(a*to.w));
  over=swung(over,bare,bound);over=normalize(over-bound*dot(over,bound));
  return bound=normalize(bound+over*${SPITS.tan}*to.w);
}
vec3 overAt(float T){float aim=flies(T);return swung(vec3(0.,1.02-aim,-.10-.92*aim),bare,bound);}`:'vec3 overAt(float T){float aim=flies(T);return vec3(0.,1.02-aim,-.10-.92*aim);}'}
vec3 spineAt(float v,float T){
  float aim=flies(T),bow=1.-smoothstep(${f(OPENS)},${f(OPENS+.45)},T),h=heading;
  vec3 P[7];
  P[0]=vec3(0.,1.02+.75*bow,-.12);P[1]=vec3(0.,1.52+.35*bow,0.);P[2]=vec3(0.,2.14,.1);
  P[3]=mix(vec3(-.12*h,2.70,.10),vec3(0.,2.72,.05),aim);
  P[4]=mix(vec3(-.27*h,3.12,.07),vec3(0.,3.12,.03),aim)+bow*vec3(.1*h,-.3,.16);
  P[5]=mix(vec3(-.10*h,3.43,.09),vec3(0.,3.4,.03),aim)+bow*vec3(.05*h,-.62,.3);
  P[6]=mix(vec3(.36*h,3.37,.12),vec3(0.,3.84,.03),aim)+bow*vec3(-.2*h,-.9,.36);
  // The beak goes to the breast for a breath, then the head is thrown up.
  vec2 cry=cryAt(T);
  P[4]+=cry.x*vec3(-.05*h,-.06,0.)+cry.y*vec3(-.06*h,.05,.05);
  P[5]+=cry.x*vec3(-.04*h,-.16,.04)+cry.y*vec3(.02*h,.10,.06);
  P[6]+=cry.x*vec3(-.14*h,-.40,.06)+cry.y*vec3(.10*h,.46,.10);
  // A bird keeps its head still: the neck gives way to what its strokes do to
  // the body.
  float calm=(1.-aim)*(1.-bow),sink=clamp((birdAt(T-.16).y+birdAt(T+.10).y)*.5-birdAt(T).y,-.3,.3)*calm;
  P[3].y+=.3*sink;P[4].y+=.8*sink;P[5].y+=1.2*sink;P[6].y+=1.25*sink;
  float a=looksAt(T)*calm*h;
  vec3 b1=P[6]-P[5];
  P[6]=P[5]+vec3(b1.x*cos(a),b1.y-.05*abs(sin(a)),b1.z+abs(b1.x)*sin(a));
${acts?`  vec4 to=bodyAt(T,4);b1=P[6]-P[5];to.xyz=normalize(to.xyz+vec3(0.,1e-5,0.));
  vec3 out1=spitting(b1,vec3(0.,1.02-aim,-.10-.92*aim),to)*length(b1),lean=to.w*vec3(to.x,.7*min(0.,to.y),to.z)*${SPITS.lean};
  P[4]+=lean*.35;P[5]+=lean;P[6]=P[5]+out1;
`:''}  float g=clamp(v,0.,1.)*6.,i=min(5.,floor(g)),u=g-i;
  int n=int(i);
  vec3 p0=P[max(0,n-1)],p1=P[n],p2=P[n+1],p3=P[min(6,n+2)];
  const vec3 S=vec3(0.,2.3,0.);
  return S+(.5*(2.*p1+(p2-p0)*u+(2.*p0-5.*p1+4.*p2-p3)*u*u+(3.*p1-p0-3.*p2+p3)*u*u*u)-S)*stoutAt(T);
}
// Half the width and half the depth of the body. The breast has a keel.
vec2 bodyGirth(float v){
  float breast=exp(-pow((v-.335)/.150,2.)),neck=exp(-pow((v-.51)/.10,2.));
  float base=mix(.125,.05,smoothstep(.77,${ENDS.toFixed(2)},v));
  return vec2(base+.37*breast+.09*neck,base+.36*breast+.10*neck)*smoothstep(-.03,.11,v);
}
// A place on its skin, a turns round it, with the way outwards.
vec3 skinAt(float v,float a,float T,out vec3 n,out vec3 go){
  vec3 c=spineAt(v,T);
  go=normalize(spineAt(min(1.,v+.015),T)-spineAt(max(0.,v-.015),T));
  vec3 x=normalize(cross(go,vec3(0.,0.,1.))),z=cross(x,go);
  vec2 g=bodyGirth(v);
  // The heart beats and the strokes heave in the breast.
  float heave=1.+.05*sin(T*5.2)*exp(-pow((v-.34)/.13,2.))+.05*wingAt(1.,0.,1.,.5,T).w*exp(-pow((v-.36)/.12,2.));
  n=normalize(x*cos(a)/g.x+z*sin(a)/g.y);
  return c+(x*cos(a)*g.x+z*sin(a)*g.y)*heave*stoutAt(T);
}
`
// Its skin: rest.x runs round it, rest.y from the tail to where the neck ends.
const birdBodyPaint=`
vec4 plumed(Hit h){
  float T=life*${S},v=h.rest.y*${ENDS.toFixed(2)},turned=h.rest.x*6.2832,lit=sunlit(T);
  vec4 a=grit(vec3(cos(turned)*2.3,sin(turned)*2.3,v*13.-T*1.1)+pattern),b=grit(vec3(cos(turned)*5.6,sin(turned)*5.6,v*31.-T*1.9)+a.xyz*1.4);
  float front=(T-${f(RISES+.1)})*1.05-v+.6*(a.x-.5)+.2*(b.x-.5);
  if(front<0.)discard;
  // Under the feathers it is a glowing coal: fire in the seams, soot on top.
  float seam=1.-abs(2.*b.y-1.),breast=exp(-pow((v-.36)/.13,2.))*smoothstep(-.2,.9,sin(turned));
  float hot=.24+.42*(a.x-.5)+.5*(seam-.5)+.42*breast*smoothstep(.55,.0,abs(cos(turned)))+.06*smoothstep(.55,.8,v)-.28*smoothstep(.42,.66,a.z);
  vec3 col=heated(hot)*(.35+.65*keyed(h.normal));
  col+=mix(deep,body,.7)*fresnel(h.normal,h.view,2.4)*(.35+.6*b.z);
  // Behind it stands the sun: its edges burn.
  col=mix(col,col*.62,lit)+mix(body,glow,.22)*lit*1.3*fresnel(h.normal,h.view,3.);
  return vec4(mix(col*(1.+.9*${LEAVES<HITS?`smoothstep(${f(LEAVES+.6)},${f(HITS-.35)},T)`:'0.'}),glow*2.1,1.-smoothstep(0.,.10,front)),1.);
}
`
// `vec3 mantle(vec2 u)`: such a feather, in the space of the bird. It points to
// the tail and stands off a little, in the cry the neck bristles.
const mantleShape=birdSpine+`
// The way out of the skin where the feather grows.
vec3 outside;
vec3 mantle(vec2 u,float T){
  float v=u.y,s=seat.y,id=trait.x,tall=trait.y*stoutAt(T);
  vec3 n,go,root=skinAt(s,seat.x,T,n,go);
  outside=n;
  // Towards the tail along the skin itself, also where the body gets wider.
  vec3 x0=normalize(cross(go,vec3(0.,0.,1.))),z0=cross(x0,go);
  vec2 wider=(bodyGirth(max(0.,s-.03))-bodyGirth(s))*stoutAt(T);
  vec3 down=normalize(spineAt(max(0.,s-.03),T)-spineAt(s,T)+x0*cos(seat.x)*wider.x+z0*sin(seat.x)*wider.y);
  n=normalize(n-down*dot(n,down));
  // What grows at the tail begins inside of the body.
  if(s<.04)root=mix(root,spineAt(s,T),.7);
  vec2 cry=cryAt(T);
  float bristle=cry.y*exp(-pow((s-.62)/.17,2.))*(.42+.10*sin(T*52.+id*40.)),off=.75*trait.w+.18*(1.-flies(T))*exp(-pow((s-.10)/.08,2.))+bristle;
  // Air runs over it from the head to the tail.
  float ripple=.10*sin(T*(9.+9.*flies(T))-s*26.+id*2.)*v;
  vec3 way=normalize(down+n*(off*(1.-.35*v)+ripple)),across=normalize(cross(n,way)),up=cross(way,across);
  float vane=pow(max(0.,sin(3.1416*pow(v*.93+.05,.72))),.55),x=(u.x-.5)*trait.z*stoutAt(T)*(.25+.75*vane);
  vec3 lick=wander(life*40.-v*.7+id*3.,id*31.)*v*v*tall;
  return root+n*.012+way*v*tall+across*(x+.08*lick.x)-up*(1.6*x*x/max(.05,trait.z)+.05*lick.z);
}
`
// How loud it cries, for what is painted.
const cryOf=acts?.cryOf??`float cryOf(float T){return smoothstep(${f(CRIES-.1)},${f(CRIES+.05)},T)*(1.-smoothstep(${f(CRIES+.7)},${f(CRIES+1.1)},T));}`
return {birdSpine,birdBodyPaint,mantleShape,cryOf}
}
export const {birdSpine,birdBodyPaint,mantleShape}=birdBodyOf(BIRD)
// Contour feathers. seat: angle round the body, place along it, 6, lift for
// the paint; trait: dice, length, width, how far it stands off. The last ones
// form the crest at the nape.
const rows=[[24,1],[15,.72],[9,.5]]
export function birdMantle(roll,level){
  const [many,share]=rows[level],out=[]
  for(let i=many-1;i>=0;i--){
    const v=.05+.725*(i+.5)/many,breast=Math.exp(-(((v-.335)/.16)**2)),neck=Math.exp(-(((v-.62)/.12)**2)),head=Math.max(0,(v-.74)/.11)
    const n=Math.max(4,Math.round((8+8*breast+4*neck)*share)),long=(.34+.18*breast+.14*neck)*(1-.62*Math.min(1,head))+.22*Math.max(0,1-v/.14)
    for(let k=0;k<n;k++)out.push([[(k+(i%2)*.5+roll.range(-.12,.12))/n*6.2832,v+roll.range(-.006,.006),6,.05+.05*roll.next()],
      [roll.next(),long*roll.range(.86,1.16),(.17+.13*breast-.04*neck)*(1-.4*Math.min(1,head))/share**.5*roll.range(.9,1.12),.16+.12*roll.next()]])
  }
  // The long feathers of the tail, a flat fan.
  const fan=level?5:9
  for(let i=0;i<fan;i++){
    const k=2*i/(fan-1)-1
    out.push([[k>=0?.35*(1-k):Math.PI-.35*(1+k),.035,6,.06],[roll.next(),(1.75-.45*Math.abs(k))*roll.range(.92,1.08),.42*roll.range(.9,1.1),.10+.42*Math.abs(k)]])
  }
  return out
}
