import {cloud2d as glslCloud2d,polar as glslPolar} from '../../core/glsl/index.js'

const base=`
    uniform vec3 ink,amethyst,honey;
    uniform vec2 wind;
    uniform float t,life,h,lock,power,flare,openFan,burst,styleId,lod,noiseLevel;
    const float TAU=6.28318530718;
    const vec3 ice=vec3(.21,.89,1.);
    const vec3 gold=vec3(1.,.51,.115);
    ${glslCloud2d}
    ${glslPolar}
    vec3 palette(float i){
      vec3 c=i<.5?vec3(.96,.034,.174):i<1.5?vec3(1.,.284,.036):i<2.5?vec3(1.,.76,.132):
        i<3.5?vec3(.009,.96,.43):i<4.5?vec3(.008,.388,1.):vec3(.391,.042,1.);
      return mix(c,mix(amethyst,honey,.27),.15)+.09*ink;
    }
    vec3 grade(vec3 col){
      if(styleId==1.)return mix(col,vec3(dot(col,vec3(.25,.65,.1))),.29)*.81;
      if(styleId==2.)return col*1.14;
      if(styleId==3.)return floor(col*6.+.34)/6.;
      return col;
    }
  `

const fan=`
    float unfold(float id){
      float delay=.084*abs(id-2.5);
      return smoothstep(1.86+delay,2.52+delay,t);
    }
    float released(float id){
      float delay=.061*abs(id-2.5);
      float p=sat((t-3.23-delay)/.58);
      return p*p;
    }
    vec3 blade(float id,float f,float x){
      float side=id<3.?-1.:1.;
      float row=abs(id-2.5)-.5;
      float g=unfold(id),fly=released(id);
      float angle=(.91-.525*row)*g+.72*(1.-g)+.034*sin(t*3.+row*2.);
      float bow=sin(3.14159*f);
      float width=(.19+.078*bow)*smoothstep(.0,.11,f)*(1.-pow(f,2.25));
      float dist=.78+(2.98+.27*row)*f*g+6.6*fly;
      float y=.17*row-.14-.51*bow*g+width*x;
      float z=1.-abs(x);
      float bevel=.17*z+.04*smoothstep(.72,.79,abs(x))-.058*smoothstep(.8,1.,abs(x));
      float depth=.38-.35*row+sin(f*3.14)*.23+.46*f*g+1.79*fly;
      vec2 xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*vec2(dist,y);
      return vec3(side*xy.x,h+.22+xy.y,depth+bevel*sin(f*3.14159));
    }
  `

const tracing=`
    vec3 sky(vec3 d){
      float y=d.y*.5+.5;
      float goldCut=exp(-abs(.56*d.x+d.y+.27)*36.);
      float stripe=exp(-abs(.94*d.z+.41*d.y-.21)*14.);
      float skylight=pow(sat(dot(normalize(vec3(-.64,.74,-.31)),d)),19.);
      return mix(ink*.28,amethyst*.62,y*y)+ice*(stripe*.87+skylight*1.3)+honey*goldCut;
    }
    // Intersect a decagonal bicone analytically. The exit and reflected
    // directions sample a studio light field at three wavelengths.
    vec3 trace(vec3 v,vec3 n){
      vec3 p=q*.978;
      vec3 d=refract(-v,n,.613);
      vec3 color=vec3(0.);
      float amount=.79;
      for(int pass=0;pass<3;pass++){
        if(pass>0&&lod>1.)break;
        float dist=20.;
        vec3 hit=vec3(0.,1.,0.);
        for(int i=0;i<10;i++){
          float a=(float(i)+.5)*.62831853;
          vec3 plane=vec3(cos(a),-.465,sin(a));
          float denominator=dot(plane,d);
          if(denominator>.0001){
            float stepLen=(.755-dot(plane,p))/denominator;
            if(stepLen>.0001&&stepLen<dist){dist=stepLen;hit=plane;}
          }
          plane.y=.477;
          denominator=dot(plane,d);
          if(denominator>.0001){
            float stepLen=(.952-dot(plane,p))/denominator;
            if(stepLen>.0001&&stepLen<dist){dist=stepLen;hit=plane;}
          }
        }
        hit=normalize(hit);
        dist=min(dist,2.1);
        p+=d*dist;
        float caustic=exp(-7.*length(p.xz-.11*polar(p.y*4.+t)));
        vec3 exitRay=reflect(d,hit);
        vec3 split=vec3(sky(exitRay+.054*hit).r,sky(exitRay).g,sky(exitRay-.068*hit).b);
        vec3 refraction=refract(d,-hit,1.61);
        if(dot(refraction,refraction)>.1)split+=sky(refraction)*.51;
        color+=amount*(split+caustic*mix(ice,honey,.51)*power*2.7)*exp(-vec3(.32,.44,.11)*dist);
        amount*=.47;
        p*=.991;
        d=exitRay;
      }
      return color;
    }
`.trim()

function shader(name,order,vertex,fragment,solid=false){
  return {name,order,vertex:base+vertex,fragment:base+fragment,solid}
}

export const crystal=shader('Lapped crystal and filigree',6,`
    attribute vec3 finish;attribute vec2 edge;
    varying vec3 q,eye,coords;
    varying vec2 bary;
    void main(){
      vec3 p=position;
      if(finish.x>.5){
        float a=finish.x>3.5?-1.31*t+.023*sin(3.*t):-.37*t;
        p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
        p*=1.+(1.-lock)*.17;
        if(finish.x<3.5)p.y+=.67*(1.-lock);
      }
      coords=finish;
      bary=edge;
      q=p;
      vec4 v=modelViewMatrix*vec4(p,1.);
      eye=normalize(-v.xyz)*mat3(modelViewMatrix);
      gl_Position=projectionMatrix*v;
    }
  `,`
    varying vec3 q,eye,coords;
    varying vec2 bary;
    ${tracing}
    void main(){
      vec3 n=normalize(cross(dFdx(q),dFdy(q)));
      vec3 v=normalize(eye);
      if(dot(n,v)<0.)n=-n;
      vec3 refl=reflect(-v,n),L=normalize(vec3(-.58,.81,.39));
      float fres=pow(1.-sat(dot(v,n)),3.);
      float hot=pow(sat(dot(refl,L)),45.);
      float border=min(min(bary.x,bary.y),1.-bary.x-bary.y);
      float rim=1.-smoothstep(.0,max(.001,1.1*fwidth(border)),border);
      vec3 col;
      if(coords.x<.5){
        vec3 interior=trace(v,n);
        float beam=exp(-abs(q.x)*9.)*exp(-q.z*q.z*.8);
        float f=1.-smoothstep(.47,1.47,abs(q.y));
        col=mix(ink*.41+interior*(.39+.61*power),sky(refl),.083+.49*fres);
        col+=mix(ice,amethyst,.61)*(.079+fres*.32+beam*power*f*.51)+honey*(hot+rim*.21);
        vec2 prismUV=vec2(q.x*.74+q.z,q.y)+refl.xy*.57;
        float vein=abs(sin(17.*prismUV.x+11.*prismUV.y+3.*cloud(prismUV*6.+.26*t)));
        float facet=pow(sat(.48+.52*sin(5.*refl.x+2.6*refl.y+1.1*t)),3.);
        col*=.38+.59*facet;
        col+=mix(ice,honey,facet)*pow(1.-vein,13.)*.32*power;
        float aurora=exp(-abs(q.y-.49*q.x+.33+.12*sin(t*4.))*16.);
        col+=mix(amethyst,ice,facet)*aurora*power*.46;
        col+=pow(sat(dot(v,normalize(vec3(.17,-q.y,.61)))),22.)*power*ice*.23;
        if(styleId==3.)col=mix(col,ink,.68*rim);
      }else if(coords.x>2.5&&coords.x<3.5){
        col=ice*(.37+fres+.39*power)+amethyst*.69+hot;
      }else{
        float row=coords.z;
        float groove=abs(fract(coords.y*10.1859)-.5);
        float etch=1.-smoothstep(.018,.074,abs(groove-.32*abs(row-.51)*2.));
        float bar=pow(sat(.5+.5*cos(refl.x*12.+refl.z*7.-t*.71)),7.);
        float bright=pow(sat(refl.y*.5+.5),2.);
        vec3 alloy=mix(gold,honey,.16);
        col=alloy*(.23+.46*sat(dot(n,L))+.52*bright+bar*.36)+vec3(1.,.76,.45)*(hot+fres*.22);
        if(coords.x>1.5)col+=gold*.33;
        if(coords.x<1.5&&row>.29&&row<.71)col*=1.-.77*etch;
      }
      col+=flare*.19*mix(ice,honey,.41);
      gl_FragColor=vec4(grade(col),life);
    }
  `,true)

export const blades=shader('Spectral fluted blades',7,fan+`
    attribute float layer;
    varying vec4 data;
    varying vec3 view;
    void main(){
      float f=uv.x,s=position.y,g=unfold(layer);
      vec3 p=blade(layer,f,s);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      view=mv.xyz;
      data=vec4(f,s,layer,g*(1.-smoothstep(.58,1.,released(layer))));
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 data;varying vec3 view;
    void main(){
      float f=data.x,s=data.y,x=abs(s);
      if(data.w<.008)discard;
      vec3 n=normalize(cross(dFdx(view),dFdy(view)));
      vec3 v=normalize(-view);
      vec3 reflection=reflect(-v,n);
      float angle=reflection.y*.78+reflection.x;
      float caustic=pow(abs(sin(angle*3.9-2.1*f+t*.82)),9.);
      float fres=pow(1.-abs(dot(n,v)),2.);
      float edge=smoothstep(.81,.9,x);
      float cut=smoothstep(.51,.68,x)*(1.-smoothstep(.79,.82,x));
      float wave=sin(f*57.+4.*sin(4.2*f-2.4*t)+7.*s);
      float catchLight=pow(sat(.48+.52*wave),7.);
      float spine=exp(-19.*x);
      vec3 dye=palette(data.z);
      float v0=.087+.65*sat(.5+.5*angle)+.59*caustic+.37*catchLight;
      vec3 col=dye*(v0+fres*.54+edge*.43);
      col+=mix(dye,vec3(1.),.37)*(spine*.92+edge*1.07+cut*.53+.21*caustic);
      float guard=abs(f-.16-.057*x);
      float stripe=exp(-182.*guard)+exp(-183.*abs(guard-.031));
      float engraving=exp(-42.*abs(x-.24*abs(sin(f*52.))))*step(f,.52);
      col+=gold*(stripe+engraving*.74);
      gl_FragColor=vec4(grade(col),data.w*life*(.81+.16*x));
    }
  `,true)

export const sheets=shader('Dispersed light sheets',9,fan+`
    attribute float layer;
    varying vec4 line;
    void main(){
      float id=mod(layer,6.),row=floor(layer/6.);
      float f=uv.x,g=unfold(id);
      float width=row<.5?.71:row<1.5?.108:.053;
      float offset=row<.5?0.:row<1.5?.31:-.29;
      vec3 p=blade(id,f,0.);
      vec2 d=(mat3(modelViewMatrix)*(blade(id,f+.003,0.)-p)).xy;
      d/=max(.001,length(d));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      float spread=sin(f*3.14159);
      float size=length(modelViewMatrix[0].xyz);
      float s=position.y;
      mv.xy+=vec2(-d.y,d.x)*(width*s+offset+.054*sin(11.*f+t*4.+id))*size*spread;
      line=vec4(f,s,layer,g*(1.-released(id)));
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 line;
    void main(){
      float id=mod(line.z,6.),row=floor(line.z/6.);
      float blend=pow(max(0.,1.-abs(line.y)),2.);
      float fog=cloud(vec2(line.x*8.-t*2.,line.y*3.+t));
      float a=blend*line.w*sin(line.x*3.14159)*(.25+.55*fog);
      vec3 c=palette(id);
      if(row>.5)c=mix(c,vec3(1.),.24)*1.3;
      gl_FragColor=vec4(grade(c),a*life);
    }
  `)

export const beam=shader('Light column',8,`
    attribute float layer;
    varying vec4 beam;
    void main(){
      float f=uv.x,s=position.y;
      float angle=layer*1.963+f*7.-t*4.31;
      float drift=.19*smoothstep(.27,1.,f)+.12*sin(f*3.14159);
      float k=mod(layer,3.);
      float coating=layer<.5?.69:layer<1.5?.135:.031;
      vec3 p=vec3(0.,.081+f*(h-.55)*smoothstep(.38,1.26,t),.0);
      if(layer>1.5)p.xz+=polar(angle)*drift*(.46+.41*k);
      if(layer>6.5){
        float id=layer-7.,side=id<3.?-1.:1.;
        float row=abs(id-2.5)-.5;
        p=vec3(side*(.55+f*.79),h-.29+f*(1.46-row*.43),.42);
        coating=.076;
      }
      vec4 mv=modelViewMatrix*vec4(p,1.);
      mv.x+=s*coating*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
      beam=vec4(f,s,layer,coating);
    }
  `,`
    varying vec4 beam;
    void main(){
      float f=beam.x,s=beam.y;
      float gas=cloud(vec2(7.*s+sin(t*3.),f*17.-t*6.));
      float d=abs(s);
      float a=pow(max(0.,1.-d),2.);
      vec3 c=mix(amethyst,ice,.41);
      float amount=smoothstep(.2,1.1,t)*(1.-smoothstep(3.52,4.07,t));
      if(beam.z<.5){a*=.54*gas;}
      else if(beam.z<1.5)c=mix(honey,ice,.42)*2.1;
      else if(beam.z<6.5)c=mix(honey,ice,gas);
      else{c=palette(beam.z-7.);amount=openFan*(1.-smoothstep(3.26,3.55,t));a*=sin(f*3.14159);}
      gl_FragColor=vec4(grade(c),life*a*amount*(.68+gas*.32));
    }
  `)

export const aperture=shader('Aperture haze',10,`
    attribute float layer;
    varying vec3 q;
    void main(){
      vec3 p=vec3(0.,h,-.65);
      vec2 extent=vec2(2.93,2.72);
      if(layer==1.){p=vec3(0.,h-1.42,.51);extent=vec2(1.41);}
      if(layer==2.){p=vec3(0.,h+.22,1.06);extent=vec2(2.56,.087);}
      if(layer==3.){p=vec3(0.,h+1.37,.32);extent=vec2(.78);}
      if(layer==4.){p=vec3(0.,.17,.52);extent=vec2(1.48,.24);}
      if(layer==5.){p=vec3(0.,h,.84);extent=vec2(.97+burst*3.69);}
      vec4 mv=modelViewMatrix*vec4(p,1.);
      mv.xy+=position.xy*extent*length(modelViewMatrix[0].xyz);
      q=vec3(position.xy,layer);
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec3 q;
    void main(){
      float d=length(q.xy),a=atan(q.y,q.x+.00001);
      if(d>1.) discard;
      float v=pow(max(0.,1.-d),2.);
      vec3 col=amethyst;
      if(q.z<.5){
        float shaft=cloud(vec2(cos(a),sin(a))*4.+t*.73);
        col=mix(ice,amethyst,.77)*(.51+shaft*.63);
        v+=exp(-abs(d-.74)*84.)*.36*lock;
        v+=exp(-abs(d-.78)*166.)*.54*lock*pow(abs(sin(a*32.-t)),5.);
      }else if(q.z<1.5){
        col=mix(ice,honey,.56);
        v*=power*(.51+1.13*exp(-d*11.))+flare;
      }else if(q.z<2.5){
        col=honey;
        v*=.28*lock+flare*.65;
      }else if(q.z<3.5){
        col=ice;
        v*=.37+flare;
      }else if(q.z<4.5){
        col=mix(ice,amethyst,.72);
        v*=.84;
      }else{
        col=mix(ice,amethyst,.55);
        v=exp(-abs(d-.91)*31.)*burst*(1.-burst)*2.6+v*flare*.38;
      }
      gl_FragColor=vec4(grade(col),v*life);
    }
  `)

export const focus=shader('Focal plane',4,`
    varying vec2 q;
    void main(){
      q=position.xy;
      vec3 p=vec3(q.x*3.1,.088,q.y*3.1);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `,`
    varying vec2 q;
    void main(){
      float r=length(q),a=atan(q.y,q.x+.00001);
      float d=r*(1.46-.49*lock);
      float ring=exp(-abs(d-.54)*152.)+exp(-abs(d-.48)*166.);
      float writing=pow(abs(sin(a*32.-t)),8.)*exp(-abs(d-.51)*94.);
      float wake=exp(-abs(r-.92*burst)*72.)*(1.-burst);
      float alpha=ring*.68+writing+.41*exp(-r*4.2)+wake;
      gl_FragColor=vec4(grade(mix(amethyst,honey,.57)),alpha*life);
    }
  `)

export const dust=shader('Prismatic dust',11,fan+`
    attribute vec4 particle;
    varying vec4 mist;
    varying vec3 color;
    void main(){
      vec4 v=particle;
      float age=fract(v.x+t*(.16+.26*v.z));
      float a=v.y*TAU+t*.74;
      vec3 p,vel;
      float strength=sin(age*3.14159);
      float size=.003+pow(v.z,3.)*.017;
      float glow=0.;
      color=mix(ice,honey,v.w);
      if(v.w<.33){
        float rad=(.47+2.42*v.x)*(.68+.33*sin(age*3.14159));
        p=vec3(rad*cos(a),age*4.67,rad*sin(a));
        vel=vec3(-sin(a),1.4,cos(a));
        glow=step(.93,v.z);
      }else if(v.w<.71){
        float id=floor(v.y*6.);
        p=blade(id,age,(v.x-.5)*3.1);
        p+=vec3(cos(a),sin(a),v.z)*(.12+.46*v.z);
        vel=p-vec3(0.,h,0.);
        strength*=unfold(id)*(1.-released(id));
        color=palette(id)*1.69;
      }else{
        float impact=v.x>.42?3.9:1.26;
        age=sat((t-impact-.15*v.z)/(1.31+v.z*.24));
        vec3 dir=vec3(cos(a),sin(a),v.z-.56);
        float speed=1.61+v.y*2.9;
        p=vec3(0.,h,0.)+dir*(.66+age*speed);
        p.y+=1.36*age-3.91*age*age;
        vel=dir*speed+vec3(0.,1.36-7.82*age,0.);
        strength=smoothstep(.0,.08,age)*(1.-smoothstep(.2,1.,age));
        size*=1.51;
      }
      p.xz+=wind*.19*age*age+noiseLevel*.096*sin(vec2(v.y,v.z)*57.+t*3.);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 d=(mat3(modelViewMatrix)*vel).xy;d/=max(.001,length(d));
      float scale=length(modelViewMatrix[0].xyz);
      mv.xy+=(d*position.x*mix(2.24,1.,glow)+vec2(-d.y,d.x)*position.y)*size*scale*(1.+3.*glow);
      gl_Position=projectionMatrix*mv;
      mist=vec4(position.xy,strength*smoothstep(.0,.21,p.y),glow);
    }
  `,`
    varying vec4 mist;varying vec3 color;
    void main(){
      float d=length(mist.xy);
      if(d>1.)discard;
      float ray=min(abs(mist.x),abs(mist.y));
      float a=mix(exp(-3.2*d*d),exp(-5.*d)+exp(-23.*ray-2.7*d),mist.w);
      gl_FragColor=vec4(grade(color)*1.94,a*mist.z*life);
    }
  `)
