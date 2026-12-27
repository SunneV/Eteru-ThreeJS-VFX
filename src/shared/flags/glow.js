import {gl} from '../showKit.js'

// How the sparks of a flag look: a head that is hot in its middle, a tail
// that thins out behind it, and the light it has at every moment.
export const DYES=9
const looks=gl`
uniform vec4 dyes[${String(DYES)}];
uniform vec3 hearts[${String(DYES)}];
uniform float pixel;
varying vec3 vDye,vHeart;
varying vec4 vLook,vForm;
int dyeOf(){return int(mod(seat.z,16.)+.5);}
// Light of a spark in its place. Crests shine, valleys lie in the shade, and a
// gust makes everything on its fold flare up and leaves it burnt behind it.
float litAt(vec2 q,float t){
  float deep,a=bend(q.x,q.y,t);clothAt(q,t,deep);vec3 gust=gustAt(q.x,t)*min(1.,wind.x*1.5);
  float side=cos(clamp(a*1.1-.45,-1.57,1.57)),crest=smoothstep(-.13,.13,deep),near=(a-.62)/.17;
  return (.34+.96*side*side)*(.55+.80*crest)*(1.-.55*gust.z*step(.4,trait.z))+1.1*gust.y*step(.35,trait.y)+.5*exp(-near*near)*step(.7,trait.z);
}
// Before it breaks fuses run from the staff and the edges to the heart of the
// flag: x is how bright they burn at a place.
float fuseAt(vec2 q,float t){
  float d=dread(t),far=length((q-.5)*vec2(1.5,1.))/.9,ridge=1.-abs(2.*lattice(vec3(q*vec2(8.,5.5),pattern+3.))-1.);
  float front1=d*1.25-(1.-far);
  return smoothstep(.70,.95,ridge)*smoothstep(0.,.07,front1)*(.45+1.8*exp(-max(0.,front1)*6.))*step(.001,d);
}
// A spark that drifts past the eye would be a blot of light over the picture: it
// goes out on the last metres before it. x is its distance in metres. A flag
// that is made smaller has smaller sparks, and they may come nearer.
float grown1(){return length(modelViewMatrix[0].xyz);}
float passing(float x){return smoothstep(.8,5.,x/grown1());}
// Where all ways begin in one point the sparks stay dim, or it burns to white.
float apart(vec3 p){return smoothstep(.06,.52,length(p-heart)/cloth.y);}
// Many sparks that fly close together add up to white. So each of them burns
// low in a young ball and near the staff out of which a winding comes.
float crowded(vec3 p,float t){
  if(FORM>1.5)return 1.;
  if(FORM<.5)return mix(.32,1.,smoothstep(.10,.55,(t-when.x)/when.y));
  vec3 right,up,front;frame(right,up,front);
  return mix(.17,1.,smoothstep(.12,.75,abs(dot(p-vec3(0.,pole.y,0.),right)-pole.x)/cloth.y));
}
`
export const headShape=looks+gl`
varying vec2 vFace;
varying float vKind;
void main(){
  float t=now(),s=t-when.x,go=freeAt(),k=kindOf(),old=t-go,burn=burnOf(),b=clamp(old/burn,0.,1.),id=trait.x*40.+trait.y*17.;
  gl_Position=vec4(2.,2.,2.,1.);
  if(s<0.||old>burn||(k>3.5&&k<4.5&&old<0.))return;
  if(k>5.5){
    // A golden head, white in its heart, and the sparks that shower from it.
    vec2 life1=vec2(0.,0.);bool head1=trait.w>.5;float upto=leads(),depth1,r1,lum1,flare1=0.;vec3 p1,from1;
    if(head1){p1=ledAt(min(s,upto),seat.x);from1=ledAt(max(0.,min(s,upto)-.035),seat.x);r1=.030*cloth.y;lum1=1.7*(1.-smoothstep(upto-.04,upto+.09,s))*(.9+.2*sin(t*61.));flare1=.75+.25*sin(t*47.+id);}
    else{p1=shedAt(s,life1);lum1=1.25*(1.-life1.x*life1.x)*mix(1.,step(.35,fract(t*15.+id)),step(.55,life1.x));life1.y=.055;from1=shedAt(s,life1);r1=staff.z*(.34+.5*trait.y*trait.y);}
    if(lum1<.01)return;
    vec4 mv1=modelViewMatrix*vec4(p1,1.);vec2 w1=mv1.xy-(modelViewMatrix*vec4(from1,1.)).xy;depth1=isOrthographic?1.:-mv1.z;
    r1=max(r1*grown1(),1.35*pixel*depth1);
    float far1=length(w1),l1=min(head1?5.:11.,far1/r1),wide1=1.+1.1*flare1;vec2 a1=far1>1e-4?w1/far1:vec2(0.,1.);
    vDye=dyes[dyeOf()].rgb;vHeart=head1?vec3(1.,.93,.78):hearts[dyeOf()];r1*=wide1;l1/=wide1;
    vFace=vec2(position.x,position.y>0.?1.:-max(1.,l1));mv1.xy+=(vec2(a1.y,-a1.x)*vFace.x+a1*vFace.y)*r1;
    vLook=vec4(lum1*min(1.25,force),head1?1.:.7,0.,id);vForm=vec4(l1,trait.w,flare1,wide1);vKind=k*0.;gl_Position=projectionMatrix*mv1;return;
  }
  float star=step(.5,k)*step(k,1.5),jet=step(2.5,k)*step(k,3.5),soot=step(4.5,k),still=old<0.?settled(t):1.;
  vec3 p=sparkAt(t,0.);float lit=alight,rest=old<0.?max(still,jet):0.;
  // Its tail: where it was a moment ago, and at home a part of its life ago.
  vec3 from=sparkAt(max(old<0.?when.x:go,t-(old<0.?(.060+.040*trait.y)*(1.-rest):.050+.030*trait.y+.075*smoothstep(.1,.6,old))),.45*rest);
  vec3 right,up,front;frame(right,up,front);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vec2 stand=normalize((mat3(modelViewMatrix)*up).xy+vec2(0.,1e-4)),way1=mv.xy-(modelViewMatrix*vec4(from,1.)).xy;
  float depth=isOrthographic?1.:-mv.z,len=length(way1),size1=mix(.65+.6*trait.y,own.w,max(still,jet));
  // No two sparks are alike: many are fine and a few are large.
  float r=seat.w*cloth.y*(star>.5?mix(1.,1.8,still):soot>.5?own.w:.74*size1)*grown1();
  // Far away the stars would run into each other. There they are finer than drawn.
  float afar=star*still*(1.-smoothstep(5.,20.,r/(pixel*depth)));r*=1.-.66*afar;
  if(old>0.)r=mix(r,.70*staff.z*grown1(),star*.75)*mix(1.+.25*smoothstep(0.,.2,old),.60,b);
  vec4 dye=dyes[dyeOf()];float hot=abs(dye.w),lum,flare=0.;
  vDye=dye.rgb;vHeart=hearts[dyeOf()];
  if(soot>.5){
    // Smoke that covers the sky, so that black stays black. It waits until they are apart, or it is a dark ball.
    lum=smoothstep(.55,1.1,s/when.y)*(old<0.?(.45+.55*min(1.,lit))*mix(apart(p),1.,still):1.-b);r*=1.+.8*b;
    mv.xy+=position.xy*r;vFace=position.xy;vLook=vec4(lum,0.,0.,0.);vForm=vec4(id,t,0.,1.);vKind=k;gl_Position=projectionMatrix*mv;return;
  }
  // Behind each other in the air white sparks would add up to a blank disc.
  float quick=.86+.28*sin(t*(11.+13.*trait.y)+id);
  if(old<0.){
    float dark=dread(t),held=dark>0.?smoothstep(when.z-.11,when.z-.05,t)*folds.w:0.,fuse=fuseAt(seat.xy,t)*step(k,2.5),bright=k<2.5?litAt(seat.xy,t):0.;
    if(star>.5){
      // A star is always there. It breathes, and one after another they flash.
      float on=(t-when.x)/when.y-.92-.55*own.x;
      lum=(.62+.38*bright)*(.90+.12*quick)*mix(.75*apart(p),1.,still)+1.3*exp(-on*on*90.);lum*=flying(t);
      flare=.55*exp(-on*on*60.)+.5*pow(max(0.,sin(t*(1.1+.8*trait.x)+id)),30.);
    }else if(jet>.5){lum=lit*1.15*quick;hot=.9;}
    else{
      lum=mix((hot>.7?.62:.95)*flying(t)*crowded(p,t)*(FORM<.5?mix(1.25,.36,step(.3,trait.z)):1.)*apart(p)*(FORM>1.5?smoothstep(0.,.03*when.y,t-when.x-sewn().y):1.),bright*lit*quick,still);
      hot*=mix(.55,1.,lit)*mix(.8,1.,still);
      flare=still*pow(max(0.,sin(t*(1.7+1.9*trait.x)+id*1.7)),40.)*step(.80,trait.z)*lit;
    }
    lum+=landed(t)*(jet>.5?0.:hot>.7?.7:1.);lum*=1.+1.5*pulseAt(seat.x,t)*(jet>.5?.5:1.);
    lum=(lum*(1.-.45*dark)+fuse*1.9)*(1.-.72*held);
    vDye=mix(vDye,vec3(1.,.55,.14),min(.75,fuse)*step(.01,dark));
    // The blow runs through what still stands.
    float ring=length((seat.xy-.5)*vec2(1.5,1.))-max(0.,t-when.z)*1.6/when.w;
    if(t>when.z)lum+=(hot>.7?.7:1.4)*exp(-ring*ring*70.);
  }else{
    // It flares as it lets go, keeps its colour, crackles, and at last it is
    // an ember. What has landed glows on in the grass.
    float pop=smoothstep(0.,.02,old-burn*(.42+.3*trait.y))*exp(-max(0.,old-burn*(.42+.3*trait.y))*16.)*step(.72,trait.x),lie=step(p.y,landAt()+.02)*step(0.,landAt());
    float blink=mix(1.,step(.36,fract(t*13.+id)),smoothstep(.45,.9,b)*(1.-lie));
    lum=(1.05-.25*exp(-9.*old))*(1.-mix(b*b*b,pow(b,9.),lie))*blink+2.0*pop+.5*exp(-14.*old);
    lum*=mix(1.,.95+.55*sin(t*(3.+4.*trait.y)+id),lie);
    vDye=mix(vDye,vec3(.85,.20,.03),smoothstep(.72,1.,b)*.6);
    hot=min(1.,hot*mix(1.,.75,smoothstep(0.,.3,old))+pop);flare=pop*.8;
  }
  // Grass and stones must not hide what glows on the ground.
  if(old>0.&&k<2.5)r*=1.+1.1*step(p.y,landAt()+.02);
  // A dark spark smoulders. Patches of glow creep through the black.
  if(dye.w<0.){
    float coal=smoothstep(.66,.86,lattice(vec3(seat.xy*vec2(11.,8.),t*.9+pattern)))*(old<0.?still:.6);
    vDye=mix(dye.rgb,vec3(.95,.20,.03),coal*.8);hot=.75*coal;flare=0.;lum*=.8+.6*coal;
    if(trait.y>.985){vDye=vec3(1.,.45,.08);hot=.6;}
  }
  lum*=1.-.88*afar;
  // Never finer than a pixel and a bit: it would flicker. It is dimmer instead.
  float least=1.35*pixel*depth;
  lum*=min(1.,max(.25,r*r/(least*least)));r=max(r,least);
  float long1=min(old<0.?mix(13.,7.,still):15.,len/r)*(1.-star*still),turned=smoothstep(.35,1.1,long1);
  vec2 axis=normalize(mix(stand,way1/max(len,1e-4)*(star>.5&&dot(stand,way1)<0.?-1.:1.),max(turned,1.-star))+1e-5);
  // Rays need room: the quad grows and the spark in it stays as it is.
  float grown=1.+1.1*flare;r*=grown;long1/=grown;
  vFace=vec2(position.x,position.y>0.?1.:-max(1.,long1));
  mv.xy+=(vec2(axis.y,-axis.x)*vFace.x+axis*vFace.y)*r;
  if(!isOrthographic)lum*=passing(depth);
  vLook=vec4(lum*min(1.25,force),hot,star*(1.-turned)*(1.-smoothstep(.0,.25,b)),id);
  vForm=vec4(long1,trait.w,flare,grown);vKind=k;
  gl_Position=projectionMatrix*mv;
}
`
// Light is added. Only the smoke of a black field covers what lies behind it.
const paintOf=starred=>gl`
varying vec2 vFace;
varying vec3 vDye,vHeart;
varying vec4 vLook,vForm;
varying float vKind;
${starred}void main(){
  float r=length(vFace);
  if(vKind>4.5){
    float n=strata(vec3(vFace*1.5-vec2(vForm.y*.5,0.),vForm.x)),cover=smoothstep(.20,.95,(1.-r)*1.25+(n-.5)*1.3)*.54*vLook.x;
    if(cover<.004)discard;
    // The fire under it lights its belly a little.
    gl_FragColor=vec4((vec3(.0035,.0032,.004)+vec3(.030,.006,.002)*smoothstep(.2,-.9,vFace.y)*n)*cover,cover);return;
  }
  float px=max(length(dFdx(vFace.xx)),length(dFdy(vFace.xx)))*vForm.w,long1=vForm.x,back=clamp(-vFace.y/max(long1,.01),0.,1.);
  float q=r*vForm.w,wide=.034+.16*px*px,core=exp(-q*q/wide)*.034/wide,glow=pow(max(0.,1.-q),2.3);
  // The tail thins out behind the head and burns down in grains.
  float slim=mix(.62,.10,pow(back,.7)),x=max(0.,1.-abs(vFace.x)*vForm.w/slim),grain=lattice(vec3(vFace.y*2.3,vLook.w*7.,vFace.x*2.));
  float tail=vFace.y<0.?smoothstep(.25,1.1,long1)*x*sqrt(x)*pow(1.-back,1.35)*mix(1.,.35+1.1*grain,min(1.,back*3.)):0.;
  vec3 hot=mix(vDye,vHeart,vLook.y),c=vDye*(glow*1.25+tail*.95)+hot*(core*(1.5+2.0*vLook.y)+tail*tail*.55*(1.-back));
  if(vForm.z>.01){
    vec2 e=abs(vFace);
    c+=mix(vDye,vHeart,.6)*vForm.z*(exp(-e.x*(16.+5./px))*pow(max(0.,1.-e.y),2.)+exp(-e.y*(16.+5./px))*pow(max(0.,1.-e.x),2.))*.9;
  }
  if(vLook.z>.01){
    float a=vForm.y,ca=cos(a),sa=sin(a),d=starred(vec2(vFace.x*ca-vFace.y*sa,vFace.x*sa+vFace.y*ca)*vForm.w,.56);
    vec3 pale=mix(vDye,vHeart,.16),lit=pale*smoothstep(px*.75,-px*.75,d)*(.86+1.15*exp(-q*q*11.))+vDye*exp(-max(0.,d)*7.)*max(0.,1.-q)*.42;
    c=mix(c,lit+c*step(1.02,vForm.w)*.25,vLook.z);
  }
  gl_FragColor=vec4(c*vLook.x,0.);
}
`
export const headPaint=paintOf(`// Distance to a star of five points, below zero inside.
float starred(vec2 p,float r){
  const vec2 a=vec2(.809017,-.587785),b=vec2(-.809017,-.587785);
  p.x=abs(p.x);p-=2.*max(dot(a,p),0.)*a;p-=2.*max(dot(b,p),0.)*b;
  p.x=abs(p.x);p.y-=r;
  vec2 e=.40*vec2(.587785,.809017)-vec2(0.,1.);
  return length(p-e*clamp(dot(p,e)/dot(e,e),0.,r))*sign(p.y*e.x-p.x*e.y);
}
`)
// Stars that say how many points they have: as many as their turn has whole
// rounds. Their notches are as deep as the law of Australia wants them.
export const pointedPaint=paintOf(`// Distance to a star, below zero inside.
float starred(vec2 p,float r){
  float part=3.14159265/floor(vForm.y/6.2831853+.5),a=abs(mod(atan(p.x,p.y)+part,2.*part)-part);
  vec2 q=length(p)*vec2(sin(a),cos(a))-vec2(0.,r),e=.444*vec2(sin(part),cos(part))-vec2(0.,1.);
  return length(q-e*clamp(dot(q,e)/dot(e,e),0.,r))*sign(q.y*e.x-q.x*e.y);
}
`)
// Tails that bend: the same way, a little earlier. A seated spark draws a
// tongue that lies on the fold it streams along.
export const trailShape=rows=>looks+gl`
varying vec4 vPath;
// A strand of the rope behind a head: it swings around the way of it.
vec3 strandAt(float s,float v){
  vec3 right,up,front;frame(right,up,front);float a=trait.y*6.2832+s*13./when.y;
  return ledAt(s,seat.x)+(right*cos(a)+up*sin(a))*own.y*cloth.y*(1.+1.6*v)*smoothstep(.03,.12,s/when.y)*(seat.x<1.5?1.:.5);
}
vec3 alongAt(float t,float v,float k,float still,float go,float old){
  if(k>5.5)return strandAt(clamp(t-when.x-v*own.x*when.y,0.,leads()),v);
  return sparkAt(max(old>0.?go:when.x,t-v*(old>0.?.07+.26*smoothstep(0.,.3,old):.42*when.y*(1.-still))),old>0.?0.:v*.9*still);
}
void main(){
  float t=now(),s=t-when.x,k=kindOf(),go=k>5.5?1e3:freeAt(),old=t-go,burn=burnOf(),v=position.y+.5;
  gl_Position=vec4(2.,2.,2.,1.);
  if(s<0.||old>burn*.92||(k>3.5&&k<4.5&&old<0.)||(k>5.5&&s>leads()+own.x*when.y))return;
  float still=old<0.?settled(t):1.;
  vec3 p=alongAt(t,v,k,still,go,old);float lit=alight;
  vec3 b=alongAt(t,max(0.,v-.06),k,still,go,old),toEye=eyePoint()-p,way1=b-p;
  float speed=length(way1),life1,wide=k>5.5?.034*cloth.y*trait.z*(1.-.55*v):max(staff.z*mix(.62,.50*own.w,still)*(1.-.75*v),1.1*pixel*length(toEye));
  if(speed<1e-5)way1=vec3(0.,1e-4,0.);
  p+=normalize(cross(way1,toEye)+1e-6)*position.x*wide*2.*sqrt(min(1.,v*${rows}*.7+.05));
  vDye=dyes[dyeOf()].rgb;vHeart=hearts[dyeOf()];
  float hot=dyes[dyeOf()].w;
  if(hot<0.)vDye*=.5;
  if(k>5.5){life1=1.7*(1.-smoothstep(leads()+(own.x*v-.05)*when.y,leads()+own.x*v*when.y+.05,s));hot=1.;}
  else if(old>0.)life1=(1.-smoothstep(.45,.92,old/burn))*smoothstep(.01,.12,old)*1.25;
  else life1=mix(1.05*apart(p)*flying(t)*crowded(p,t)*(FORM>1.5?smoothstep(0.,.05*when.y,s-sewn().y):1.),.62*lit*litAt(seat.xy,t),still)*(1.-.6*dread(t))*(1.+1.2*pulseAt(seat.x,t));
  vPath=vec4(position.x*2.,v,k>5.5?t*.3-v*.10:t-v*.3,trait.y*60.);
  vLook=vec4(life1*min(1.25,force),abs(hot),0.,0.);vForm=vec4(0.);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  if(!isOrthographic)vLook.x*=passing(-mv.z);
  gl_Position=projectionMatrix*mv;
}
`
export const trailPaint=gl`
varying vec3 vDye,vHeart;
varying vec4 vLook,vPath;
void main(){
  float x=1.-abs(vPath.x),v=vPath.y;
  // Burnt powder, not a line: it goes out grain by grain.
  float grain=.6*lattice(vec3(vPath.z*70.,vPath.w,vPath.x*1.5))+.4*lattice(vec3(vPath.z*190.,vPath.w+9.,vPath.x*2.5));
  float left=smoothstep(v*.95-.25,v*.95+.12,grain),line1=pow(max(0.,x),1.5);
  vec3 c=vDye*line1*left*(1.-v)*(.60+.6*(1.-v))+mix(vDye,vHeart,vLook.y)*exp(-v*9.)*x*x*.9;
  float a=sqrt(clamp(max(c.r,max(c.g,c.b))*vLook.x,1e-6,1.));
  gl_FragColor=vec4(c*vLook.x/a,a);
}
`
