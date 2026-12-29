import {grit} from '../matter/grit.js'
import {heat} from '../matter/fire.js'
import {BIRD} from './birdPath.js'

// The body of the phoenix. Tail root, belly, breast, neck, head and beak are
// one mass along a spine: a deep breast that carries such wings, a neck that
// tapers, the head of an eagle with a hooked beak. Contour feathers lie on it
// like tiles, so it is made of the same fire as the wings. All moments are
// seconds of the take, `v` runs from the root of the tail (0) to the tip of the
// beak (1).
const BEAK=.885
const f=x=>x.toFixed(2)
// `acts` replaces the turns of the head and the moments of a cry, see birdPath.js.
export function birdBodyOf({take:TAKE,rises:RISES,opens:OPENS,cries:CRIES,leaves:LEAVES,hits:HITS},acts){
const S=TAKE.toFixed(1)
const birdSpine=`
// It grows into its size when the wings open: such wings need a body.
float stoutAt(float T){return mix(1.,1.75,smoothstep(${f(OPENS)},${f(OPENS+.7)},T));}
// It looks round before it leaves the ground: turns of the head, in radians.
${acts?.looks??`float looksAt(float T){
  return 1.15*smoothstep(4.72,4.98,T)*(1.-smoothstep(5.45,5.68,T))+.75*smoothstep(10.95,11.15,T)*(1.-smoothstep(${f(CRIES-.6)},${f(CRIES-.3)},T));
}`}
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
  P[6]=P[5]+vec3(b1.x*cos(a),b1.y-.05*abs(sin(a)),b1.z+abs(b1.x)*sin(abs(a)));
  float g=clamp(v,0.,1.)*6.,i=min(5.,floor(g)),u=g-i;
  int n=int(i);
  vec3 p0=P[max(0,n-1)],p1=P[n],p2=P[n+1],p3=P[min(6,n+2)];
  const vec3 S=vec3(0.,2.3,0.);
  return S+(.5*(2.*p1+(p2-p0)*u+(2.*p0-5.*p1+4.*p2-p3)*u*u+(3.*p1-p0-3.*p2+p3)*u*u*u)-S)*stoutAt(T);
}
// Half the width and half the depth of the body. The breast has a keel.
vec2 bodyGirth(float v){
  float breast=exp(-pow((v-.335)/.150,2.)),neck=exp(-pow((v-.51)/.10,2.)),head=exp(-pow((v-.818)/.062,2.));
  float base=mix(.125,.085,smoothstep(.80,.90,v));
  return vec2(base+.37*breast+.09*neck+.058*head,base+.36*breast+.10*neck+.050*head)*smoothstep(-.03,.11,v);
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
const birdBody=birdSpine+`
vec3 surface(vec2 u){
  float T=life*${S},v=u.y,a=u.x*6.2832;
  if(T<${f(RISES)}||T>${f(HITS)})return vec3(0.,-9.,0.);
  vec3 n,go;
  if(v<${BEAK})return inWorld(skinAt(v,a,T,n,go),T);
  // The beak is deep and narrow, its upper half longer than the lower one and
  // bent down at the end. It opens: the halves turn away from one another.
  float q=(v-${BEAK})/${(1-BEAK).toFixed(3)},side=cos(a)*heading,low=smoothstep(-.12,.12,side)*(1.-flies(T)),wide=pow(max(0.,1.-q),.62);
  vec3 c=spineAt(v-.022*low*q,T);
  go=normalize(spineAt(min(1.,v+.012),T)-spineAt(v-.012,T));
  vec3 x=normalize(cross(go,vec3(0.,0.,1.))),z=cross(x,go),hook=normalize(mix(vec3(0.,-1.,0.),vec3(0.,0.,1.),flies(T)));
  vec2 g0=bodyGirth(${BEAK}),g=vec2(mix(g0.x,.108,smoothstep(0.,.14,q))*mix(wide,1.-q*.8,.4),mix(g0.y,.058,smoothstep(0.,.2,q))*wide)+.004;
  float gape=cryAt(T).y*pow(q,.8)*.19;
  return inWorld(c+(x*(cos(a)*g.x+sign(cos(a))*gape)+z*sin(a)*g.y+hook*.13*q*q*q*(1.-low))*stoutAt(T),T);
}
`
const birdBodyPaint=sunlit=>grit+heat+`
uniform float life,pattern,heading;
${sunlit}
${acts?.cryOf??`float cryOf(float T){return smoothstep(${f(CRIES-.1)},${f(CRIES+.05)},T)*(1.-smoothstep(${f(CRIES+.7)},${f(CRIES+1.1)},T));}`}
vec4 paint(Hit h){
  float T=life*${S},v=h.uv.y,turned=h.uv.x*6.2832,cry=cryOf(T),lit=sunlit(T);
  vec4 a=grit(vec3(cos(turned)*2.3,sin(turned)*2.3,v*13.-T*1.1)+pattern),b=grit(vec3(cos(turned)*5.6,sin(turned)*5.6,v*31.-T*1.9)+a.xyz*1.4);
  float front=(T-${f(RISES+.1)})*1.05-v+.6*(a.x-.5)+.2*(b.x-.5);
  if(front<0.)discard;
  // Under the feathers it is a glowing coal: fire in the seams, soot on top.
  float seam=1.-abs(2.*b.y-1.),breast=exp(-pow((v-.36)/.13,2.))*smoothstep(-.2,.9,sin(turned));
  float hot=.24+.42*(a.x-.5)+.5*(seam-.5)+.42*breast*smoothstep(.55,.0,abs(cos(turned)))+.06*smoothstep(.55,.8,v)-.28*smoothstep(.42,.66,a.z);
  vec3 col=heated(hot)*(.35+.65*keyed(h.normal));
  col+=mix(deep,body,.7)*fresnel(h.normal,h.view,2.4)*(.35+.6*b.z);
  if(v>${BEAK}){
    // Horn that has been in the fire: black, with a hard shine and hot edges.
    float q=(v-${BEAK})/${(1-BEAK).toFixed(3)},lip=abs(cos(turned)),throat=smoothstep(.62,.05,q),grain=.5+.5*sin(q*38.+b.x*5.);
    vec3 horn=heated(.10+.07*grain+.26*smoothstep(.22,0.,q)+.16*(b.x-.5));
    horn+=mix(body,glow,.6)*.55*gloss(h.normal,h.view,60.)+mix(deep,body,.7)*.5*fresnel(h.normal,h.view,2.8);
    // The line of the mouth, and fire in it when it opens.
    horn=mix(horn,heated(.7+.6*throat),smoothstep(.16,.05,lip)*(1.-.4*q));
    if(cry>.3&&lip<.36*(1.-throat*.7)&&q>.22)discard;
    col=mix(col,horn,smoothstep(0.,.09,q));
    col=mix(col,mix(body*1.3,glow*2.4,throat),cry*smoothstep(.40,.22,lip)*(.3+.7*throat));
  }
  // The face: a black mask from the beak through the eye to the nape under a
  // heavy brow, and in it one eye that burns.
  float up=(h.uv.x<.5?h.uv.x-.25:.75-h.uv.x)*6.2832*.19*heading;
  vec2 e=vec2((v-.832)*2.75,up-.012);
  float mask=smoothstep(.074,.045,abs(e.y+.10*e.x-.012*smoothstep(0.,.1,e.x)))*smoothstep(-.34,-.05,e.x)*smoothstep(.115,.07,e.x);
  col=mix(col,vec3(.006,.002,.002)+body*.05*fresnel(h.normal,h.view,2.),.94*mask);
  float brow=smoothstep(.016,.004,abs(e.y-.056+.22*e.x))*smoothstep(-.12,-.02,e.x)*smoothstep(.10,.05,e.x);
  col+=mix(body,glow,.4)*1.1*brow;
  float lid=e.y-.038+.34*e.x,eye=length(e*vec2(.78,1.12));
  float ball=smoothstep(.046,.037,eye)*smoothstep(.006,-.004,lid),slit=smoothstep(.0045,.0085,abs(e.x-.004));
  col=mix(col,mix(body*2.4,glow*(3.6+5.*cry),smoothstep(.046,.014,eye))*mix(.10,1.,max(slit,cry)),ball);
  // Behind it stands the sun: its edges burn.
  col=mix(col,col*.62,lit)+mix(body,glow,.22)*lit*1.3*fresnel(h.normal,h.view,3.);
  return vec4(mix(col*(1.+.9*smoothstep(${f(LEAVES+.6)},${f(HITS-.35)},T)),glow*2.1,1.-smoothstep(0.,.10,front)),1.);
}
`
// `vec3 mantle(vec2 u)`: such a feather, in the space of the bird. It points to
// the tail and stands off a little, in the cry the neck bristles.
const mantleShape=birdSpine+`
vec3 mantle(vec2 u,float T){
  float v=u.y,s=seat.y,id=trait.x,tall=trait.y*stoutAt(T);
  vec3 n,go,root=skinAt(s,seat.x,T,n,go);
  // Towards the tail along the skin itself, also where the body gets wider.
  vec3 x0=normalize(cross(go,vec3(0.,0.,1.))),z0=cross(x0,go);
  vec2 wider=(bodyGirth(max(0.,s-.03))-bodyGirth(s))*stoutAt(T);
  vec3 down=normalize(spineAt(max(0.,s-.03),T)-spineAt(s,T)+x0*cos(seat.x)*wider.x+z0*sin(seat.x)*wider.y);
  n=normalize(n-down*dot(n,down));
  // What grows at the tail begins inside of the body.
  if(s<.04)root=mix(root,spineAt(s,T),.7);
  vec2 cry=cryAt(T);
  float bristle=cry.y*exp(-pow((s-.64)/.15,2.))*(.9+.25*sin(T*52.+id*40.)),off=.75*trait.w+.18*(1.-flies(T))*exp(-pow((s-.10)/.08,2.))+bristle;
  // Air runs over it from the head to the tail.
  float ripple=.10*sin(T*(9.+9.*flies(T))-s*26.+id*2.)*v;
  vec3 way=normalize(down+n*(off*(1.-.35*v)+ripple)),across=normalize(cross(n,way)),up=cross(way,across);
  float vane=pow(max(0.,sin(3.1416*pow(v*.93+.05,.72))),.55),x=(u.x-.5)*trait.z*stoutAt(T)*(.25+.75*vane);
  vec3 lick=wander(life*40.-v*.7+id*3.,id*31.)*v*v*tall;
  return root+n*.012+way*v*tall+across*(x+.08*lick.x)-up*(1.6*x*x/max(.05,trait.z)+.05*lick.z);
}
`
return {birdSpine,birdBody,birdBodyPaint,mantleShape}
}
export const {birdSpine,birdBody,birdBodyPaint,mantleShape}=birdBodyOf(BIRD)
// Contour feathers. seat: angle round the body, place along it, 6, lift for
// the paint; trait: dice, length, width, how far it stands off. The last ones
// form the crest at the nape.
const rows=[[24,1],[15,.72],[9,.5]]
export function birdMantle(roll,level){
  const [many,share]=rows[level],out=[]
  for(let i=many-1;i>=0;i--){
    const v=.05+.755*(i+.5)/many,breast=Math.exp(-(((v-.335)/.16)**2)),neck=Math.exp(-(((v-.62)/.12)**2)),head=Math.max(0,(v-.74)/.11)
    const n=Math.max(4,Math.round((7+8*breast+2*neck)*share)),long=(.34+.18*breast+.14*neck)*(1-.62*Math.min(1,head))+.22*Math.max(0,1-v/.14)
    for(let k=0;k<n;k++)out.push([[(k+(i%2)*.5+roll.range(-.12,.12))/n*6.2832,v+roll.range(-.006,.006),6,.05+.05*roll.next()],
      [roll.next(),long*roll.range(.86,1.16),(.20+.10*breast)*(1-.5*Math.min(1,head))/share**.5*roll.range(.9,1.12),.16+.12*roll.next()]])
  }
  // The long feathers of the tail, a flat fan.
  const fan=level?5:9
  for(let i=0;i<fan;i++){
    const k=2*i/(fan-1)-1
    out.push([[k>=0?.35*(1-k):Math.PI-.35*(1+k),.035,6,.06],[roll.next(),(1.75-.45*Math.abs(k))*roll.range(.92,1.08),.42*roll.range(.9,1.1),.10+.42*Math.abs(k)]])
  }
  return out
}
