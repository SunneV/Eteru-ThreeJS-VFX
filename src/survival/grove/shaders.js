// Plants of the graveyard. The paint of leaves and bark comes from the grove
// pack; this file places instanced plants in the world and lets the arena act
// on them: the wind and the mist flow over the meadow, the feet of the hero
// and the horde, shock waves, the lights of spells and the evening tint.
import {STUDIO_FLOOR_Y} from '../../engine/soundstage.js'
import {barkPaint,inked,shrubPaint,treePaint} from '../../packs/grove/shaders.js'
import {winds} from '../grassShader.js'
import {TRACK_SPAN} from '../tracks.js'

const lamps=`
  uniform float seconds;
  uniform vec2 center;
  uniform vec3 light;
  varying vec3 normal_,world;
  varying vec4 air_;
  varying vec3 mark_;
  ${winds}
  // Lamp of the hero and the lights of spells in the mist, and the haze.
  void illuminate(vec2 p,vec3 glow,float sky,float leaves,float tone){
    float far=length(p-center);
    air_=vec4(light*(.05/(1.+far*far*.6))+glow/(1.+glow*.53)*.26,sky);
    mark_=vec3(leaves,smoothstep(18.,44.,far),tone);
  }`
// `stand` [x, z, yaw, size], `pose` [stem, crown, droop, flutter] of the breath
// of wind, `state` [cut, leaf colour, tone, phase], `lean` [x, z] of a shock.
const planted=`${lamps}
  attribute vec4 stand,pose,state;
  attribute vec2 lean;
  uniform float height,reach,stump;
  uniform vec2 heading;
  uniform vec3 seen,sun;
  const float BEAT=.62831853;
  vec2 turned(vec2 v){float c=cos(stand.z),s=sin(stand.z);return vec2(v.x*c+v.y*s,v.y*c-v.x*s);}
  vec2 downwind(float ahead,float side){return heading*ahead+vec2(-heading.y,heading.x)*side;}`
const finish=`
  uniform float dusk;
  varying vec3 normal_,world;
  varying vec4 air_;
  varying vec3 mark_;
  ${inked}
  vec3 night(vec3 c,float catching){
    c=inked(c)*(1.+.13*mark_.z)*mix(.46,1.08,air_.w);
    c*=mix(vec3(.86,.98,1.),vec3(1.18,.66,.86),dusk);
    c+=air_.rgb*catching;
    return mix(c,vec3(.02,.044,.063),mark_.y);
  }`

export const leafVertex=`
  attribute vec3 arm;
  attribute vec4 face,leaf;
  uniform vec4 sway[9],beat[9],lift[9],rule[9],prints[3],flight[4];
  uniform vec2 fade;
  uniform vec3 middle;
  uniform float grow,ripple,dim;
  uniform sampler2D contactField;
  varying vec2 cloth,patch_;
  varying vec4 card;
  ${planted}
  mat3 tumble(vec3 r){
    vec3 c=cos(r),s=sin(r);
    return mat3(c.y*c.z,-c.y*s.z,s.y,
      s.x*s.y*c.z+c.x*s.z,-s.x*s.y*s.z+c.x*c.z,-s.x*c.y,
      -c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z+s.x*c.z,c.x*c.y);
  }
  void place(vec3 p){
    world=vec3(stand.x,${STUDIO_FLOOR_Y},stand.y)+p*stand.w;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
  void main(){
    int corner=int(mod(leaf.x+.5,4.)),k=int((leaf.x+.5)*.25);
    vec2 c=vec2(corner==1||corner==3?.5:-.5,corner>1?.5:-.5);
    float gate=min(1.,state.x),time=seconds+state.w*10.,phase=leaf.z*.024639942;
    vec3 at=position,way=arm*grow;
    at.xz=turned(at.xz);
    way.xz=turned(way.xz);
    vec2 root=stand.xy+at.xz*stand.w;
    vec2 wind;
    vec3 glow;
    patch_=c+.5;
    if(k==9){
      // A loose leaf rides the breath of wind down to the ground.
      vec3 born=face.xyz*.5+.5;
      float seed=born.z,age=mod(time-born.x*10.,10.)/(born.y*6.);
      gl_Position=vec4(2.,2.,2.,1.);
      cloth=vec2(0.);card=vec4(0.,seed,0.,9.);normal_=vec3(0.,1.,0.);world=vec3(0.);
      air_=vec4(0.);mark_=vec3(0.);
      if(age>1.||gate>.5)return;
      airAt(root,seconds,phase,wind,glow);
      vec4 a=flight[0],b=flight[1],f=flight[2],s=flight[3];
      float glide=b.x+seed*2.5,gust=pose.x;
      float drive=(a.x+a.y*seed)*(a.z+a.w*clamp(gust,0.,1.2));
      vec3 path=vec3(drive*pow(age,b.y)+sin(age*glide+seed*12.)*b.z*age,
        f.w*sin(min(age*3.2,3.1416))*(.40+.26*seed)-(f.x*age+f.y*age*age)*(.85+.3*seed)+sin(age*glide*1.5+seed*6.)*f.z,
        cos(age*glide*.9+seed*9.)*s.x*age+(seed-s.y)*s.z*age);
      vec3 p=at;
      p.xz+=downwind(path.x,path.z)+(wind-vec2(.11,0.))*age*2.2;
      p.y+=path.y;
      mat3 R=tumble(vec3(age*(3.8+seed*3.)+seed*6.28,age*(2.8+seed*2.)+sin(age*glide)*.85,sin(age*glide+seed*4.)*1.15));
      float whole=smoothstep(0.,.08,age)*(1.-smoothstep(b.w,1.,age))*smoothstep(fade.x,fade.y,p.y);
      cloth=prints[1].xy+patch_*prints[1].zw;
      normal_=normalize(R*vec3(0.,1.,0.));
      card=vec4(abs(normal_.y),seed,0.,9.);
      place(p+R*arm*whole);
      illuminate(world.xz,glow,1.,state.y,state.z);
      return;
    }
    vec4 s=sway[k],b=beat[k],l=lift[k],r=rule[k];
    vec4 cell=prints[k==4?2:k>6?1:0];
    cloth=cell.xy+patch_*cell.zw;
    vec3 n=face.xyz;
    n.xz=turned(n.xz);
    normal_=n;
    airAt(root,seconds,phase*.16,wind,glow);
    // The authored shadow side belongs to the light of the stage. Turn it
    // away from the moon, whichever way this plant has been planted.
    vec3 from=position-middle,to=vec3(turned(from.xz),0.).xzy;
    float facing=(dot(to.xz,sun.xz)-dot(from.xz,vec2(.64,.34)))/(length(from)+.4);
    card=vec4(face.w*1.25+.34*facing-dim,phase,leaf.y/127.5-1.,float(k));

    // Cutaway: cards near the hidden hero fold first, then the rest.
    float open=0.;
    if(gate>0.&&at.y>stump){
      vec3 body=(seen-vec3(stand.x,${STUDIO_FLOOR_Y},stand.y))/stand.w;
      open=smoothstep(0.,.34,gate*1.34-(clamp((distance(at,body)-height*.22)/(height*.72),0.,1.)*.62+fract(phase*1.618)*.20+leaf.w/255.*.18));
    }
    vec3 p=at+way*(1.-open)+vec3(n.x,.35,n.z)*open*.30;
    float h=clamp(p.y/height,0.,1.),far=reach>0.?clamp(length(p.xz)/reach,0.,1.):0.;
    float bend=h*h*mix(pose.y,pose.x,r.w);
    bend*=1.+ripple*sin(time*BEAT*3.-clamp((dot(p.xz,heading)+2.4)/4.8,0.,1.)*2.5);
    float edge=length(c)*2.;
    float tip=r.y<.5?1.:r.y<1.5?edge:patch_.y*patch_.y;
    float x=dot(p.xz,heading);
    float ahead=bend*s.x+sin(time*BEAT*b.y+phase*b.z+x*b.w)*b.x*(r.x+pose.w)*tip*mix(1.,.35+.65*h,r.z)
      +sin(time*BEAT*3.+phase+p.y*.8)*l.w*edge;
    float side=bend*s.z+cos(time*BEAT*7.+phase*2.)*l.z*pose.w*tip;
    p.y-=abs(bend)*h*s.y+far*far*h*pose.z*s.w-cos(time*BEAT*l.y+phase)*l.x*pose.w*tip;
    p.xz+=downwind(ahead,side);
    // Shock waves bend the plant from the root. The flow of the mist, which
    // every spell and body stirs, takes the leaves with it.
    p.xz+=lean*h*h;
    p.y-=dot(lean,lean)*h*h*.10;
    vec2 pull=(wind-vec2(.11,0.))*(.30+.55*h)*(.65+.35*edge);
    p.xz+=pull/max(1.,length(pull)*1.15);
    // Feet and shoulders part the branches they walk into.
    vec4 mark=texture2D(contactField,root/${TRACK_SPAN}.);
    vec2 away=abs(root-center);
    float press=smoothstep(.03,.89,mark.b)*(1.-smoothstep(13.6,15.9,max(away.x,away.y)))*(1.-smoothstep(1.2,2.2,at.y*stand.w));
    p.xz+=(mark.rg*2.-1.)*press*(.42/stand.w)*(.35+.65*smoothstep(0.,.8,at.y));
    p.y-=press*.16*smoothstep(0.,1.2,at.y)/stand.w;
    place(p);
    illuminate(root,glow,leaf.w/255.,state.y,state.z);
    if(open>=1.)gl_Position=vec4(2.,2.,2.,1.);
  }`

export const leafFragment=shrub=>`
  uniform sampler2D sheet;
  uniform vec3 sun,shades[5],bodies[5],lights[5];
  uniform float seconds,grain,shine,scale;
  uniform vec2 form;
  varying vec2 cloth,patch_;
  varying vec4 card;
  vec3 shade,body,light,glow,moss,rest;
  float time;
  ${finish}
  ${shrub?shrubPaint:treePaint}
  void main(){
    vec4 tex=texture2D(sheet,cloth);
    if(tex.a<cut())discard;
    int k=int(mark_.x+.5);
    shade=shades[k];body=bodies[k];light=lights[k];
    glow=clamp(mix(light,vec3(1.,1.26,.382),.22),0.,1.);
    moss=light*vec3(.72,1.,.62);
    time=seconds;
    rest=vec3(0.,(world.y-(${STUDIO_FLOOR_Y}))/scale,0.);
    vec3 N=normalize(normal_),V=normalize(cameraPosition-world);
    vec3 c=card.w>8.5&&card.w<9.5?mix(shade*1.18,mix(body,light,smoothstep(.14,.74,card.y*.45+card.x*.65)),.42+.58*card.x)*(.88+tex.r*.24):paint(tex,N,V);
    gl_FragColor=vec4(night(c,.25+.75*tex.r),1.);
  }`

export const barkVertex=`
  attribute vec3 limb;
  uniform vec4 swayStem,swayTwig;
  uniform float follow;
  varying vec3 rest,branch;
  varying vec2 wrap;
  varying float saw;
  varying vec4 stand_;
  ${planted}
  void main(){
    wrap=uv;
    branch=limb;
    rest=position;
    stand_=stand;
    float gate=min(1.,state.x);
    saw=mix(mix(height*1.2,stump,gate*(2.-gate)),stump*.42,clamp(state.x-1.,0.,1.));
    vec3 p=position;
    p.xz=turned(p.xz);
    float h=clamp(p.y/height,0.,1.),far=reach>0.?clamp(length(p.xz)/reach,0.,1.):0.;
    float twig=step(9.5,limb.y),t=clamp(limb.x,0.,1.),late=mix(1.,t,follow);
    float bend=h*h*mix(pose.x*swayStem.x,mix(pose.x*swayStem.x,pose.y*swayTwig.x,late),twig);
    vec4 s=mix(swayStem/swayStem.x,swayTwig/swayTwig.x,twig);
    float sag=mix(swayStem.w,mix(swayStem.w,swayTwig.w,t),twig);
    p.y-=abs(bend)*h*s.y+far*far*h*pose.z*sag+dot(lean,lean)*h*h*.10;
    p.xz+=downwind(bend,bend*s.z)+lean*h*h;
    vec3 n=normal;
    n.xz=turned(n.xz);
    normal_=n;
    vec2 wind;
    vec3 glow;
    airAt(stand.xy+p.xz*stand.w,seconds,0.,wind,glow);
    world=vec3(stand.x,${STUDIO_FLOOR_Y},stand.y)+p*stand.w;
    illuminate(world.xz,glow,mix(1.,.55,smoothstep(.25,.6,h)),0.,state.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
export const barkFragment=`
  uniform vec3 sun,bark,pale,core,top,heart;
  uniform vec4 collar;
  uniform float grain;
  varying vec3 rest,branch;
  varying vec2 wrap;
  varying float saw;
  varying vec4 stand_;
  ${finish}
  ${barkPaint}
  void main(){
    if(rest.y>saw)discard;
    vec3 N=normalize(normal_),V=normalize(cameraPosition-world);
    if(!gl_FrontFacing){
      // Inside of a sawn limb: paint the end grain on the plane of the cut.
      float lift=${STUDIO_FLOOR_Y}+saw*stand_.w,t=(lift-cameraPosition.y)/(world.y-cameraPosition.y);
      vec2 cut=(cameraPosition.xz+(world.xz-cameraPosition.xz)*t-stand_.xy)/stand_.w;
      float c=cos(stand_.z),s=sin(stand_.z);
      cut=vec2(cut.x*c-cut.y*s,cut.y*c+cut.x*s);
      float r=length(cut-heart.xy)/max(heart.z,1e-3),trunk=step(branch.y,.5);
      float rings=.5+.5*sin(r*24.+noise(cut*9.)*2.6);
      vec3 grain_=mix(core,core*vec3(.72,.62,.55),rings*.6*trunk);
      grain_=mix(grain_,bark*1.5,smoothstep(.84,1.02,r)*trunk);
      gl_FragColor=vec4(night(grain_*(.86+.2*noise(cut*40.)),.7),1.);
      return;
    }
    float lit=dot(N,sun),white,paper;
    vec3 base;
    vec3 c=branch.y>9.5?bark*mix(.6,1.15,smoothstep(.2,.85,lit*.5+.5)):paintBark(N,V,lit,base,white,paper);
    gl_FragColor=vec4(night(c,.45),1.);
  }`

// Dappled shade on the meadow. It moves with the crown and goes when it opens.
export const shadeVertex=`
  attribute vec4 pool,mood;
  varying vec2 at,ground;
  varying vec3 tone;
  void main(){
    at=position.xy;
    ground=pool.xy+position.xy*pool.zw;
    tone=mood.xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(ground.x+mood.w*.35,.034,ground.y,1.);
  }`
export const shadeFragment=`
  uniform float seconds;
  varying vec2 at,ground;
  varying vec3 tone;
  void main(){
    float d=length(at);
    if(d>1.)discard;
    vec2 p=ground*2.3+vec2(sin(seconds*.7+tone.y),cos(seconds*.53+tone.y))*.12+tone.z;
    float mottled=mix(.55,1.,smoothstep(.30,.62,noise(p)*.6+noise(p*2.6)*.4));
    float a=(1.-smoothstep(.35,1.,d))*mottled*tone.x;
    gl_FragColor=vec4(.004,.010,.014,a);
  }`

// Leaves torn off by a blow. One event is written once and then flies on the
// clock of the arena: pushed away, slowed by the air, down in a flutter.
export const tornVertex=`
  attribute vec4 origin,fling;
  attribute vec2 kind;
  uniform float life;
  uniform vec4 cell;
  varying vec2 cloth;
  varying vec4 card;
  ${lamps}
  void main(){
    float age=seconds-origin.w,seed=kind.y,own=life*(.72+.28*seed);
    gl_Position=vec4(2.,2.,2.,1.);
    cloth=cell.xy+(position.xy+.5)*cell.zw;
    card=vec4(0.);normal_=vec3(0.,1.,0.);world=vec3(0.);air_=vec4(0.);mark_=vec3(0.);
    if(age<0.||age>own)return;
    float slow=(1.-exp(-age*2.6))/2.6;
    vec2 wind;
    vec3 glow;
    vec3 p=origin.xyz+fling.xyz*slow;
    airAt(p.xz,seconds,seed,wind,glow);
    float sink=max(0.,age-slow)*(.85+.5*seed);
    p.y=max(.05+.05*seed,p.y-sink);
    float aloft=smoothstep(.05,.5,p.y);
    p.xz+=(wind*1.5+vec2(sin(age*3.1+seed*40.),cos(age*2.7+seed*31.))*.16)*min(age,1.4)*(.35+.65*aloft);
    vec3 r=vec3(age*(4.+seed*3.)+seed*6.28,age*3.+seed*9.,sin(age*3.4+seed*7.))*mix(.25,1.,aloft);
    vec3 cs=cos(r),sn=sin(r);
    vec3 X=vec3(cs.y,sn.x*sn.y,-cs.x*sn.y),Y=normalize(vec3(sn.y*sn.z,cs.x,sn.x)*vec3(1.,.4+.6*aloft,1.)+vec3(0.,0.,.6*(1.-aloft)));
    float size=fling.w*smoothstep(0.,.06,age)*(1.-smoothstep(own*.8,own,age));
    world=p+(X*position.x+Y*position.y*.62)*size;
    normal_=normalize(cross(X,Y)+vec3(0.,1e-3,0.));
    card=vec4(abs(normal_.y),seed,0.,9.);
    illuminate(p.xz,glow,1.,kind.x,seed*2.-1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
export const tornFragment=`
  uniform sampler2D sheet;
  uniform vec3 shades[5],bodies[5],lights[5];
  varying vec2 cloth;
  varying vec4 card;
  ${finish}
  void main(){
    vec4 tex=texture2D(sheet,cloth);
    if(tex.a<.3)discard;
    int k=int(mark_.x+.5);
    vec3 c=mix(shades[k]*1.18,mix(bodies[k],lights[k],smoothstep(.10,.60,card.y*.45+card.x*.65)),.5+.5*card.x)*(.92+tex.r*.24);
    gl_FragColor=vec4(night(c,.8),1.);
  }`
