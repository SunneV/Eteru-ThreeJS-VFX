// Watercolour shading of the grove. Paint is mixed in display values, the way
// the originals were painted, and turned into light on the last line. That
// keeps their colours under any tone curve and in the linear film target.
import {canopy,surface} from './light.js'

export const TOUCHES=6

const palette='uniform vec3 shade,body,light,glow,moss;'
export const inked=`
  vec3 inked(vec3 c){c=max(c,vec3(0.));return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}`
const pigment=`${inked}
  // The strokes were painted over a dark stage in display values. A linear
  // target mixes light instead, so it needs a coverage that ends up the same.
  vec4 wash(vec3 c,float a){
    if(linearToOutputTexel(vec4(.25)).x>.3)return vec4(inked(c),a);
    const vec3 luma=vec3(.2126,.7152,.0722);
    float ink=max(dot(c,luma),.24),paper=.14;
    float cover=(inked(vec3(mix(paper,ink,a))).x-inked(vec3(paper)).x)/(inked(vec3(ink)).x-inked(vec3(paper)).x);
    return vec4(inked(c),clamp(cover,0.,1.));
  }`
export const breeze=`
  #define TOUCHES ${TOUCHES}
  uniform float time,wind,stem,crown,droop,flutter,height,reach,gate,stump;
  uniform vec3 seen;
  uniform vec2 heading;
  uniform vec4 touch[TOUCHES],shove[TOUCHES];
  const float BEAT=.62831853;
  vec2 downwind(float ahead,float side){return heading*ahead+vec2(-heading.y,heading.x)*side;}
  // Soft bodies that lean on the plant: a push along their way, and outwards.
  vec3 pressed(vec3 p){
    vec3 move=vec3(0.);
    for(int i=0;i<TOUCHES;i++){
      vec3 d=p-touch[i].xyz;
      float r=dot(d,d)/max(touch[i].w*touch[i].w,1e-6);
      if(r>=1.)continue;
      move+=(1.-r)*(1.-r)*(shove[i].xyz+d/(length(d)+.15)*shove[i].w);
    }
    return move;
  }`

export const foliageVertex=`
  attribute vec4 cardX,cardY,cardAt,cardFace;
  uniform vec4 sway[9],beat[9],lift[9],rule[9];
  uniform float ripple;
  uniform vec4 cells[3];
  varying vec2 cloth,patch_;
  varying vec3 normal_,world,rest;
  varying vec4 card;
  #ifdef NATURAL
  varying vec2 air_;
  uniform vec3 sun;
  ${canopy}
  #endif
  ${breeze}
  void main(){
    int k=int(cardFace.w+.5);
    vec4 s=sway[k],b=beat[k],l=lift[k],r=rule[k];
    vec2 c=position.xy;
    // An open crown: cards near the hidden body fold first, then the rest.
    float open=0.;
    if(gate>0.&&cardAt.y>stump)
      open=smoothstep(0.,.34,gate*1.34-(clamp((distance(cardAt.xyz,seen)-height*.22)/(height*.72),0.,1.)*.72+fract(cardY.w*1.618)*.28));
    vec3 p=cardAt.xyz+(cardX.xyz*c.x+cardY.xyz*c.y)*(1.-open)+vec3(cardFace.x,.35,cardFace.z)*open*.30;
    vec4 cell=cells[k==4?2:k>6?1:0];
    cloth=cell.xy+(c+.5)*cell.zw;
    patch_=c+.5;
    normal_=cardFace.xyz;
    card=vec4(cardX.w,cardY.w,cardAt.w,cardFace.w);
    rest=p;
    #ifdef NATURAL
    air_=vec2(exp(-leavesAlong(cardAt.xyz+cardFace.xyz*.12,sun)*1.9),.14+.86*exp(-leavesAlong(cardAt.xyz+cardFace.xyz*.12,vec3(0.,1.,0.))*1.15));
    #endif
    float h=clamp(p.y/height,0.,1.),x=dot(p.xz,heading),phase=cardY.w;
    float far=reach>0.?clamp(length(p.xz)/reach,0.,1.):0.;
    float bend=h*h*mix(crown,stem,r.w)*wind;
    bend*=1.+ripple*sin(time*BEAT*3.-clamp((x+2.4)/4.8,0.,1.)*2.5);
    float edge=length(c)*2.;
    float tip=r.y<.5?1.:r.y<1.5?edge:patch_.y*patch_.y;
    float ahead=bend*s.x+sin(time*BEAT*b.y+phase*b.z+x*b.w)*b.x*(r.x+flutter)*tip*mix(1.,.35+.65*h,r.z)
      +sin(time*BEAT*3.+phase+p.y*.8)*l.w*edge;
    float side=bend*s.z+cos(time*BEAT*7.+phase*2.)*l.z*flutter*tip;
    vec3 push=pressed(cardAt.xyz)*(.45+.55*h);
    p.y-=abs(bend)*h*s.y+far*far*h*droop*wind*s.w-cos(time*BEAT*l.y+phase)*l.x*flutter*tip;
    p.xz+=downwind(ahead,side);
    p+=push*(.86+.28*edge*sin(phase*7.));
    vec4 at=modelMatrix*vec4(p,1.);
    world=at.xyz;
    gl_Position=open>=1.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*at;
  }`

const foliageHead=`
  uniform sampler2D sheet;
  uniform vec3 sun;
  uniform float time,grain,shine;
  uniform vec2 form;
  ${palette}
  varying vec2 cloth,patch_;
  varying vec3 normal_,world,rest;
  varying vec4 card;
  ${pigment}
  #ifdef NATURAL
  varying vec2 air_;
  uniform float natural;
  ${surface}
  #endif`

// Trees: a deep inner crown, outer leaf clouds, sunlit sprigs and a fringe.
export const treePaint=`
  vec3 paint(vec4 tex,vec3 N,vec3 V){
    float lit=dot(N,sun),facing=1.-abs(dot(N,V)),dark=step(card.x,-.2);
    vec3 c;
    if(card.w<1.5){
      float tone=clamp(lit*.36+.34+card.x*.85+(tex.r-.75)*.45+card.z*.10,0.,1.);
      c=mix(shade*vec3(.88,.96,1.05),body*.90,smoothstep(.10,.65,tone));
      c=mix(c,light*.85,smoothstep(.68,.96,tone));
      return c+vec3(.04,.09,.085)*pow(facing,1.6)*dark;
    }
    if(card.w<2.5){
      #ifdef PAPER_LEAF
      float paper=(tex.g-.5)*.14*grain;
      #else
      float paper=(noise(rest.xy*11.)*.65+noise(rest.xy*26.)*.35-.5)*.12*grain;
      #endif
      float sunny=lit*.42+form.x+card.x+clamp(N.y,-1.,1.)*form.y;
      float tone=clamp(sunny+(tex.r-.72)*.56+card.z*.13+paper,0.,1.);
      c=mix(shade*vec3(.92,1.,1.08),body,smoothstep(.08,.54,tone));
      c=mix(c,light*vec3(1.02,1.01,.95),smoothstep(.58,.92,tone));
      c+=light*pow(facing,2.)*smoothstep(.52,.96,sunny)*(.13+.13*shine);
      c+=vec3(.055,.115,.105)*pow(facing,1.6)*dark;
      float rim=smoothstep(.44,.55,tex.a)*(1.-smoothstep(.55,.78,tex.a));
      return mix(c,c*vec3(.78,.85,.81),rim*.34*grain);
    }
    if(card.w<3.5){
      float shimmer=.5+.5*sin(time*.62831853*4.+card.y);
      return mix(light,glow,.20+.26*shine*(.65+.35*shimmer))*(.92+tex.r*.15);
    }
    float tone=lit*.44+.48+card.x;
    if(card.w>7.5){
      vec3 young=mix(body,moss,.55);
      c=mix(young*.72,mix(young,light,.35),smoothstep(.22,.85,tone));
    }else{
      c=mix(shade,body,smoothstep(.10,.52,tone));
      c=mix(c,light,smoothstep(.54,.88,tone));
    }
    return c*(.86+tex.r*.20);
  }
  float cut(){return card.w<1.5?.42:card.w<2.5?.44:card.w<3.5?.48:.38;}`

// Shrub: a shadowed skirt, mounds with a height gradient, buds, moss and the
// dark pockets between the mounds.
export const shrubPaint=`
  vec3 paint(vec4 tex,vec3 N,vec3 V){
    float lit=dot(N,sun),facing=1.-abs(dot(N,V));
    vec3 c;
    if(card.w<.5){
      float tone=clamp(clamp(lit*.30+.16+card.x*.5,.10,.65)+(tex.r-.68)*.50+card.z*.08,.04,.82);
      c=mix(shade*vec3(.84,.96,1.10),body*.88,smoothstep(.08,.68,tone));
      return c+vec3(.036,.085,.084)*(smoothstep(.58,.94,tex.r)*.5+pow(facing,1.7)*.55);
    }
    if(card.w<1.5){
      float tone=clamp(clamp(lit*.34+.26+card.x*.75,.12,1.)+(tex.r-.68)*.52+card.z*.10,.04,1.);
      c=mix(shade*vec3(.84,.95,1.08),body*.86,smoothstep(.08,.66,tone));
      c=mix(c,light*.80,smoothstep(.72,.98,tone));
      return c+vec3(.032,.075,.078)*smoothstep(.62,.96,tex.r);
    }
    if(card.w<2.5){
      #ifdef PAPER_LEAF
      float paper=(tex.g-.5)*.13*grain;
      #else
      float paper=(noise(rest.xy*13.5)-.5)*.13*grain;
      #endif
      float sunny=lit*.46+.34+card.x+clamp(N.y,-1.,1.)*.28+mix(-.18,.14,smoothstep(.28,1.98,rest.y));
      float base=clamp(sunny,.14,1.);
      float tone=clamp(base+(tex.r-.68)*.56+card.z*.12+paper,.04,1.);
      c=mix(shade*vec3(.88,1.,1.12),body,smoothstep(.08,.54,tone));
      c=mix(c,light*vec3(1.03,1.01,.94),smoothstep(.62,.94,tone));
      c+=light*pow(facing,2.)*smoothstep(.56,.96,sunny)*(.12+.12*shine);
      c+=vec3(.042,.098,.096)*(smoothstep(.56,.94,tex.r)*.55+pow(facing,1.7)*.65)*(1.-smoothstep(.12,.46,base));
      float rim=smoothstep(.44,.55,tex.a)*(1.-smoothstep(.55,.78,tex.a));
      return mix(c,c*vec3(.76,.84,.80),rim*.38*grain);
    }
    if(card.w<3.5){
      float shimmer=.5+.5*sin(time*.62831853*4.+card.y);
      return mix(light,glow,.22+.28*shine*(.65+.35*shimmer))*(.92+tex.r*.15);
    }
    if(card.w<4.5){
      float tone=lit*.46+.40+card.x*.7;
      c=mix(mix(shade,body,smoothstep(.08,.52,tone)),light,smoothstep(.56,.88,tone));
      return mix(c,mix(light,glow,.32),smoothstep(.50,.92,patch_.y)*.36)*(.88+tex.r*.18);
    }
    if(card.w<5.5)return mix(shade*1.05,mix(body,moss,.55+.30*card.z),smoothstep(.28,.90,tex.r));
    if(card.w<6.5)return mix(shade*vec3(.80,.94,1.10),body*.72,smoothstep(.45,.96,tex.r));
    float tone=lit*.46+.38+card.x;
    return mix(mix(shade,body,smoothstep(.08,.54,tone)),light,smoothstep(.60,.90,tone))*(.86+tex.r*.20);
  }
  float cut(){return card.w>6.5?.38:card.w>2.5&&card.w<3.5?.48:.43;}`

export const foliageFragment=shrub=>`${foliageHead}
  ${shrub?shrubPaint:treePaint}
  void main(){
    vec4 tex=texture2D(sheet,cloth);
    if(tex.a<cut())discard;
    vec3 N=normalize(normal_),V=normalize(cameraPosition-world),c=paint(tex,N,V);
    #ifdef NATURAL
    // Leaves break the smooth normal of the lobe; young tips are brighter.
    vec3 leafy=normalize(N+(vec3(tex.r,tex.g,fract(card.y))-vec3(.72,.5,.5))*.55);
    vec3 albedo=inked(mix(mix(body,light,.30+.25*card.z*.5),light,step(2.5,card.w)*step(card.w,4.5)*.6))*(.55+.75*tex.r);
    c=mix(c,natural_(albedo,leafy,V,sun,air_.x,air_.y*(.45+.55*tex.r),.46,1.),natural);
    #endif
    gl_FragColor=vec4(inked(c),1.);
  }`

export const woodVertex=`
  attribute vec3 limb;
  uniform vec4 swayStem,swayTwig;
  uniform float follow,turn;
  varying vec3 normal_,world,rest,branch;
  varying vec2 wrap;
  varying float saw;
  #ifdef NATURAL
  varying vec2 air_;
  uniform vec3 sun;
  ${canopy}
  #endif
  ${breeze}
  void main(){
    wrap=uv;
    branch=limb;
    rest=position;
    saw=mix(height*1.2,stump,gate*(2.-gate));
    #ifdef NATURAL
    air_=vec2(exp(-leavesAlong(position+normal*.03,sun)*1.05),.30+.70*exp(-leavesAlong(position+normal*.03,vec3(0.,1.,0.))*.55));
    #endif
    vec3 p=position;
    float h=clamp(p.y/height,0.,1.),far=reach>0.?clamp(length(p.xz)/reach,0.,1.):0.;
    float twig=step(9.5,limb.y),t=clamp(limb.x,0.,1.),late=mix(1.,t,follow);
    float bend=h*h*wind*mix(stem*swayStem.x,mix(stem*swayStem.x,crown*swayTwig.x,late),twig);
    vec4 s=mix(swayStem/swayStem.x,swayTwig/swayTwig.x,twig);
    float sag=mix(swayStem.w,mix(swayStem.w,swayTwig.w,t),twig);
    p.y-=abs(bend)*h*s.y+far*far*h*droop*wind*sag;
    p.xz+=downwind(bend,bend*s.z);
    p+=pressed(position)*(.45+.55*h)*(1.-smoothstep(.012,.13,limb.z));
    vec3 n=normal;
    n.xz-=heading*h*stem*wind*turn*(1.-twig);
    normal_=normalize(mat3(modelMatrix)*n);
    vec4 at=modelMatrix*vec4(p,1.);
    world=at.xyz;
    gl_Position=projectionMatrix*viewMatrix*at;
  }`

// Bark of a trunk or a bough: dry columns, a pale collar over the roots and a
// painted shadow side. `base` and `white` are its flat colour and the collar.
export const barkPaint=`
  // Noise that closes around the limb: the columns wrap with the bark.
  float ring(vec2 p,float period){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    float a=mod(i.x,period),b=mod(i.x+1.,period);
    return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);
  }
  vec3 paintBark(vec3 N,vec3 V,float lit,out vec3 base,out float white,out float paper){
    float around=wrap.x*6.2831853;
    #ifdef SOFT_BARK
    vec2 seamless=vec2(cos(around),sin(around));
    paper=noise(rest.xy*5.5+rest.zy*5.5)*.62+noise(rest.xz*8.+vec2(0.,rest.y*12.))*.38;
    float dry=noise(seamless*2.4+vec2(0.,rest.y*1.8));
    vec3 wood=bark*(.90+noise(seamless*6.5+vec2(0.,rest.y*1.4))*.20);
    vec3 tint=vec3(.95,.96,.94);
    #else
    paper=noise(rest.xy*6.5+rest.zy*4.5)*.65+noise(rest.xy*15.)*.35;
    float dry=ring(vec2(wrap.x*28.,rest.y*2.4),28.)*.65+ring(vec2(wrap.x*54.,rest.y*5.2),54.)*.35;
    vec3 wood=bark,tint=vec3(.96,.97,.95);
    #endif
    float line=collar.x+(dry-.5)*collar.z+sin(around-.75)*collar.w;
    white=(1.-step(.5,branch.y))*(1.-smoothstep(line-collar.y,line+collar.y,rest.y));
    base=mix(wood,pale*tint,white);
    float band=smoothstep(-.22,.28,lit+(paper-.5)*.20*grain),high=smoothstep(.48,.78,lit+(paper-.5)*.14);
    vec3 c=base*mix(mix(vec3(.40,.48,.46),vec3(.48,.55,.54),white),mix(vec3(1.06,1.05,1.),vec3(1.02,1.01,.98),white),band);
    c+=base*high*.11;
    #ifdef SOFT_BARK
    c*=mix(.84,1.,smoothstep(0.,.24,rest.y));
    #endif
    c*=1.-top.z*smoothstep(top.x,top.y,rest.y);
    float edge=1.-clamp(dot(N,V),0.,1.);
    c=mix(c,c*vec3(.48,.56,.53),clamp(smoothstep(.55,.92,edge)*.38*grain,0.,.72));
    return c*(1.+(paper-.5)*.15*grain);
  }`
export const woodFragment=`
  uniform vec3 sun,bark,pale;
  uniform float grain;
  uniform vec4 collar;
  uniform vec3 top,heart;
  uniform float gate;
  varying float saw;
  varying vec3 normal_,world,rest,branch;
  varying vec2 wrap;
  ${pigment}
  #ifdef NATURAL
  varying vec2 air_;
  uniform float natural;
  ${surface}
  #endif
  ${barkPaint}
  void main(){
    if(gate>0.&&rest.y>saw)discard;
    vec3 N=normalize(normal_),V=normalize(cameraPosition-world);
    if(!gl_FrontFacing){
      if(gate<=0.)discard;
      // Inside of a sawn limb. Follow the view to the plane of the cut and
      // paint the end grain there.
      float lift=world.y+(saw-rest.y),t=(lift-cameraPosition.y)/(world.y-cameraPosition.y);
      vec3 cut=cameraPosition+(world-cameraPosition)*t;
      float r=length(cut.xz-heart.xy)/max(heart.z,1e-3);
      float rings=.5+.5*sin(r*30.+noise(cut.xz*9.)*2.6);
      vec3 grain_=mix(pale*vec3(.98,.86,.66),pale*vec3(.80,.62,.42),rings*.55*step(branch.y,.5));
      grain_=mix(grain_,bark*1.6,smoothstep(.84,1.02,r)*step(branch.y,.5));
      gl_FragColor=vec4(inked(grain_*(.86+.2*noise(cut.xz*40.))),1.);
      return;
    }
    float lit=dot(N,sun);
    if(branch.y>9.5){
      vec3 c=bark*mix(.42,.78,smoothstep(.2,.85,lit*.5+.5));
      #ifdef NATURAL
      c=mix(c,natural_(inked(bark*1.7+.04),N,V,sun,air_.x,air_.y,.72,0.),natural);
      #endif
      gl_FragColor=vec4(inked(c),1.);
    }else{
      vec3 base;
      float white,paper;
      vec3 c=paintBark(N,V,lit,base,white,paper);
      #ifdef NATURAL
      c=mix(c,natural_(inked(base*mix(1.7,.82,white)+.03)*(.7+.6*paper),N,V,sun,air_.x,air_.y,.78,0.),natural);
      #endif
      gl_FragColor=vec4(inked(c),1.);
    }
  }`

// Falling leaves, slivers, pigment wisps, dew streaks and light motes. The
// kinds share one instanced patch and one draw call.
export const driftVertex=`
  attribute vec4 origin,flight;
  uniform float time,wind,gust,density,shine,curled,moteSize,gate,stump;
  uniform vec2 heading,size[5];
  uniform vec4 cells[2],leaf[4],sliver[4],fade,wispWay,moteWay;
  uniform vec2 dewWay;
  varying vec2 cloth,patch_;
  varying vec4 mote;
  const float BEAT=.62831853,PI=3.14159265;
  vec3 downwind(vec3 v){return vec3(heading.x*v.x-heading.y*v.z,v.y,heading.y*v.x+heading.x*v.z);}
  mat3 tumble(vec3 r){
    vec3 c=cos(r),s=sin(r);
    return mat3(c.y*c.z,-c.y*s.z,s.y,
      s.x*s.y*c.z+c.x*s.z,-s.x*s.y*s.z+c.x*c.z,-s.x*c.y,
      -c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z+s.x*c.z,c.x*c.y);
  }
  void main(){
    float kind=origin.w,seed=flight.z;
    patch_=uv;
    cloth=uv;
    mote=vec4(0.,seed,0.,kind);
    gl_Position=vec4(2.,2.,2.,1.);
    int k=int(kind+.5);
    vec2 c=(uv-.5)*size[k]*flight.w;
    if(k==4){
      float w=time*BEAT*flight.y+flight.x;
      vec3 p=origin.xyz+vec3(0.,cos(w)*moteWay.y,0.)
        +downwind(vec3(sin(w)*moteWay.x+gust*moteWay.w*wind*seed,0.,sin(time*BEAT*flight.y+flight.x*1.3)*moteWay.z));
      mote.x=(.38+.62*(.5+.5*sin(time*BEAT*3.+flight.x)))*(.32+.68*shine)*(1.-gate*step(stump,p.y));
      vec4 at=modelViewMatrix*vec4(p,1.);
      at.xy+=(uv-.5)*moteSize*(19.+22.*seed)*(.68+.52*shine);
      gl_Position=projectionMatrix*at;
      return;
    }
    float age=mod(time-flight.x+10.,10.)/flight.y;
    if(age>1.||(k<2&&seed>density))return;
    if(k<2){
      bool micro=k==1;
      vec4 a=micro?sliver[0]:leaf[0];
      float drive=(a.x+a.y*seed)*(a.z+a.w*wind);
      vec3 way,turn;
      vec2 floor_;
      float fresh,old;
      if(micro){
        vec4 b=sliver[1],f=sliver[2];
        way=vec3(drive*pow(age,.78)+sin(age*f.x+seed*f.y)*b.x,
          sin(min(age,1.)*PI)*sliver[3].z-b.y*age*age+sin(age*6.+seed*7.)*b.z,
          cos(age*f.z+seed*f.w)*b.w*age);
        turn=vec3(age*6.5+seed*6.28,age*5.2+seed*4.1,age*8.+seed*3.3);
        floor_=sliver[3].xy;fresh=.12;old=.72;
      }else{
        vec4 b=leaf[1],f=leaf[2],s=leaf[3];
        float glide=b.x+seed*2.5;
        float loft=f.w*sin(min(age*3.2,PI))*(.40+.26*seed)*clamp(wind,.3,1.5);
        way=vec3(drive*pow(age,b.y)+sin(age*glide+seed*12.)*b.z*age,
          loft-(f.x*age+f.y*age*age)*(.85+.3*seed)+sin(age*glide*1.5+seed*6.)*f.z,
          cos(age*glide*.9+seed*9.)*s.x*age+(seed-s.y)*s.z*age);
        turn=vec3(age*(3.8+seed*3.)+seed*6.28,age*(2.8+seed*2.)+sin(age*glide)*.85,sin(age*glide+seed*4.)*1.15);
        floor_=fade.xy;fresh=.08;old=b.w;
      }
      vec3 p=origin.xyz+downwind(way);
      mat3 R=tumble(turn);
      bool bowl=!micro||curled>.5;
      vec3 n=normalize(R*(bowl?normal:vec3(0.,0.,1.)));
      mote.x=smoothstep(0.,fresh,age)*(1.-smoothstep(old,1.,age))*smoothstep(floor_.x,floor_.y,p.y)*(1.-gate*smoothstep(stump,stump+.6,p.y));
      mote.z=bowl?abs(n.y)*.65+(n.x*.5+.5)*.35:abs(n.y);
      cloth=cells[0].xy+uv*cells[0].zw;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p+R*(bowl?position*flight.w:vec3(c,0.)),1.);
      return;
    }
    if(k==2){
      mote.x=sin(age*PI)*.34*clamp(wind,.25,1.5)*(1.-gate);
      vec3 p=origin.xyz+downwind(vec3(age*wispWay.x*wind,age*wispWay.y-age*age*wispWay.z,0.));
      float a=-.18+(seed-.5)*.24,s=sin(a),co=cos(a);
      vec4 at=modelViewMatrix*vec4(p,1.);
      at.xy+=vec2(c.x*co-c.y*s,c.x*s+c.y*co)*(.62+age*wispWay.w);
      cloth=cells[1].xy+uv*cells[1].zw;
      gl_Position=projectionMatrix*at;
      return;
    }
    vec3 p=origin.xyz+downwind(vec3(dewWay.x*age*wind,-dewWay.y*age*age,0.));
    mote.x=smoothstep(0.,.14,age)*(1.-smoothstep(.70,1.,age))*smoothstep(fade.z,fade.w,p.y)*(1.-gate);
    vec2 way=(modelViewMatrix*vec4(downwind(vec3(dewWay.x*wind,-2.*dewWay.y*max(age,.08),0.)),0.)).xy;
    vec2 up=length(way)>1e-4?-normalize(way):vec2(0.,1.);
    vec4 at=modelViewMatrix*vec4(p,1.);
    at.xy+=vec2(up.y,-up.x)*c.x+up*c.y;
    gl_Position=projectionMatrix*at;
  }`

export const driftFragment=`
  uniform sampler2D sheet;
  ${palette}
  varying vec2 cloth,patch_;
  varying vec4 mote;
  ${pigment}
  void main(){
    float a=mote.x,seed=mote.y,facing=mote.z;
    if(a<=.008)discard;
    vec3 c;
    if(mote.w>3.5){
      float d=length(patch_-.5)*2.;
      if(d>1.)discard;
      float core=exp(-d*d*7.5);
      c=mix(glow,vec3(1.,1.,.92),core*.58);
      a=clamp((core+exp(-d*d*2.1)*.48)*a*.85,0.,.92);
    }else if(mote.w>2.5){
      float x=(patch_.x-.5)*2.;
      #ifdef SHRUB
      float drop=exp(-(x*x*5.2+pow((patch_.y-.24)*3.5,2.)))+exp(-(x*x*8.+pow((patch_.y-.54)*1.8,2.)))*.52;
      c=mix(vec3(.86,1.,.94),glow,.30);
      a=clamp(drop*a*.74,0.,.84);
      #else
      float drop=exp(-(x*x*6.+pow((patch_.y-.24)*3.8,2.)))+exp(-(x*x*9.+pow((patch_.y-.52)*1.9,2.)))*.45;
      c=mix(vec3(.80,.98,.92),glow,.35);
      a=min(1.,drop*a*.68);
      #endif
    }else{
      vec4 tex=texture2D(sheet,cloth);
      if(mote.w>1.5){
        c=mix(light,glow,.42+.22*seed);
        a*=tex.a;
      }else{
        if(tex.a<.26)discard;
        if(mote.w>.5){
          c=mix(body,light,clamp(seed*.55+facing*.55,0.,1.))*(.88+tex.r*.2);
          a*=tex.a*.90;
        }else{
          c=mix(body,light,smoothstep(.14,.74,seed*.45+facing*.65));
          c=mix(shade*1.18,c,.42+.58*facing);
          c=mix(c,glow,pow(facing,2.6)*.28)*(.88+tex.r*.24);
          a*=tex.a;
        }
      }
    }
    if(a<.008)discard;
    gl_FragColor=wash(c,a);
  }`

export const airVertex=`
  attribute vec2 part;
  uniform float time,ripple;
  uniform vec2 heading;
  varying vec2 wrap,strand;
  varying vec3 normal_,world,rest;
  void main(){
    wrap=uv;
    strand=part;
    vec3 p=position;
    if(part.y<.5)p.y+=sin(uv.x*9.-time*.62831853*6.+part.x*2.)*ripple;
    if(abs(part.y-1.)>.5)p.xz=heading*p.x+vec2(-heading.y,heading.x)*p.z;
    rest=p;
    vec4 at=modelMatrix*vec4(p,1.);
    world=at.xyz;
    normal_=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*at;
  }`

export const paintAir=(occlusion,transmission)=>`
  uniform sampler2D brush;
  uniform float time,gust,shine,ribbons,gate;
  uniform vec4 gain,swirl;
  ${palette}
  varying vec2 wrap,strand;
  varying vec3 normal_,world,rest;
  const float PI=3.14159265;
  #ifdef NATURAL
  uniform vec3 sun;
  uniform float natural;
  ${occlusion}
  #endif
  ${pigment}
  void main(){
    vec3 c;
    float a,turn=time*.1;
    if(strand.y<.5){
      float gap=wrap.x-fract(turn*4.-.52-strand.x*.16);
      float packet=smoothstep(-.62,-.08,gap)*(1.-smoothstep(0.,.20,gap));
      float hair=texture2D(brush,vec2(wrap.x*1.2-turn*5.,wrap.y)).r;
      float ends=pow(max(0.,sin(wrap.x*PI)),1.1)*sin(wrap.y*PI);
      a=clamp(hair*packet*ends*(gain.x+(1.-gain.x)*gust)*gain.y*(abs(strand.x-1.)<.2?gain.w:1.),0.,.86)*ribbons;
      c=mix(mix(body,light,.55),glow,smoothstep(.45,.92,hair)*.65);
    }else if(strand.y<1.5){
      float face=pow(abs(dot(normalize(normal_),normalize(cameraPosition-world))),1.4);
      float across=sin(wrap.x*PI),rays=.65+.35*sin(wrap.x*15.70796+strand.x*1.4);
      float down=smoothstep(0.,.32,wrap.y)*(1.-smoothstep(.58,1.,wrap.y));
      float pulse=.74+.26*sin(time*.62831853*2.+strand.x*2.1);
      a=across*across*rays*down*pulse*face*gain.z*(.42+.58*shine);
      c=glow;
      #ifdef NATURAL
      // Shafts stay where the sun really passes between the lobes.
      a*=mix(1.,2.6*${transmission},natural);
      c=mix(c,vec3(1.,.95,.78),natural*.6);
      #endif
    }else{
      float window=smoothstep(2.9,4.,time)*(1.-smoothstep(6.6,8.2,time));
      float hair=texture2D(brush,vec2(wrap.x*1.2-turn*4.,wrap.y)).r;
      a=clamp(hair*sin(wrap.x*PI)*pow(max(0.,sin(wrap.y*PI)),1.2)*window*swirl.x,0.,swirl.y)*ribbons;
      c=mix(light,glow,.52);
    }
    a*=1.-gate;
    if(a<.004)discard;
    gl_FragColor=wash(c,a);
  }`

export const airFragment=paintAir(canopy,'exp(-leavesAlong(rest,sun)*1.6)')

// Shadow of the crown and the trunk on the ground, under natural light only.
export const shadeVertex=`
  varying vec3 rest;
  void main(){rest=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export const shadeFragment=`
  uniform vec3 sun,heart;
  uniform float natural,gate,radius,time;
  varying vec3 rest;
  ${canopy}
  void main(){
    float leaves=1.-exp(-leavesAlong(rest,sun)*.9*(1.-gate));
    float mottled=mix(.62,1.,smoothstep(.30,.62,noise(rest.xz*2.6+sin(time*.62831853)*.10)*.6+noise(rest.xz*6.3)*.4));
    vec2 way=normalize(sun.xz);
    float ahead=dot(rest.xz-heart.xy,-way),off=abs(dot(rest.xz-heart.xy,vec2(-way.y,way.x)));
    float trunk=heart.z>0.?step(0.,ahead)*(1.-smoothstep(heart.z*.7,heart.z*1.3,off))*(1.-smoothstep(1.,3.4,ahead)):0.;
    float contact=exp(-dot(rest.xz-heart.xy,rest.xz-heart.xy)*(heart.z>0.?3.2:.42))*.55;
    float a=max(max(leaves*mottled*.62,trunk*.55),contact)*(1.-smoothstep(radius*.72,radius,length(rest.xz)))*natural;
    if(a<.004)discard;
    gl_FragColor=vec4(.004,.010,.012,a);
  }`
