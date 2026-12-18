import * as T from 'three'

// A cut jewel with a rotating gold setting. The two sides of the fan
// retain their own departure times, independent of the playback direction.
export function royalPrism(group,r){
  const {sin:S,cos:C,PI:pi}=Math,tau=2*pi
  const lod=T.MathUtils.clamp(r.lod|0,0,3),detail=lod<2
  const mode={natural:1,stylized:2,toon:3}[r.style]||0
  const U=value=>({value}),[ink,amethyst,honey]=r.colors.map(c=>new T.Color(c))
  const uniforms={ink:U(ink),amethyst:U(amethyst),honey:U(honey),
    t:U(0),life:U(0),h:U(2.45),lock:U(0),power:U(0),flare:U(0),openFan:U(0),burst:U(0),
    styleId:U(mode),lod:U(lod),wind:U(new T.Vector2()),noiseLevel:U(r.turbulence??1)}
  const base=`
    uniform vec3 ink,amethyst,honey;
    uniform vec2 wind;
    uniform float t,life,h,lock,power,flare,openFan,burst,styleId,lod,noiseLevel;
    const float TAU=6.28318530718;
    const vec3 ice=vec3(.21,.89,1.);
    const vec3 gold=vec3(1.,.51,.115);
    float sat(float a){return clamp(a,0.,1.);}
    float hash(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float cloud(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    vec2 polar(float a){return vec2(cos(a),sin(a));}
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
  function draw(name,g,v,f,order,solid=false){
    const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:solid,blending:solid?T.NormalBlending:T.AdditiveBlending,
      vertexShader:base+v,fragmentShader:base+f.replace('FINAL','\n#include <colorspace_fragment>\n')})
    const mesh=new T.Mesh(g,material)
    mesh.name='Royal prism / '+name;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
    return mesh
  }
  const pos=[],param=[],edge=[]
  function vertex(p,type,x,y){pos.push(p[0],p[1],p[2]);param.push(type,p[3]??0,p[4]??0);edge.push(x,y)}
  function tri(a,b,c,type=0){vertex(a,type,0,0);vertex(b,type,1,0);vertex(c,type,0,1)}
  function quad(a,b,c,d,type=0){tri(a,b,c,type);tri(c,d,a,type)}
  const radial=(a,R,y,u=0,v=0)=>[R*C(a),y,R*S(a),u,v]
  function circle(N,fn){for(let i=0;i<N;i++)fn(i*tau/N,(i+1)*tau/N,i)}
  // Crown, girdle and pavilion. The ten planar lower and upper faces also
  // define the exit planes used by the internal ray tracer.
  circle(10,(a,b,i)=>{
    const y=.18
    const l=radial(a,.88,y),r=radial(b,.88,y)
    tri([0,-1.62,0],l,r)
    const m=radial(a+.1*pi,.64,.82)
    const j=radial(a,.39,1.22),k=radial(b,.39,1.22)
    tri(l,r,m);tri(l,m,radial(a-.1*pi,.64,.82));tri(j,m,k)
    tri(j,radial(a-.1*pi,.64,.82),m);tri(j,k,[0,1.72,0])
  })
  function band(y,R,H,tilt,type=1,span=tau,start=0){
    const count=Math.ceil([96,72,48,36][lod]*span/tau)
    const p=(angle,j)=>{
      const x=R+[0,H*.13,H*.13,0][j],a=y+H*[-.5,-.35,.35,.5][j]
      return [C(angle)*x,a*C(tilt)-x*S(angle)*S(tilt),a*S(tilt)+x*S(angle)*C(tilt),angle,j/3]
    }
    for(let i=0;i<count;i++)for(let j=0;j<3;j++){
      const a=start+span*i/count,b=start+span*(i+1)/count
      quad(p(a,j),p(b,j),p(b,j+1),p(a,j+1),type)
    }
  }
  band(.22,.965,.16,0)
  band(.313,.966,.032,0,2);band(.123,.966,.032,0,2)
  band(.07,.908,.063,0)
  // Fluted points, scalloped gold arches and suspended pear-cut settings.
  circle(10,(a,b,i)=>{
    const tall=i%2===0
    const root=radial(a,.97,.18),peak=radial(a,tall?1.13:1,tall?.99:.67)
    const ridge=radial(a,1.093,.393),left=radial(a-.131,.968,.34),right=radial(a+.131,.968,.34)
    for(const q of [right,left]){tri(root,ridge,q,1);tri(q,ridge,peak,1)}
    tri(left,right,radial(a,.953,-.15),1)
    for(let j=0;j<4;j++){
      const A=a+j*.5*pi,B=A+.5*pi,y=peak[1]
      const at=q=>[peak[0]+.069*C(q),y,peak[2]+.069*S(q)]
      tri(at(A),at(B),[peak[0],y+.13,peak[2]],3)
      tri(at(A),at(B),[peak[0],y-.09,peak[2]],3)
    }
    const crest=(s,d)=>radial(a+(b-a)*s,.98+.021*S(pi*s),.335+.29*(1-S(pi*s))+d)
    const N=detail?12:6
    for(let j=0;j<N;j++)quad(crest(j/N,0),crest(j/N,.036),crest((j+1)/N,.036),crest((j+1)/N,0),2)
    if(tall){
      const p=radial(a,.552,-.65)
      for(const sign of [-1,1]){
        const bend=radial(a+.13*sign,.834,-.19)
        tri(root,bend,radial(a,.916,-.22),1)
        tri(p,bend,radial(a,.916,-.22),1)
      }
    }
  })
  // The incomplete tilted orbits counter-rotate relative to the jewel.
  for(let i=0;i<2;i++){
    const tilt=i?.94:-.94,start=i?pi*.14:pi*1.06
    band(.01,1.55,.064,tilt,4,pi*1.59,start)
    if(detail)band(.01,1.62,.023,tilt,4,pi*1.47,start+.12)
  }
  const jewel=new T.BufferGeometry()
  jewel.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  jewel.setAttribute('finish',new T.Float32BufferAttribute(param,3))
  jewel.setAttribute('edge',new T.Float32BufferAttribute(edge,2))
  const main=draw('Lapped crystal and filigree',jewel,`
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
      }else{
        float row=coords.z;
        float groove=abs(fract(coords.y*10.1859)-.5);
        float etch=1.-smoothstep(.018,.074,abs(groove-.32*abs(row-.51)*2.));
        float bar=pow(sat(.5+.5*cos(refl.x*12.+refl.z*7.-t*.71)),7.);
        float bright=pow(sat(refl.y*.5+.5),2.);
        vec3 alloy=mix(gold,honey,.16);
        col=alloy*(.23+.46*sat(dot(n,L))+.52*bright+bar*.36)+vec3(1.,.76,.45)*(hot+fres*.22);
        if(coords.x>1.5)col+=gold*.33;
        if(coords.x>2.5&&coords.x<3.5)col=ice*(.37+fres+.39*power)+amethyst*.69+hot;
        if(coords.x<1.5&&row>.29&&row<.71)col*=1.-.77*etch;
      }
      col+=flare*.19*mix(ice,honey,.41);
      gl_FragColor=vec4(grade(col),life);FINAL
    }
  `,6,true)
  function grid(n,x=1,y=1){
    const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2,x,y))
    g.instanceCount=n
    g.setAttribute('layer',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i),1))
    return g
  }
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
  draw('Spectral fluted blades',grid(6,[40,34,26,18][lod],detail?16:8),fan+`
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
      gl_FragColor=vec4(grade(col),data.w*life*(.81+.16*x));FINAL
    }
  `,7,true)
  draw('Dispersed light sheets',grid(18,[44,36,22,18][lod]),fan+`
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
      gl_FragColor=vec4(grade(c),a*life);FINAL
    }
  `,9)
  // Incoming pulse, its corkscrew filaments and a pair of dispersed spectra
  // on the exit side of the crown.
  draw('Light column',grid(13,detail?52:24),`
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
      gl_FragColor=vec4(grade(c),life*a*amount*(.68+gas*.32));FINAL
    }
  `,8)
  draw('Aperture haze',grid(6),`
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
      gl_FragColor=vec4(grade(col),v*life);FINAL
    }
  `,10)
  draw('Focal plane',new T.PlaneGeometry(2,2),`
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
      gl_FragColor=vec4(grade(mix(amethyst,honey,.57)),alpha*life);FINAL
    }
  `,4)
  const amount=Math.max(54,Math.round((r.density??1)*[1250,919,566,324][lod]))
  const dust=grid(amount)
  let seed=r.seed??2733
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  dust.setAttribute('particle',new T.InstancedBufferAttribute(Float32Array.from({length:4*amount},rng),4))
  draw('Prismatic dust',dust,fan+`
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
      gl_FragColor=vec4(grade(color)*1.94,a*mist.z*life);FINAL
    }
  `,11)
  const smooth=T.MathUtils.smoothstep
  return (time,wx=0,wz=0,kit)=>{
    const t=time*5.2/(r.duration||5.2)
    const phase=(a,b)=>smooth(t,a,b)
    const g=phase(.02,.84),tail=phase(4.21,5.13),contact=phase(1.16,1.42),power=contact*(1.-phase(3.88,4.52))
    const h=1.16+1.24*g+.109*S(t*2.24)+.19*contact-.66*tail
    const flash=(x,d)=>Math.exp(-((t-x)**2)/(d*d))
    const size=.13+.87*g-.76*tail+.072*flash(1.37,.19)
    uniforms.wind.value.set(wx,wz);uniforms.life.value=phase(.01,.4)*(1-phase(4.38,5.19))
    uniforms.t.value=t;uniforms.h.value=h;uniforms.lock.value=phase(.81,1.72);uniforms.power.value=power
    uniforms.openFan.value=phase(1.69,2.4);uniforms.burst.value=phase(3.88,4.98)
    uniforms.flare.value=flash(1.26,.15)+.37*flash(1.72,.1)+.67*flash(3.9,.18)
    // The light expelled by the prism follows the bevels into the fan.
    const {arc,hor,flare,ribbon,seed}=kit
    const air=phase(.63,1.26)*(1-phase(1.98,2.77))
    const after=phase(3.9,4.76),source=[0,h,0]
    for(let i=0;i<6;i++){
      const a=i*tau/6+seed*.12+.51*t
      ribbon(f=>hor([0,.12,0],(1-f)*1.36+.39,a+f*4.18,f*h),.107*air,3.56,t+i)
      ribbon(f=>hor(source,.39+f*3.91*after,a+.31*f,S(f*4+i)*after*1.3),.19*S(after*pi),2.8,t+i)
    }
    for(const [stamp,amount] of [[1.26,1.37],[3.9,2.33]]){
      const f=phase(stamp,stamp+.87)
      flare(source,2.43,flash(stamp,.13))
      arc([0,.14,0],.62+amount*f,0,tau,.126,S(f*pi),pi/2)
    }
    main.position.y=h
    main.rotation.set(.078*C(t*2.3),t*.72+g*1.41+phase(3.4,4.91)*1.82,.095*S(t*1.89))
    main.scale.setScalar(size)
  }
}
