import {BackSide,BoxGeometry,Mesh,Vector2,Vector3,Vector4} from 'three'
import {fxMaterial} from '../../../core/material.js'
import {depthSource,sampleParticleDepth} from '../../../engine/particleDepth.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {glyphGLSL} from './glyphs.js'

// A mage who is only half in this world. Above a chest, arms and the big
// round head of our figures, black in its hood but for two eyes. From the chest down there is no leg and no
// coat any more: the cloth chars, tears and is one single flame that streams
// down and away. The whole figure is one mass of distances, marched in a box of
// its own, so cloth, claws and fire are one piece and the fire has depth.
// kind 0: ivory cloth, white and black flame, a broken halo of black glass.
// kind 1: black cloth, violet and black flame, two great horns.
// It looks along +z. Moments come from `acting` in mages.js, nothing is kept.
const LOW=[-2.3,-.55,-4.0],HIGH=[2.3,4.95,2.0],vec=a=>`vec3(${a.map(v=>v.toFixed(2)).join()})`
const vertex=`
varying vec3 vAt,vEye;
varying float vDeep;
void main(){
  vAt=position;vDeep=-(modelViewMatrix*vec4(position,1.)).z;vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  // Drawn after the clouds: who looks from over them does not see the lake.
  if(cameraPosition.y>76.)gl_Position=vec4(2.,2.,2.,1.);
}`
const figure=`
uniform float uT,uPower,uLean,uSway,uStream,uKind,uGrip[2],uGlow[2],uFire;
uniform vec3 uHand[2],uElbow[2],uPalm[2],uCuff[2],uWind;
uniform vec2 uHead;
const float HOOD=1.46;
float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(ra,rb,h);}
float egg(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float into(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float outOf(float a,float b,float k){return -into(-a,b,k);}
// Leaning is a shear above the waist, the air bends all that hangs.
// Its weight goes from one side to the other above the belt.
vec3 swayed(vec3 p){p.x-=uSway*max(0.,p.y-1.2);return p;}
// Where the arms hang: they go with the shoulders and are not sheared.
vec3 armed(vec3 p){return p-vec3(uSway*1.13,0.,uLean*.8);}
vec3 bent(vec3 p){
  p.z-=uLean*max(0.,p.y-1.5);
  float k=clamp((1.95-p.y)/1.95,0.,1.2);
  p.xz-=uWind.xz*k*sqrt(k);
  return p;
}
vec3 headed(vec3 p){
  p-=vec3(0.,2.56,0.);
  float a=uHead.x,b=uHead.y;
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  p.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*p.yz;
  return p/HOOD;
}
// The opening of the hood: an almond, its point hangs over the brow.
float gapeOf(vec3 h){h.y-=.185;h.x*=1.+.85*smoothstep(.02,.32,h.y)+.25*smoothstep(-.05,-.25,h.y);return egg(h-vec3(0.,0.,.270),vec3(.196,.262,.245))*.8;}
float foldAt(float a,float k){return .55*sin(a*6.+1.4*sin(a*2.+k*2.)+k*1.8-uT*.9)+.30*sin(a*13.+k*5.+uT*.7)+.15*sin(a*29.-k*7.);}
// How far the coat has gone over into fire: 1 cloth, 0 fire. s is how far a
// place is from the shoulders, along the cloth.
float whole(float y,float n){return smoothstep(-.12,.30,y-1.60+.85*(n-.5));}
// The parts: 0 coat, 1 hood and mantle, 2 cape, 3 sleeves, 4 claws, 5 horns or
// the glass of the halo, 6 what is under the hood.
float part[7];
float map(vec3 q){
  for(int i=0;i<7;i++)part[i]=9.;
  vec3 l=armed(q);
  q=swayed(q);
  vec3 p=bent(q),h=headed(vec3(q.x,q.y,q.z-uLean*max(0.,q.y-1.5)));
  float a=atan(p.x,p.z),k=clamp((1.90-p.y)/1.90,0.,1.15),rad=length(p.xz*vec2(1.,1.15));
  // The coat ends below the waist, there the flame takes over.
  float r=mix(.185,.86,pow(k,1.22))*(1.+.20*sqrt(k)*foldAt(a,k)),bell=(rad-r)*.70;
  bell=max(max(abs(bell+.016)-.016,p.y-1.93),1.05-p.y);
  part[0]=into(cone(p*vec3(1.,1.,1.18),vec3(0.,1.80,0.),vec3(0.,2.34,-.01),.180,.265),bell,.10);
  // The hood, drawn out into a tip behind, open in front.
  float ah=atan(h.x,h.z-.02),crease=.012*sin(ah*9.+h.y*16.)*smoothstep(.35,-.15,h.y)+.007*sin(h.y*34.+abs(h.x)*22.)*smoothstep(.12,-.12,h.z);
  float peak=smoothstep(.22,.62,h.y);
  float hood=into(egg(h*vec3(1.+.55*peak,1.,1.+.10*peak)-vec3(0.,.24,.0),vec3(.272,.392,.305)),cone(h,vec3(0.,.44,-.14),vec3(0.,.50,-.56),.140,.010),.20)*.9+crease,gape=gapeOf(h);
  // The big round head of our figures.
  part[6]=egg(h-vec3(0.,.200,.035),vec3(.205,.222,.212))*HOOD;
  hood=outOf(max(hood,-(hood+.050)),gape,.018)*HOOD;
  // The mantle lies on the shoulders in points.
  vec3 m=p-vec3(0.,2.36,-.01);
  float am=atan(m.x,m.z),drop=.34+.10*cos(am*2.)+.055*abs(fract(am*1.2732+.5)-.5)*2.,wide=mix(.13,.56,pow(clamp((.24-m.y)/.52,0.,1.),.62))*(1.+(.050*sin(am*11.+1.2*sin(am*3.))+.022*sin(am*23.))*smoothstep(.20,-.15,m.y));
  float mantle=(length(m.xz*vec2(1.,1.42))-wide)*.62;
  mantle=max(max(abs(mantle+.013)-.013,m.y-.24),-m.y-drop+.12);
  // Points stand up at the shoulders.
  vec3 w=vec3(abs(p.x),p.yz);
  mantle=into(mantle,cone(w,vec3(.36,2.36,-.02),vec3(.70,uKind>.5?2.78:2.60,-.14),.095,.006),.13);
  part[1]=into(hood,mantle,.07);
  // The cape streams away behind.
  float s=clamp(2.42-q.y,0.,3.2),back=-.21-.16*s-uStream*s*sqrt(s)*.52+.55*q.x*q.x*exp(-s*1.3)*.9,wave=(.020+.085*s)*sin(q.x*3.1+s*2.6-uT*5.2)+.045*s*sin(q.x*8.3-s*4.1-uT*7.7)+.03*sin(q.x*19.)*min(1.,s);
  float tilt=1./sqrt(1.+pow(.16+uStream*sqrt(s)*.78,2.));
  part[2]=max(max(abs(q.z-uLean*max(0.,q.y-1.5)-back-wave)*tilt*.80-.012,(abs(q.x)-.40-.36*s)*.8),q.y-2.44);
  // Sleeves that hang from the wrists.
  for(int i=0;i<2;i++){
    float e=i==0?-1.:1.;
    vec3 S=vec3(e*.34,2.33,0.),H=uHand[i],E=uElbow[i],F=normalize(H-E),W=H-F*.10;
    float up=into(cone(l,S,E,.135,.110),cone(l,E,W,.110,.150),.07),hang=cone(l,W-F*.06,uCuff[i],.125,.020);
    F=uPalm[i];
    up=into(up,hang,.12);
    up=outOf(up,length(l-H-F*.02)-.135,.03);
    part[3]=min(part[3],up);
    // Claws, only looked at from near by.
    float near=length(l-H);
    if(near<.58){
      float grip=uGrip[i];
      vec3 R=normalize(cross(F,vec3(0.,1.,.01)-.6*F.y*vec3(0.,0.,1.))),U=cross(R,F);
      float claw=egg(vec3(dot(l-H,R),dot(l-H,U),dot(l-H,F)),vec3(.074,.036,.088));
      for(int j=0;j<5;j++){
        float t=float(j)-1.5,thumb=j==4?1.:0.,g=clamp(grip+.13*sin(uT*2.3+float(j)*1.1+e),.12,1.12);
        vec3 A=H+R*(thumb>.5?-e*.058:t*.041)+F*(thumb>.5?-.01:.055),B=A+F*.125+R*(thumb>.5?-e*.105:t*.046*g)+U*.036,C=B+F*(.175-.022*abs(t))*(.50+.50*g)+R*t*.022*g-U*(.115-.070*g);
        claw=into(claw,min(cone(l,A,B,.0185,.0140),cone(l,B,C,.0150,.0018)),.024);
      }
      part[4]=min(part[4],claw);
    }else part[4]=min(part[4],near-.50);
  }
  if(uKind>.5){
    // Horns: out, up and in again, with rings on them.
    vec3 g=vec3(abs(h.x),h.yz);
    float ring=.004*sin(g.y*95.);
    part[5]=into(into(cone(g,vec3(.17,.42,.03),vec3(.40,.60,-.03),.070,.055),cone(g,vec3(.40,.60,-.03),vec3(.49,.92,.02),.055,.033),.03),cone(g,vec3(.49,.92,.02),vec3(.34,1.34,.20),.033,.002),.03)*HOOD+ring;
  }else{
    // A halo that burst: splinters of black glass on a circle.
    vec3 g=h-vec3(0.,.30,-.34);
    float n=13.,at=atan(g.x,g.y)+uT*.22,c=floor(at/6.2832*n+.5),b=at-c*6.2832/n,far=length(g.xy),odd=mod(c,2.);
    vec3 o=vec3(sin(b)*far,cos(b)*far-(.80+.10*odd+.03*sin(uT*2.+c*2.4)+.10*uPower),g.z-.05*sin(c*4.1+uT*1.3));
    part[5]=(abs(o.x)/.055+abs(o.y-.03)/(.135+.10*odd)+abs(o.z)/.032-1.)*.021;
  }
  return min(min(min(part[0],part[1]),min(part[2],part[3])),min(min(part[4],part[5]),part[6]));
}
// The flame he is from the chest down: wide where the coat would be, then
// drawn out into tongues of their own length.
float tailAt(vec3 q){
  vec3 p=bent(swayed(q));
  float a=atan(p.x,p.z),k=clamp((1.90-p.y)/1.90,0.,1.4),run=uT*3.1,lobe=.55*sin(a*3.+uKind*2.+.8*sin(run*.31))+.45*sin(a*5.-run*.4+k*3.);
  float end=-.12+.42*lobe,r=mix(.17,.70,pow(min(k*1.35,1.),1.15))*(1.+.30*k*lobe+.10*k*sin(a*9.+p.y*7.+run*2.))*sqrt(smoothstep(end-.12,end+1.05,p.y));
  return max((length(p.xz*vec2(1.,1.10))-r)*.62,p.y-2.02);
}
`
const paint=depthSource+grit+figure+glyphGLSL+`
varying vec3 vAt,vEye;
varying float vDeep;
uniform vec4 uMouth[2],uFlash,uPlace;
uniform float uPixel;
uniform vec3 body,glow,body2,glow2;
const vec3 LOW=${vec(LOW)},HIGH=${vec(HIGH)},MOON=vec3(-.459,.788,.410);
// Out of its own space into that of the lake and back.
vec3 abroad(vec3 p){return vec3(uPlace.w>-9.?cos(uPlace.w)*p.x+sin(uPlace.w)*p.z:0.,p.y,-sin(uPlace.w)*p.x+cos(uPlace.w)*p.z);}
vec3 home(vec3 p){return vec3(cos(uPlace.w)*p.x-sin(uPlace.w)*p.z,p.y,sin(uPlace.w)*p.x+cos(uPlace.w)*p.z);}
// Its fire: white or violet inside, then ash, then black.
vec3 burns(float h){
  vec3 ash=uKind>.5?vec3(.040,.006,.095):vec3(.060,.064,.078),mid=uKind>.5?vec3(.36,.055,.98):vec3(.50,.53,.62),hot=uKind>.5?vec3(1.25,.78,1.95):vec3(1.55,1.56,1.62);
  vec3 c=mix(vec3(.0012),ash,smoothstep(.05,.30,h));
  c=mix(c,mid,smoothstep(.26,.58,h));
  return mix(c,hot,smoothstep(.55,1.05,h));
}
vec4 flameAt(vec3 p,float d,float tail,float ds){
  float low=smoothstep(2.05,1.25,p.y),wide=mix(.050,.24,low)*(.75+.5*uFire);
  // What it gathers in its hands is of the same fire.
  float hold=9.;
  for(int i=0;i<2;i++)if(uGlow[i]>.02){vec3 g=armed(p)-uHand[i]-uPalm[i]*.16;hold=min(hold,length(g*vec3(1.,.80,1.))-uGlow[i]);}
  float held1=smoothstep(.16,-.02,hold);
  low=max(low,held1);wide=mix(wide,.15,held1);
  float far=min(min(d,tail),hold);
  if(far>wide*1.25)return vec4(0.);
  // It streams down and a little away; its tongues are long along that way.
  const vec3 F=vec3(0.,-.94,-.34),G=vec3(0.,.34,-.94);
  float along=dot(p,F);
  vec3 q=vec3(p.x*2.5+.30*sin(along*2.6-uT*4.),dot(p,G)*2.5,along*.82-uT*1.9);
  vec4 a=grit(q+uKind*7.),b=grit(q*vec3(2.2,2.2,1.9)+(a.yzw-.5)*1.7-vec3(0.,0.,uT*1.3)),c=grit(q*vec3(4.6,4.6,3.1)+(b.yzw-.5)*1.6-vec3(0.,0.,uT*2.));
  float n=.44*a.x+.33*b.x+.23*c.x,left=n*1.75-.52-max(0.,far)/wide+.55*low*smoothstep(.0,-.30,far)-.30*smoothstep(.35,-.5,p.y);
  if(left<=0.)return vec4(0.);
  // Black tongues run between the bright ones.
  float ink=smoothstep(.44,.55,.62*b.y+.38*c.y+(uKind>.5?.035:.0)),vein=1.-abs(2.*c.z-1.);
  float h=(.20+1.20*left+.62*(vein-.5))*(1.-.94*ink*(1.-.6*held1))*(.50+.62*uFire)+.75*held1*smoothstep(.02,-.10,hold);
  float rho=smoothstep(0.,.16,left)*mix(4.2,13.,ink)*mix(.55,1.,low),cut=1.-exp(-rho*ds);
  return vec4(burns(h)*cut*mix(1.,.6,ink),cut*mix(.62,1.,ink));
}
// Follows right after map(p): the parts are still those of this place.
vec4 clothAt(vec3 p,vec3 v,float px){
  int id=0;float best=9.;
  for(int i=0;i<7;i++)if(part[i]<best){best=part[i];id=i;}
  // A loop no compiler can unroll holds the whole figure once, not four times: a visitor waits half as long.
  vec3 n=vec3(0.);
  for(int i=min(0,int(uKind));i<4;i++){vec3 e=vec3(i==0||i==3?1.:-1.,i>1?1.:-1.,i==1||i==3?1.:-1.);n+=e*map(p+e*max(.0016,px*.8));}
  n=normalize(n);
  float facing=dot(n,v);n*=facing<0.?-1.:1.;
  vec3 arm=armed(p);
  p=swayed(p);
  // Cloth that hangs: long folds from the shoulders and round the arms.
  vec4 a=grit(p*vec3(5.,2.2,5.)),b=grit(p*vec3(13.,6.,13.)+a.yzw),c=grit(p*46.);
  float fine=smoothstep(.030,.004,px);
  vec4 w=grit(vec3(atan(p.x,p.z)*4.6,p.y*1.15,length(p.xz)*2.)+vec3(0.,0.,uKind*3.));
  n=normalize(n+((w.yzw-.5)*.75+(a.yzw-.5)*.34+(b.yzw-.5)*.28+(c.yzw-.5)*.20*fine)*(id==5||id==6?.08:id==4?.35:1.));
  float nv=clamp(dot(n,v),0.,1.),rim=pow(max(0.,1.-nv),2.6),y=p.y,s=2.42-p.y,k=clamp((1.90-y)/1.90,0.,1.);
  // White wool, black wool; each has the other's colour as a lining.
  bool violet=uKind>.5;
  vec3 tone=violet?vec3(.017,.010,.030):vec3(.235,.240,.265),line=violet?vec3(.70,.22,1.75):vec3(1.35,1.36,1.42);
  float shine=.10,solid=1.,lit=0.,burn=0.,n1=.6*a.x+.4*b.x;
  vec3 q=bent(p);
  float ang=atan(q.x,q.z);
  if(id==0){
    // Panels: a black front with a hem of signs.
    float from=abs(ang)*length(q.xz),panel=smoothstep(.135,.127,from)*step(y,2.3);
    tone=mix(tone,violet?vec3(.060,.018,.105):vec3(.022,.023,.030),panel);
    lit=smoothstep(.010+px,.004,abs(from-.118));
    vec2 g=vec2(ang*length(q.xz),mod(y+uT*.10,.20)-.10)/.082;
    lit+=.9*smoothstep(.74,.86,signAt(g,(violet?24.:16.)+mod(floor((y+uT*.10)/.20),8.),vec2(px/.082,0.),vec2(0.,px/.082)))*step(from,.10);
    // The belt.
    float belt=smoothstep(.055,.050,abs(y-1.865));
    tone=mix(tone,vec3(.012),belt);lit+=.8*belt*smoothstep(.006+px,.002,abs(abs(y-1.865)-.043));
    burn=whole(y,n1);solid=burn;
  }else if(id==1){
    vec3 h=headed(vec3(p.x,p.y,p.z-uLean*max(0.,p.y-1.5)));
    float gape=gapeOf(h);
    vec3 m=q-vec3(0.,2.36,-.01);
    float am=atan(m.x,m.z),drop=.34+.10*cos(am*2.)+.055*abs(fract(am*1.2732+.5)-.5)*2.,hem=m.y+drop-.12;
    bool onHood=h.y>.0&&part[1]<.02&&length(h.xz)<.34&&h.y>-.02;
    lit=smoothstep(.012+px,.004,abs(gape-.022))+.5*smoothstep(.006+px,.002,abs(gape-.045));
    if(!onHood){
      lit+=smoothstep(.009+px,.003,abs(hem-.024))+smoothstep(.007+px,.002,abs(hem-.150));
      vec2 g=vec2(fract(am*3.1831)-.5,(hem-.087)/.10)*vec2(2.2,1.9);
      lit+=.9*smoothstep(.72,.86,signAt(g,(violet?24.:16.)+mod(floor(am*3.1831),8.),vec2(px*18.,0.),vec2(0.,px*18.)))*step(abs(hem-.087),.055);
      tone=mix(tone,violet?vec3(.055,.016,.095):vec3(.026,.027,.034),smoothstep(.155,.148,hem));
    }
    tone*=mix(1.,.10,smoothstep(.06,-.02,gape)*step(.0,h.z));
  }else if(id==2){
    tone=facing>0.==(v.z<0.)?tone:tone*.5;
    if(violet)tone=mix(tone,vec3(.085,.018,.16),.35);else tone=mix(tone,vec3(.030,.031,.040),smoothstep(.05,.75,s));
    burn=smoothstep(-.05,.36,1.02-s+.95*(n1-.5));solid=burn;
    float edge=.40+.36*s-abs(p.x);
    lit=.8*smoothstep(.010+px,.003,abs(edge-.03))*smoothstep(1.5,.6,s);
  }else if(id==3){
    float under=min(length(arm-uHand[0]),length(arm-uHand[1]));
    burn=smoothstep(-.02,.30,.52-under+.60*(n1-.5)+.6*step(max(uHand[0].y,uHand[1].y)-.0,p.y));
    burn=max(burn,smoothstep(.55,.75,under));
    solid=mix(.35,1.,burn);
    lit=smoothstep(.012+px,.004,abs(under-.155))+.5*smoothstep(.008+px,.002,abs(under-.200));
  }else if(id==4){
    // Claws: black bone with light in its cracks, or pale bone.
    tone=violet?vec3(.30,.24,.42):vec3(.016,.017,.022);shine=.45;
    lit=.9*smoothstep(.10,.02,abs(b.x-.5))*(violet?.25:.9)*(.5+uPower);
  }else if(id==5){
    tone=violet?vec3(.022,.016,.034):vec3(.012,.013,.018);shine=.8;
    lit=violet?.55*smoothstep(.07,.01,abs(a.x-.5))*(.4+uPower):.10+.5*rim;
  }else{
    // Black glass, a little of the light of its fire in it.
    tone=violet?vec3(.012,.007,.022):vec3(.010,.011,.014);shine=.62;
  }
  float pw=mix(9.,110.,shine*shine),deep=id==0?.55+.45*smoothstep(-.7,.6,foldAt(ang,k)):.42+.62*smoothstep(.25,.75,.65*w.x+.35*a.x);
  vec3 sky=mix(vec3(.05,.055,.065),vec3(.26,.32,.42),.5+.5*abroad(n).y);
  vec3 moon=home(MOON),col=tone*deep*(vec3(.74,.84,1.)*1.55*max(0.,.12+.88*dot(n,moon))+sky*1.2);
  col+=vec3(.6,.72,1.)*pow(max(0.,dot(n,normalize(moon+v))),pw)*(pw+8.)*.012*(.05+.5*shine);
  vec3 P=abroad(p*uPlace.y)+vec3(uPlace.x,0.,uPlace.z);
  for(int i=0;i<3;i++){
    vec4 lamp=i<2?uMouth[i]:uFlash;
    vec3 l=lamp.xyz-P;float l2=dot(l,l)+.5,p1=lamp.w/(1.+l2/(i<2?60.:240.));p1=1.7*p1/(1.7+p1);l=home(l/sqrt(l2));
    vec3 hue=i==0?mix(body,glow,.4):i==1?mix(body2,glow2,.45):lamp.x<-6.?mix(vec3(1.),glow,.6):lamp.x>6.?mix(vec3(1.),glow2,.6):vec3(1.);
    // Light also comes through the cloth.
    col+=hue*p1*(tone*deep*(1.1*max(0.,dot(n,l))+.30*max(0.,-dot(n,l)))+pow(max(0.,dot(n,normalize(l+v))),pw*.5)*(pw+8.)*.006*(.06+shine)+.30*rim*max(0.,dot(-v,l)+.25)*(id==6?.5:1.));
  }
  // Its own fire lights it from below and glows through where it is thin.
  vec3 own=violet?vec3(.42,.09,1.05):vec3(.62,.64,.72);
  col+=own*(.10+.55*uFire)*(tone*2.6+.035)*smoothstep(2.3,.7,y)*(.45+.55*max(0.,-n.y+.4))*(id==6?0.:1.);
  col+=own*rim*(id==6?.30:id==5?.10:.24)*(.6+.8*uPower);
  col+=line*lit*(.30+1.05*uPower);
  if(burn>0.||id==0||id==2||id==3){
    // Where it burns: a black border, before it a thread of light.
    float edge=(1.-burn)*step(.001,burn);
    col*=1.-.94*smoothstep(.04,.45,edge);
    col+=line*(.9+uFire)*smoothstep(.42,.62,edge)*smoothstep(1.,.80,edge)*1.5;
  }
  // A ghost: seen along its surface it is thick, straight on one sees through.
  float ghost=id==6?1.:id>=4?.97:mix(mix(.90,.985,smoothstep(1.7,2.5,y)),1.,rim);
  return vec4(col,clamp(solid*ghost,0.,1.));
}
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  vec3 a=(LOW-vEye)/d,b=(HIGH-vEye)/d,lo=min(a,b),hi=max(a,b);
  float t=max(max(lo.x,max(lo.y,lo.z)),.05),to=min(hi.x,min(hi.y,hi.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=t)discard;
  vec3 light=vec3(0.);float veil=1.,grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  vec3 mid=headed(vec3(0.));
  t+=grain*.05;
  for(int i=0;i<STEPS;i++){
    if(t>to||veil<.02)break;
    vec3 p=vEye+d*t;
    float m=map(p),tail=tailAt(p),px=t*uPixel;
    for(int j=0;j<2;j++)if(uGlow[j]>.02)tail=min(tail,length(armed(p)-uHand[j]-uPalm[j]*.16)-uGlow[j]-.05);
    float ds=clamp(min(m,max(tail,.09))*.90,.010+px*.5,.34);
    if(m<.0025+px*.6){
      vec4 c=clothAt(p,-d,px);
      light+=veil*c.a*c.rgb;veil*=1.-c.a;
      // Through the cloth and on.
      ds=.055;
    }
    ds=min(ds,max(.075,min(m,tail)*.9));
    vec4 f=flameAt(p,m,tail,ds);
    light+=veil*f.rgb;veil*=1.-f.a;
    t+=ds;
  }
  // The eyes: two slits that burn, a glow round them, a trail to the side.
  float seen=smoothstep(0.,.25,dot(normalize(home(abroad(vec3(0.,0.,1.)))),-d)+.35);
  for(int i=0;i<2;i++){
    float e=i==0?-1.:1.,ca=cos(uHead.x),sa=sin(uHead.x),cb=cos(uHead.y),sb=sin(uHead.y);
    vec3 o=vec3(e*.078,.212,.232)*HOOD;
    o.yz=vec2(cb*o.y+sb*o.z,-sb*o.y+cb*o.z);o.xz=vec2(ca*o.x-sa*o.z,sa*o.x+ca*o.z);
    o+=vec3(0.,2.56,0.);o.x+=uSway*(o.y-1.2);o.z+=uLean*(o.y-1.5);
    vec3 r=o-vEye;float l=dot(r,d);
    if(l<0.||l>to+.2)continue;
    vec3 x=normalize(cross(vec3(0.,1.,0.),d)),u=cross(d,x),g=vEye+d*l-o;
    vec2 q=vec2(dot(g,x),dot(g,u));
    float turn=e*sign(dot(x,vec3(1.,0.,0.)))*.38;
    q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*q;
    q/=1.5;float slit=length(q*vec2(1.,2.7)),flick=.85+.15*sin(uT*23.+e);
    vec3 hue=uKind>.5?vec3(.62,.16,1.7):vec3(1.05,1.06,1.15);
    light+=seen*flick*(.55+.6*uPower)*(hue*(1.1*exp(-slit*slit*900.)+.16*exp(-slit*17.))+vec3(2.4)*smoothstep(.040,.022,slit));
  }
  float cover=1.-veil;
  if(cover<.004&&dot(light,vec3(1.))<.004)discard;
  gl_FragColor=vec4(light,cover);
}`
export function phantom(group,{kind,uniforms,detail,signs=undefined,size=1.1}){
  const depth={value:null},projection={value:new Vector4()},soft={value:0}
  const own={uPower:{value:0},uFire:{value:1},uLean:{value:0},uSway:{value:0},uStream:{value:.5},uKind:{value:kind},uGrip:{value:[1,1]},uGlow:{value:[0,0]},...Object.fromEntries(['uHand','uElbow','uPalm','uCuff'].map(k=>[k,{value:[new Vector3(),new Vector3()]}])),uWind:{value:new Vector3()},uHead:{value:new Vector2()},uPlace:{value:new Vector4()},uPixel:{value:.001}}
  const material=fxMaterial({vertex,fragment:paint,side:BackSide,transparent:true,depthWrite:false,premultipliedAlpha:true,defines:{STEPS:detail.pick(72,46,28)},
    uniforms:{...uniforms,...own,uSigns:{value:signs},uGrit:{value:gritTile()},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(new BoxGeometry(...HIGH.map((v,i)=>v-LOW[i])).translate(...HIGH.map((v,i)=>(v+LOW[i])/2) as [number,number,number]),material)
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=!soft.value
    own.uPixel.value=2/(camera.projectionMatrix.elements[5]*Math.max(1,renderer.getContext().drawingBufferHeight))
  }
  mesh.name=kind?'Mage of black and violet flame':'Mage of black and white flame';mesh.frustumCulled=false;mesh.renderOrder=2.6
  mesh.scale.setScalar(size)
  group.add(mesh)
  // pose: what gesture.js gives, {at:[x,y,z],yaw,stream,power,fire,glow:[right,left]}
  return pose=>{
    const {at,yaw,lean,sway,stream,wind,hands,elbows,palms,cuffs,grip,head,power,fire,glow}=pose
    mesh.position.fromArray(at);mesh.rotation.y=yaw
    own.uPlace.value.set(at[0],size,at[2],yaw);own.uLean.value=lean;own.uStream.value=stream;own.uSway.value=sway;own.uGrip.value=grip;own.uGlow.value=glow;own.uPower.value=power;own.uFire.value=fire
    own.uWind.value.fromArray(wind);own.uHead.value.fromArray(head);for(const [name,list] of [['uHand',hands],['uElbow',elbows],['uPalm',palms],['uCuff',cuffs]])list.forEach((h,i)=>own[name].value[i].fromArray(h))
  }
}
