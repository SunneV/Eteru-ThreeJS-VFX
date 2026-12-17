import * as T from 'three'
import {generate,hash} from './score.js'
export {confluxCatalog} from './catalog.js'

const common=`
  uniform float seconds,phase,launch,hit,wave,recipe,reaction,chaos,look,salt;
  uniform vec3 hot,cold,light,center;
  uniform vec2 air;
  const float TAU=6.28318530718;
  float sat(float x){return clamp(x,0.,1.);}
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  float hash(vec2 p){
    vec3 k=fract(vec3(p.xyx)*vec3(.1131,.1013,.0973));
    k+=dot(k,k.yzx+17.71);
    return fract((k.x+k.y)*k.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){
    return .57*noise(p)+.29*noise(p*2.08+17.28)+.14*noise(p*4.77);
  }
  vec3 tone(float index){
    return index<.5?cold:index<1.5?hot:light;
  }
  float finish(float f){
    if(look>2.5)return floor(f*4.+.55)*.25;
    if(look>1.5)return mix(f,floor(f*6.+.4)*.1667,.66);
    return look>.5?f*.83:f;
  }
`
function ribbons(add,s,lod){
  const g=new T.BufferGeometry()
  const pos=[],tangent=[],uv=[],stroke=[],clock=[],index=[],motes=[],marks=[],pulses=[]
  generate(s,({color,width,start,reach,hold,end,fn,texture,key})=>{
    const n=[84,66,42,27][lod]+(texture===1?10:0)
    const points=Array.from({length:n+1},(_,j)=>fn(j/n))
    const nx=Math.round((width*1.41+.41)*[36,27,17,12][lod]*Math.min(1.43,(s.density??1)**.68))
    for(let j=0;j<nx;j++){
      const d=hash(j*318.78+key)
      motes.push(...fn(d),d)
      marks.push(color,hash(j+key),hash(j+313*key),width)
      pulses.push(start,reach,hold,end)
    }
    for(let i=0;i<=n;i++){
      const p=points[i],left=points[i?i-1:0],right=points[i<n?i+1:i]
      const a=pos.length/3
      for(const side of [-1,1]){
        pos.push(...p)
        tangent.push(right[0]-left[0],right[1]-left[1],right[2]-left[2])
        uv.push(i/n,side)
        stroke.push(color,width,texture,key)
        clock.push(start,reach,hold,end)
      }
      if(i)index.push(a-2,a-1,a,a,a-1,a+1)
    }
  })
  for(const [name,v,n] of [['position',pos,3],['rail',tangent,3],['uv',uv,2],['stroke',stroke,4],['cue',clock,4]])g.setAttribute(name,new T.Float32BufferAttribute(v,n))
  g.setIndex(index)
  add('Counterflow',g,`
    attribute vec3 rail;
    attribute vec4 stroke,cue;
    varying vec4 line;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      float a=stroke.w,u=uv.x;
      float after=step(hit-.001,cue.x);
      float lead=sat((phase-cue.x)/(cue.y-cue.x));
      float progress=mix(lead*(.38+.62*lead),1.-pow(1.-lead,2.),after);
      float tail=smoothstep(cue.z,cue.w,phase);
      float edge=(progress-u);
      float strength=smoothstep(cue.x,cue.x+.036,phase)*(1.-tail);
      float jagged=1.-step(.25,abs(stroke.z-1.));
      float blade=step(1.5,stroke.z);
      float wiggle=sin(21.*u-seconds*4.+a)+.43*sin(35.*u+seconds*7.-a);
      float sheath=.75+.2*sin(u*13.+a-seconds*6.)+.14*wiggle;
      float envelope=pow(max(0.,sin(u*3.141593)),.57);
      float width=stroke.y*mix(.49+.51*envelope,1.35*envelope,blade);
      width*=mix(sheath,1.,blade)+.24*exp(-abs(edge)*7.);
      vec3 p=position;
      float amp=chaos*envelope;
      vec2 flutter=vec2(wiggle,cos(u*17.+seconds*3.+a));
      p.yz+=(.073+.115*jagged)*amp*flutter;
      p.xz+=air*amp*(.012+.023*after)+air*tail*.031;
      p.y+=tail*(.33+.21*sin(a));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec3 along=mat3(modelViewMatrix)*rail;
      vec2 normal=normalize(vec2(along.y,-along.x)+vec2(.0001));
      mv.xy+=normal*uv.y*width*length(modelViewMatrix[0].xyz);
      q=uv;line=vec4(edge,strength,a,stroke.z);dye=tone(stroke.x);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec4 line;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      if(line.x<-.001||line.y<.001)discard;
      float u=q.x,v=q.y,k=line.z;
      float thin=step(.5,line.w);
      float saw=step(.5,line.w)-step(1.5,line.w);
      float blade=step(1.5,line.w);
      vec2 p=vec2(12.*u-seconds*5.+k,2.1*v+.37*sin(11.*u-seconds*4.+k));
      float swirl=fbm(p);
      float fiber=fbm(p*vec2(2.1,5.6)+swirl*1.83);
      float v0=v+(.5-swirl)*(.81-.61*thin);
      float body=abs(v0);
      float halo=exp(-6.*body*body);
      float keel=exp(-body*(16.+19.*thin));
      float foamy=pow(sat(1.-abs(fiber-.53)*6.),3.);
      float stripe=pow(.5+.5*cos(v0*49.+7.*swirl+k),6.);
      float lattice=exp(-abs(body-.5)*53.)+.52*stripe;
      float mat=halo*(.36+.56*fiber+.17*stripe)+lattice*(.1+.2*blade);
      float front=exp(-abs(line.x)*45.);
      float taper=mix(.22,.071,thin);
      float cap=1.-smoothstep(.17,.48,abs(v)*(1.-smoothstep(-.012,taper,line.x)));
      float opacity=(1.-smoothstep(.59,.98,abs(v)))*line.y*cap*smoothstep(-.003,.022,line.x);
      float fuel=step(phase,hit+.06)*step(recipe,.5);
      float smoke=step(.02,dye.r-dye.b);
      float fire=fuel*smoke;
      float water=fuel*(1.-smoke);
      mat+=fire*(.78*fbm(p*2.7+seconds*4.)-.38);
      opacity*=mix(1.,.51+smoothstep(.37,.69,fiber+.23*halo),fire);
      opacity*=mix(1.,.74+.37*swirl,water);
      float shine=(.65+1.69*saw)*keel+.39*halo*foamy+.64*front*halo;
      float molten=pow(sat(1.-body),4.)*(.47+.44*sin(22.*u-seconds*10.+k));
      vec3 rgb=dye*(.58+1.17*mat+molten)+light*shine*.94;
      rgb+=light*(fire*.49*stripe*halo+water*.44*foamy*halo);
      float intensity=mix(.87,.64,smoothstep(hit,wave,phase));
      float alpha=sat(finish(mat+.72*shine))*opacity*intensity;
      gl_FragColor=vec4(rgb,alpha);
      #include <colorspace_fragment>
    }`,4)
  // Fine mist peels away from the ribbons in wind. Every droplet keeps its
  // curve parameter, so a lower density never spawns in front of the head.
  const spray=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  for(const [name,arr] of [['mote',motes],['mark',marks],['pulse',pulses]])
    spray.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(arr),4))
  spray.instanceCount=motes.length/4
  add('Mist peeling from ribbons',spray,`
    attribute vec4 mote,mark,pulse;
    varying vec2 q;
    varying vec3 pigment;
    varying float alpha;
    void main(){
      float a=mark.y,b=mark.z,w=mark.w,x=mote.w;
      float post=step(hit-.001,pulse.x);
      float motion=sat((phase-pulse.x)/(pulse.y-pulse.x));
      float reach=mix(motion*(.38+.62*motion),motion*(2.-motion),post);
      float life=fract(seconds*(.81+.38*a)+b);
      float activeAge=sat((reach-x)*4.);
      float offset=TAU*a+seconds*.84;
      float radius=(.17+w*.38)*(.37+life*1.52)*activeAge;
      vec3 pos=mote.xyz+radius*vec3(cos(offset),sin(offset),sin(offset*2.));
      pos.y+=(mix(-.54,.72,step(.5,mark.x))-.36*post)*life*life;
      pos.xz+=.031*air*life*life;
      float fade=1.-smoothstep(pulse.z,pulse.w,phase);
      alpha=sin(3.141593*life)*fade*activeAge*smoothstep(.05,.2,pos.y);
      vec4 mv=modelViewMatrix*vec4(pos,1.);
      q=position.xy;
      mv.xy+=vec2(.042,.056)*q*(.42+.8*a)*length(modelViewMatrix[0].xyz);
      pigment=mix(tone(mark.x),light,.5*b);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec2 q;
    varying vec3 pigment;
    varying float alpha;
    void main(){
      float r=dot(q,q);
      gl_FragColor=vec4(pigment*(.91+.48*exp(-r*13.)),sat(alpha)*exp(-r*4.));
      #include <colorspace_fragment>
    }`,5)
}

function fracture(add){
  const g=new T.PlaneGeometry(16,16)
  add('Reflected pressure',g,`
    varying vec2 q;
    void main(){
      q=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q.x,.072,q.y,1.);
    }`,`
    varying vec2 q;
    void main(){
      float r=length(q),a=atan(q.y,q.x+.00001),u=phase-hit;
      float flow=smoothstep(.02,launch,phase)*(1.-smoothstep(hit,hit+.17,phase));
      float surge=sat(u/.28),echo=sat((phase-wave)/.26);
      float n=fbm(q*2.8+vec2(seconds*.32,-seconds*.42));
      float rough=r+(.5-n)*.34+.058*sin(a*13.);
      float rim=6.32*(1.-pow(1.-surge,2.));
      float r2=5.81*(1.-pow(1.-echo,2.));
      float w=exp(-abs(rough-rim)*8.)*(1.-surge)*step(.0,u);
      float w2=exp(-abs(rough-r2)*13.)*(1.-echo)*step(wave,phase);
      float theta=a*3.8197+n*.81+sin(7.*r+a)*.12;
      float crack=abs(fract(theta)-.5)*r;
      float cracks=exp(-crack*20.)*sat(2.1-r*.44)*step(.48,hash(vec2(floor(theta),salt)));
      float fissure=cracks*step(r,rim)*(1.-smoothstep(wave,.99,phase));
      float dance=.61+.25*cos(a*7.+phase*31.)+.14*sin(23.*a-r*7.);
      float reflection=flow*exp(-abs(rough-3.54)*1.61)*dance*.54;
      float lightPool=exp(-.51*r*r)*step(.0,u)*(1.-surge)*.89;
      float f=w+1.16*w2+fissure+reflection+lightPool;
      vec3 tint=mix(cold,hot,smoothstep(-1.,1.,q.x+sin(3.*a+seconds)));
      gl_FragColor=vec4(tint*(.64+n)+light*(w+.7*fissure+.32*w2),finish(sat(f)));
      #include <colorspace_fragment>
    }`,1)
}

// Interlocking crystal planes, hexagonal irregular basalt and ballistically
// thrown chips share a single faceted mesh. The base is exactly y=0.
function minerals(add,s,lod){
  const src=s.sourceMotion,dst=s.reaction
  const p=[]
  const edge=(i,r,h)=>[Math.cos(i*Math.PI/3)*r,h,Math.sin(i*Math.PI/3)*r]
  for(let i=0;i<6;i++){
    const a=edge(i,.74,0),b=edge(i+1,.74,0)
    const c=edge(i,1,.68+hash(i)*.15),d=edge(i+1,1,.68+hash((i+1)%6)*.15)
    p.push(...a,...c,...d,...a,...d,...b,...c,.16,1,.06,...d,...b,0,0,0,...a)
  }
  const base=new T.BufferGeometry()
  base.setAttribute('position',new T.Float32BufferAttribute(p,3))
  base.computeVertexNormals()
  const g=new T.InstancedBufferGeometry().copy(base)
  const data=[]
  function append(type,n){
    for(let i=0;i<n;i++)data.push(type,i/n,hash(i+type*43+(s.seed??s.id)),hash(47*(i+type)+(s.seed??s.id)*.6))
  }
  if(src===1)append(1,13)
  if(src===2)append(2,17)
  if(src===3)append(3,18)
  if(src===6)append(4,6)
  if(dst===1)append(5,25)
  if(dst===6)append(6,8)
  append(0,Math.floor([93,64,43,32][lod]*Math.min(1.45,s.density??1)))
  g.setAttribute('info',new T.InstancedBufferAttribute(new Float32Array(data),4))
  g.instanceCount=data.length/4
  add('Faults and shards',g,`
    attribute vec4 info;
    varying vec3 n,col,l;
    varying float matte,opacity;
    void main(){
      float kind=info.x,idx=info.y,h=info.z,b=info.w;
      float a=idx*TAU;
      float u=sat((phase-launch)/(hit-launch));
      float charge=smoothstep(0.,launch,phase),burst=smoothstep(hit,wave+.09,phase);
      float radius=.17,height=1.,tilt=0.,yaw=a;
      float k=.0;
      float delay=phase-hit;
      vec3 loc=vec3(0.);
      matte=0.;opacity=1.;
      if(kind<.5){
        float age=sat(delay/.435);
        opacity=step(0.,delay)*(1.-smoothstep(.38,1.,age));
        float r=age*(3.7+h*4.5);
        loc=center+vec3(r*cos(a),age*(5.85+8.45*b-17.8*age),r*sin(a));
        loc.xz+=air*.19*age*age;
        tilt=15.*age+4.*h;
        yaw+=b*age*8.;
        radius=.024+.129*b*b;
        height=.09+.46*h*h;
        k=step(.46,b);
        matte=step(.76,h);
      }else if(kind==1.){
        float r=(1.-u*u)*(1.+2.71*h)+.31;
        radius=.079+.215*b;
        height=1.+1.68*h;
        loc=vec3(cos(a)*r,center.y+(4.5+.69*b)*(1.-u*u)-height*.45,sin(a)*r);
        tilt=2.24+.92*b;
        loc.y+=height*.87;
        opacity=charge*(1.-burst);
      }else if(kind==2.){
        float r=idx*1.83;
        radius=.38+h*.349;
        height=(center.y+.57)*(1.02-idx*.64)*(.84+.42*b)*charge;
        loc=vec3(cos(a*6.)*r,-.15-burst*height*.75,sin(a*6.)*r);
        tilt=.61*idx+.74*burst;
        yaw=a*6.;matte=1.;k=1.;
        opacity=charge*(1.-smoothstep(wave,.94,phase));
      }else if(kind==3.){
        float z=a+seconds*2.54;
        float r=(1.-u*u)*(1.47+.89*h);
        loc=vec3(cos(z)*r,center.y+(1.-u*u)*(4.7*b+.46-center.y),sin(z)*r);
        yaw=z;tilt=1.98;
        radius=.13; height=.48+.57*h;
        opacity=charge*(1.-burst);
      }else if(kind==4.){
        loc=center+vec3(cos(a)*3.27,sin(a)*1.69,sin(a*2.)*1.16);
        height=1.76;radius=.45;tilt=a+seconds*.74;
        yaw=seconds*1.5+a;
        opacity=charge*(1.-smoothstep(hit,wave+.19,phase));k=step(.5,idx);
      }else if(kind==5.){
        float r=.25+.9*h;
        radius=.145+b*.329;
        float grow=smoothstep(hit+idx*.042,wave+.09,phase);
        height=grow*(2.68+2.18*b);
        loc=vec3(r*cos(a*7.),.045,r*sin(a*7.));
        yaw=a*7.;tilt=1.14*h;
        opacity=grow*(1.-smoothstep(.76,.985,phase));
      }else{
        loc=center;
        yaw=a+seconds;
        height=burst*(1.16+.86*b);
        tilt=a*2.+seconds;
        radius=.48+.44*h;k=step(.5,idx);
        opacity=burst*(1.-smoothstep(.74,.97,phase));
      }
      vec3 v=position;
      if(kind==4.||kind==6.)v.y-=.5;
      v*=vec3(radius,height,radius)*max(.001,opacity);
      vec3 normalV=normal;
      v.xy=rot(tilt)*v.xy;normalV.xy=rot(tilt)*normalV.xy;
      v.xz=rot(yaw)*v.xz;normalV.xz=rot(yaw)*normalV.xz;
      v+=loc;
      opacity*=smoothstep(-.14,.11,v.y);
      n=normalize(normalMatrix*normalV);
      col=tone(k);l=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
    }`,`
    varying vec3 n,col,l;
    varying float matte,opacity;
    void main(){
      if(opacity<.012)discard;
      float edge=pow(1.-abs(n.z),2.6);
      float spec=pow(max(0.,dot(n,normalize(vec3(-.3,.52,.76)))),12.);
      float f=fbm(l.xy*vec2(3.6,6.45)+l.z);
      float vein=exp(-abs(f-.5)*41.);
      float hotEdge=.12+.84*pow(sat(l.y),5.)+.16*vein+spec*.88;
      vec3 crystal=col*(.14+.34*f+edge*.49)+light*(.67*hotEdge+.24*edge);
      vec3 rock=vec3(.061,.047,.046)*(.45+.93*f+.76*n.y)+col*(.29*edge+.66*vein*pow(l.y,2.));
      gl_FragColor=vec4(mix(crystal,rock,matte),sat(opacity));
      #include <colorspace_fragment>
    }`,3,T.NormalBlending,true)
}

function spray(add,s,lod){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const data=[]
  const budget=Math.min(1.7,(s.density??1)**.7)
  const amount=Math.max(43,Math.floor([863,592,390,235][lod]*budget))
  for(let i=0;i<amount;i++){
    const seed=i+.18*(s.seed??s.id)
    const type=i<4?i+1:i<amount*.136?5:i<amount*.29?6:7
    data.push(type,hash(seed),hash(seed*4.6971),hash(seed*1.3812+3))
  }
  g.setAttribute('info',new T.InstancedBufferAttribute(new Float32Array(data),4))
  g.instanceCount=amount
  add('Bloom, vapour and ballistic embers',g,`
    attribute vec4 info;
    varying vec4 style;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      float type=info.x,h=info.y,b=info.z,c=info.w;
      float a=TAU*h;
      vec3 loc=center;
      vec2 size=vec2(0.);
      float intensity=0.,angle=0.;
      q=position.xy;
      float t=phase-hit,d=phase-wave;
      float energy=smoothstep(.03,launch,phase);
      float reach=sat((phase-launch)/(hit-launch));
      dye=tone(step(.5,c));
      if(type<4.5){
        float age=type<2.5?t:d;
        float z=sat(age/.115);
        intensity=(1.-z)*(1.-z)*step(0.,age);
        dye=light;
        if(type==1.||type==3.){
          size=vec2((1.66+z)*1.46);
          intensity*=type==1.?.91:.39;
        }else{
          size=vec2(6.7+z*2.,.09+z*.13);
          angle=type==2.?-.12:.31;
        }
      }else if(type<5.5){
        float age=sat((t-.085*b)/.385);
        intensity=smoothstep(.0,.13,age)*(1.-smoothstep(.18,.92,age));
        float r=(.25+age*3.93)*c;
        loc+=vec3(cos(a)*r,age*(1.72+b*3.55),sin(a)*r);
        loc.xz+=air*age*.24;
        size=vec2(.35+age*1.45)*(.68+.74*h);
        angle=a+age*1.35;
        dye=mix(dye,light,.53);
        intensity*=reaction==0.?.25:.14;
      }else if(type<6.5){
        float r=(1.-reach*reach)*(1.76+2.55*b);
        float z=a+seconds*1.05;
        loc+=vec3(cos(z)*r,(c-.5)*3.78*(1.-reach),sin(z)*r);
        loc.y=max(.092,loc.y);
        intensity=energy*(1.-smoothstep(-.095,.015,t))*.53;
        size=vec2(.037+.041*b);
        angle=z;
      }else{
        float lag=c>.73?d:t;
        float u=sat((lag-h*.032)/.394);
        float gravity=(9.+b*6.);
        float r=u*(2.88+8.97*c);
        float height=u*(2.72+b*12.7-u*gravity);
        if(reaction==4.)height=height*.4;
        if(reaction==3.)a+=u*6.;
        loc+=vec3(cos(a)*r,height,sin(a)*r);
        loc.xz+=air*u*u*.19;
        intensity=(1.-smoothstep(.28,1.,u))*step(.001,u)*smoothstep(.03,.24,loc.y);
        size=vec2(.05+.172*pow(c,3.),.012+.027*b)*(1.21-.56*u);
        angle=atan((2.72+12.7*b-2.*u*gravity),cos(a)*(2.88+c*8.97)+.0001);
      }
      vec4 mv=modelViewMatrix*vec4(loc,1.);
      mv.xy+=rot(-angle)*(size*q)*length(modelViewMatrix[0].xyz);
      style=vec4(type,intensity,b,c);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec4 style;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      if(style.y<.001)discard;
      float type=style.x,r=dot(q,q),k=style.y;
      vec3 col=dye;
      if(type<4.5){
        k*=.98*exp(-r*4.)+1.24*exp(-r*34.);
        col*=1.63;
      }else if(type<5.5){
        float n=fbm(q*2.7+style.z*25.+vec2(0.,seconds*.4));
        k*=smoothstep(.18,.83,n)*(1.-smoothstep(.07,.87,r));
        col*=.81;
      }else if(type<6.5){
        float spark=exp(-19.*min(abs(q.x),abs(q.y)));
        k*=exp(-r*12.)+spark*(1.-sat(r))*.63;
      }else{
        k*=exp(-r*3.);
        col+=light*exp(-r*19.)*2.;
      }
      gl_FragColor=vec4(col,finish(k));
      #include <colorspace_fragment>
    }`,6)
}

// A compact absorbing nucleus cuts a silhouette into the intersecting
// ribbons. Its rim closes exactly as the secondary burst is released.
function gravity(add){
  add('Event horizon',new T.PlaneGeometry(2,2),`
    varying vec2 q;
    varying float presence;
    void main(){
      presence=smoothstep(hit-.19,hit+.016,phase)*(1.-smoothstep(hit+.016,wave,phase));
      q=position.xy;
      vec4 mv=modelViewMatrix*vec4(center,1.);
      mv.xy+=q*length(modelViewMatrix[0].xyz)*max(.001,presence)*2.21;
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec2 q;
    varying float presence;
    void main(){
      if(presence<.009)discard;
      vec2 p=q;
      float r=length(p),a=atan(p.y,p.x+.00001);
      float rim=exp(-abs(r-.485)*123.);
      float lens=exp(-abs(r-.54)*21.);
      float swirl=fbm(vec2(8.*cos(a+6.*r+seconds),r*21.+5.*sin(a)));
      float bands=pow(.5+.5*sin(119.*r-4.*a+swirl*5.+seconds*6.),4.);
      float strength=smoothstep(.43,.5,r);
      vec3 tint=mix(hot,cold,.5+.5*cos(a-.6));
      vec3 surface=vec3(.003,.001,.012)+tint*.032*pow(2.*r,7.);
      vec3 rgb=mix(surface,tint*(.11+bands*.79)*(.45+.72*swirl)+tint*lens*1.54,strength);
      rgb+=light*rim*(1.15+.81*sin(a*3.+seconds));
      gl_FragColor=vec4(rgb,1.-smoothstep(.535,.87,r));
      #include <colorspace_fragment>
    }`,7,T.NormalBlending)
}

export function conflux(group,r){
  const u=value=>({value}),lod=Math.max(0,Math.min(3,r.lod|0))
  const [cold,hot,light]=r.colors.map(c=>new T.Color(c))
  const {launch,hit,wave,focus}=r.cine
  const uniforms={
    seconds:u(0),phase:u(0),launch:u(launch),hit:u(hit),wave:u(wave),
    hot:u(hot),cold:u(cold),light:u(light),center:u(new T.Vector3(...focus)),
    air:u(new T.Vector2()),salt:u(r.seed??r.id),chaos:u(r.turbulence??1),
    look:u(({cinematic:0,natural:1,stylized:2,toon:3})[r.style]??0),recipe:u(r.sourceMotion),reaction:u(r.reaction)
  }
  function add(name,geometry,vertex,fragment,order,blending=T.AdditiveBlending,depthWrite=false){
    const material=new T.ShaderMaterial({uniforms,vertexShader:common+vertex,fragmentShader:common+fragment,
      transparent:true,blending,depthWrite,side:T.DoubleSide,forceSinglePass:true})
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false
    group.add(mesh)
  }
  fracture(add)
  minerals(add,r,lod)
  ribbons(add,r,lod)
  spray(add,r,lod)
  if(r.reaction===7)gravity(add)
  return (t,wx=0,wz=0)=>{
    uniforms.seconds.value=t
    uniforms.phase.value=Math.min(1,t/r.duration)
    uniforms.air.value.set(wx,wz)
  }
}
