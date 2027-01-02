// Both passes use the same style constants, contact orientation and clock.
export function trackShaders(surface,mode,lod){
  const shared=`
    uniform sampler2D maskMap;
    uniform vec3 c0,c1,c2; uniform vec2 wind;
    uniform float clock,chaos,running,duration;
    const float ground=${surface.toFixed(1)};
    const float look=${mode.toFixed(1)};
    const float tau=6.28318530718;
    float field(vec2 p){
      float a=noise(p)*.54+.28*noise(p*2.14);
      return a+${lod>=2?'.09':'.13*noise(p*4.9)+.05*noise(p*10.4)'};
    }
    float life(float age){
      return smoothstep(.0,.064,age)*(1.-smoothstep(.59,1.,age));
    }
    const bool hot=ground==0.;
    const bool dirt=ground==1.||ground==9.;
    const bool frost=ground==2.;
    const bool water=ground==3.;
    const bool rune=ground==4.;
    const bool poison=ground==5.;
    const bool blood=ground==6.;
    const bool shadow=ground==7.;
    const bool moss=ground==8.;
    const bool magic=hot||rune||poison||shadow;
    const bool toon=look==3.;
    const bool stylized=look==2.;
    const bool cinema=look==0.;
    vec3 grade(vec3 col){
      if(toon)return floor(sat(dot(col,vec3(.27,.65,.08)))*3.+.5)/3.*col*.6+floor(col*5.+.6)*.17;
      if(stylized)return col*1.13;
      if(cinema)return col;
      return col*.81+.055*dot(col,vec3(.29,.64,.07));
    }
  `
  const vertex=shared+`
    attribute vec4 stamp,phase;
    float ageAt(){
      float units=running>.5?8.:12.75;
      float dt=clock/duration-phase.x/units;
      if(running>.5)dt=fract(dt);
      return dt*units/(running>.5?7.46:5.67);
    }
    vec3 local(vec2 p,float h){
      p.x*=phase.z;
      vec2 offset=rot(stamp.z)*vec2(p.x,-p.y)*stamp.w;
      return vec3(stamp.x+offset.x,h,stamp.y+offset.y);
    }
  `
  return {vertex,fragment:shared}
}

export function imprintVertex(steps){
  return `
    varying vec2 uv0;varying vec3 info;
    void main(){
      float age=ageAt();
      uv0=position.xy*1.93;
      info=vec3(age,phase.y,phase.z);
      float press=.942+.058*smoothstep(0.,.062,age);
      float depth=.031+.0005*phase.w;
      ${steps>1?`
      float footprint=texture2D(maskMap,uv0+.5).r-.5;
      float pressure=life(age)*(1.-smoothstep(.42,.54,max(abs(uv0.x),abs(uv0.y))));
      float wall=exp(-abs(footprint+.13)*8.6);
      float trench=smoothstep(.0,.21,footprint);
      depth+=pressure*((dirt||frost?.043:.023)*wall-.021*trench);
      `:''}
      vec3 p=local(uv0*press,depth);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `
}

const coverage=`
    varying vec2 uv0;varying vec3 info;
    void main(){
      float age=info.x,seed=info.y;
      if(age<=.0||age>=1.)discard;
      vec2 p=uv0;
      float grain=noise(p*159.+seed);
      float matter=field(p*9.41+seed);
      float crag=field(p*34.-seed);
      float erosion=smoothstep(.57,1.,age);
      float r=length(p);
      float phi=atan(p.y,p.x+.00001);
      vec2 uv=p+.5;
      float driftScale=magic?.011:.003;
      uv+=vec2(matter-.5,crag-.5)*driftScale*(toon?.14:1.);
      uv+=erosion*(matter-.5)*wind*.027*chaos;
      vec4 mask=texture2D(maskMap,uv);
      float d=(mask.r-.5)/5.8;
      float margin=.5-max(abs(uv.x-.5),abs(uv.y-.5));
      d=min(d,margin);
      d+=(crag-.5)*(toon?.002:.014)+(grain-.5)*(dirt?.008:.003);
      d+=erosion*(matter-.59)*.095;
      float width=clamp(.65*fwidth(d),.002,.012);
      float contact=smoothstep(-width,width,d);
      float outline=1.-smoothstep(.002,.012+width,abs(d));
      float side=1.-smoothstep(.003,.026+width,abs(d));
      float pocket=smoothstep(-.002,.019,d);
      float radial=1.-smoothstep(.39,.66,r);
      float groupMask=smoothstep(.21,.61,matter)*radial;
      float shine=dot((mask.ba-.5)*2.,vec2(-.52*info.z,.85));
      float spec=pow(max(0.,shine),4.);
      float pressure=mask.g;
      // Pressure rolls from heel to toe, then disappears in soft patches.
      float gate=smoothstep(.0,.069,age+.068*p.y+.018*(matter-.5));
      float ttl=smoothstep(.0,.036,age)*(1.-smoothstep(.74,1.,age));
      float residue=smoothstep(.03,.16,age)*(1.-smoothstep(.51,.89,age));
      float wave=1.-exp(-age*8.);
      float ringDistance=r-.23-wave*.61;
      float flicker=field(p*8.6+vec2(.17*clock,seed-1.6*clock));
      float soft=exp(-abs(d)*46.)*radial;
      float crack=1.-smoothstep(.012,.065,abs(crag-.48));
      float grit=sat(grain*.46+matter*.59+crag*.25-.16);
      vec3 tint=mix(c0,c1,sat(.34+.57*grit+.18*shine));
      vec3 col=tint;
      float alpha=contact*gate;`

const residue=`
      if(hot||rune||poison){
        float ember=sat(.97-age*.86+(.81*(flicker-.5))+.18*(crag-.5));
        float taper=mix(.72,1.22,pressure)*gate;
        col=mix(c0*.36,c1,.23+ember*.75);
        float coreDepth=smoothstep(.0,.023,d);
        float coal=crack*pow(max(.0,grit),2.3);
        float recess=1.-coreDepth;
        col=mix(col,c0*.26,coreDepth*(.53+.27*crag));
        col+=c2*(outline*.82+coal*.56+.072*pocket)*pow(ember,2.)*.93;
        col+=c1*pow(ember,1.72)*(cinema?.81:.59)*taper*(.17+.54*recess+.36*coal);
        if(poison){
          float bubble=noise(floor(p*13.)+seed);
          float pad=length(fract(p*13.)-.5);
          float wavelet=1.-smoothstep(.015,.07,abs(pad-.31));
          col*=.51+.24*crag;
          col+=c2*.93*wavelet*step(.45,bubble)*pocket;
        }
        col*=.31+.69*taper;
        float halo=(.62*soft+.11*groupMask)*ember;
        alpha=sat(max(alpha,.9*outline)+halo);
        col=mix(c1*(.19+.45*ember),col,sat(contact+side));
        if(rune){
          float runepos=phi/tau*24.+clock*.34+seed;
          vec2 letter=vec2(fract(runepos)-.5,(r-.507)*7.);
          float glyph=abs(abs(letter.x)+abs(letter.y)-.276);
          float mark=(1.-smoothstep(.017,.056,glyph))*step(.38,hash(vec2(floor(runepos),seed)));
          mark+=.31*(1.-smoothstep(.001,.008,abs(r-.567)));
          col+=c2*mark*1.85;alpha=max(alpha,mark*residue);
        }
      }else if(dirt||frost){
        float wall=sat(.44+.51*shine+grit*.28);
        float highlight=side*(wall*.61+spec*.45);
        float cavity=pressure*mix(.86,.61,grit);
        col=mix(c1*(.63+.72*grit),c0,sat(cavity*pocket+.29));
        col=mix(col,c2*(.49+.72*grain),highlight);
        if(frost){
          float spark=smoothstep(.92,.99,grain)*pow(sat(matter+.044),2.);
          col+=c2*(.034+.093*grit+spark*1.37);
          col*=.84-.26*pocket;
        }
        if(ground==9.)col+=c1*(.17+.28*grain);
        alpha=max(alpha,.95*side+.43*groupMask);
        alpha+=.42*outline;
      }else if(water||blood){
        float splash=abs(ringDistance+.009*(matter-.5));
        float ripples=sat(.72*(1.-smoothstep(.001,.017,splash))+.43*(1.-smoothstep(.003,.013,abs(splash-.052))));
        ripples*=1.-smoothstep(.09,.49,age);
        float wet=sat(.35+.38*crag+.2*grain+.27*shine);
        col=mix(c0,c1,wet)*(.57+.36*pressure);
        col+=c2*(.8*side*spec+.37*outline+.62*pow(crag,6.));
        if(water){
          col+=c2*(.44*outline+1.54*ripples+.18*grit);
          alpha+=ripples+.17*groupMask+.36*outline;
        }else{
          float spatter=smoothstep(.73,.85,grain)*smoothstep(.4,.69,matter)*radial;
          alpha+=.33*soft+spatter;
          col=mix(c0,c1,.33+wet*.71)+c2*(.64*side*spec+.19*pow(grit,4.));
        }
      }else if(shadow){
        float vapour=field(p*6.+4.*flicker+vec2(clock*.36,-clock*.93));
        col=mix(c0*.13,c1,.28*crag)+c2*side*(.28+vapour*.89);
        alpha+=.92*soft+.81*radial*smoothstep(.27,.72,vapour);
      }else{
        float veins=sin((p.x-.58*abs(p.y))*87.+matter*10.)*.5+.5;
        float bloom=smoothstep(.04,.44,age);
        col=mix(c0,c1,sat(grit+.25*bloom));
        col+=c2*(.49*side*spec+.23*veins+.86*step(.78,grain)*step(.42,matter))*bloom;
        alpha+=.84*soft+.54*groupMask*bloom;
      }`

const lighting=`
      if(toon){
        float rim=(1.-smoothstep(.01,.017,abs(d)))*(1.-contact);
        col=mix(col,c0*.26,rim);
        alpha=max(alpha,rim);
      }
      if(stylized)col+=outline*c2*.28;
      if(!toon){
        float bevel=side*pressure*residue;
        vec2 key=vec2(-.023*info.z,.032);
        float wallDepth=texture2D(maskMap,uv+key).r;
        float occlusion=(1.-smoothstep(.41,.53,wallDepth))*pocket;
        col*=1.-.49*occlusion*gate;
        col+=c2*pow(max(0.,shine),7.)*side*residue*(.11+.17*grit);
        if(hot||rune||frost)col*=.76+.11*pressure;
        if(!water&&!blood){
          float front=age-.69+.064*p.y+.088*(matter-.5);
          float dissolve=exp(-abs(front)*35.);
          col+=c1*dissolve*outline*(.31+grit*.52);
        }
        col*=1.-.24*bevel*sat(-shine);
        col+=c2*bevel*sat(shine)*(.19+.28*grain);
        if(magic){
          float front=age+.068*p.y+.018*(matter-.5);
          float sear=1.-smoothstep(.0,.031,abs(front-.064));
          col+=c2*sear*(.39*outline+.14*contact);
        }
      }
      alpha*=ttl*gate*(1.-smoothstep(.77,.96,r));
      alpha*=1.-smoothstep(.25,.68,erosion*(1.16-crag));
      if(alpha<.002)discard;
      gl_FragColor=vec4(grade(col),sat(alpha));
    }
  `

export const imprintFragment=coverage+residue+lighting

export const debrisVertex=`
    attribute vec4 origin,jitter;
    varying vec2 q;
    varying vec4 info;
    void main(){
      float age=ageAt();
      float a=origin.z,b=origin.w,c=jitter.x,d=jitter.y,e=jitter.z;
      float type=jitter.w<.15?1.:jitter.w<.37?2.:0.;
      float lag=type==1.?.016+b*.21:type==2.?.55+b*.15:.046*b;
      float span=type==1.?.39+.17*c:type==2.?.26+.054*d:.16+c*.15;
      float f=(age-lag)/span;
      q=position.xy*2.;
      info=vec4(f,type,e,c);
      if(f<=.0||f>=1.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec2 dir=normalize(origin.xy+vec2(c-.5,d-.5)*.49);
      float lift=4.*f*(1.-f);
      vec2 shift=dir*(.12+.55*e)*f;
      float h=.052+lift*(.08+d*.39);
      vec2 size=vec2(.007+.029*pow(a,2.));
      float angle=e*13.+f*5.;
      vec2 drift=wind*.05*f*f;
      if(type==1.){
        h=.068+(magic?.17+f*.79:.11+lift*.17)*(.41+.71*d);
        shift*=.55;
        drift*=3.4;
        size=vec2(.068+.22*f)*(.81+.45*e);
      }else if(type==2.){
        h=.059+f*(.17+.55*d);
        shift*=.28;
        size=vec2(.006+.017*a);
        drift*=2.6;
      }else if(magic){
        h=.041+f*(.14+.94*d);
        shift*=.58;
        size=vec2(.006+.013*a,.014+.043*a);
        angle=.56*sin(c*53.)+.2*wind.x;
      }else if(water||blood){
        size=vec2(.008+.016*a,.013+.032*a);
        angle=-dir.x*(1.-2.*f);
      }else if(moss){
        h=.064+.171*lift;
        shift*=.11;
        size=vec2(.013+.022*a,.043+.091*a)*lift;
        angle=dir.x*.84;
      }
      vec3 p=local(origin.xy+shift,h);
      p.xz+=drift+f*vec2(sin(clock*4.12+e*47.),cos(clock*3.1+a*92.))*.033*chaos;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      mv.xy+=rot(angle)*(q*size)*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
    }`

export const debrisFragment=`
    varying vec2 q;
    varying vec4 info;
    void main(){
      float age=info.x,kind=info.y,d=info.z,c=info.w;
      float fade=life(age);
      float radius=length(q);
      vec3 col=mix(c1,c2,d);
      float alpha=fade;
      if(kind>.5&&kind<1.5){
        float fog=field(q*1.72+vec2(d*56.,-clock*.41));
        alpha*=sat(1.-radius+(fog-.52)*.64)*smoothstep(.26,.64,fog)*.47;
        col=mix(c0,c1,.33+fog*.46);
        if(hot)col=mix(vec3(.045,.037,.033),c1*.83,(1.-age)*.71);
        if(water||blood)alpha*=.33;
        if(frost)col=c2;
        if(shadow)col=c0*.22;
      }else if(magic||kind>1.5){
        float star=abs(q.x*q.y)*38.+radius;
        if(toon||rune)radius=min(radius,star*.45);
        alpha*=exp(-radius*radius*3.);
        col=mix(c1,c2,sat(.47+d-age*.76))*(magic?2.45:.9);
        if(shadow)col=mix(c0,c2,d*d)*1.3;
      }else if(frost||water||blood){
        float bead=length(q-vec2(0.,clamp(q.y,-.32,.19)))-.59-.19*q.y;
        if(frost)bead=abs(q.x)+abs(q.y)*.65-.69;
        float aa=max(.041,.61*fwidth(bead));
        alpha*=1.-smoothstep(-aa,aa,bead);
        col+=c2*(pow(max(0.,1.-length(q-vec2(-.26,.33))),4.)+.4*exp(-9.*abs(bead+.11)));
      }else if(moss){
        alpha*=1.-smoothstep(.76,.97,abs(q.x)+q.y*q.y);
        col=mix(c0,c1,q.y*.44+.54);
        if(c>.89)col=c2;
      }else{
        float rock=max(abs(q.x+.34*q.y),abs(q.y-.31*q.x));
        alpha*=1.-smoothstep(.72,.92,rock);
        col=mix(c0,c1,.33+.5*d+.18*q.y);
      }
      if(alpha<.002)discard;
      gl_FragColor=vec4(grade(col),sat(alpha));
    }`
