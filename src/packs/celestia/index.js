import * as T from 'three'
import {celestiaCatalog} from './catalog.js'

// Paths are tessellated only on creation or LOD changes. Each stroke stores
// a local tangent for a screen-facing cross section. One shader animates the
// complete score; the other samples the paths for wind-driven residue.
export function celestia(group,r,extension){
  const {PI,cos,sin,pow,abs,max,min,sqrt}=Math,tau=PI*2
  const score=r.score||celestiaCatalog()[r.variant||0].score
  const school=r.kind==='umbra'?2:r.kind==='grimoire'?1:0
  const style={cinematic:0,natural:1,stylized:2,toon:3}[r.style]??0
  const lod=max(0,min(3,r.lod||0)),quality=[1,.77,.53,.32][lod]*(style===3?.8:1)
  const detail=lod<2&&style<2
  let seed=r.seed||r.id||3101
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const d=r.density??1,n=x=>max(3,Math.round(x*quality)),v=x=>({value:x})
  const [ink,mid,tip]=r.colors.map(col=>v(new T.Color(col)))
  const uniforms={ink,mid,tip,clock:v(0),phase:v(0),drift:v(new T.Vector2()),theme:v(school),
    style:v(style),turbo:v(r.turbulence??1),sustain:v(r.loop?1:0),load:v(min(1.3,d))}
  const positions=[],tangents=[],attrs=[],modes=[],indices=[],dust=[]
  let key=0
  // Material ids: filament, quill, glass, vapor, glint, etched metal.
  // Motion ids: idle, orbit, rotate, fall, rise, flap, dart, radiate, inhale.
  function path(count,width,skin,motion,fn,bias=0,mode=0){
    const steps=mode===1?count:n(count)
    const points=[]
    for(let i=0;i<=steps;i++)points.push(fn(i/steps))
    const offset=positions.length/3, salt=random()
    const closed=steps>3&&[0,1,2].every(k=>abs(points[steps][k]-points[0][k])<1e-5)
    for(let i=0;i<=steps;i++){
      const p=points[i],a=points[i===0&&closed?steps-1:max(0,i-1)],b=points[i===steps&&closed?1:min(i+1,steps)]
      const prox=1/max(.000001,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))
      const u=i/steps,w=width*(p[3]??1)
      for(let j=-1;j<2;j+=2){
        positions.push(p[0],p[1],p[2])
        tangents.push((b[0]-a[0])*prox,(b[1]-a[1])*prox,(b[2]-a[2])*prox)
        attrs.push(u,j,w,skin)
        modes.push(key,motion,salt,bias)
      }
      if(i<steps){
        const k=offset+2*i
        indices.push(k,k+1,k+2,k+2,k+1,k+3)
      }
    }
    // Sample a fixed number of anchors per curve, independent of LOD. Store
    // motion and phase so residue follows moving wings, projectiles and gates.
    const samples=min(9,Math.ceil(count))
    for(let i=0;i<samples;i++){
      const j=Math.round((i+.5)*steps/samples),p=points[j]
      dust.push(p[0],p[1],p[2],key,motion,salt,bias,j/steps)
    }
  }
  function line(a,b,w=.047,skin=0,motion=0){path(2,w,skin,motion,t=>[0,1,2].map(j=>a[j]+(b[j]-a[j])*t),0,1)}
  function oval(x,y,z,rx,ry,rz,w,skin=0,motion=0,start=0,angle=tau,roll=0){
    path(max(18,(80+min(44,max(rx,ry,rz)*17))*abs(angle)/tau),w,skin,motion,u=>{
      const a=start+angle*u,X=rx*cos(a),Y=ry*sin(a)
      return [x+X*cos(roll)-Y*sin(roll),y+Y*cos(roll)+X*sin(roll),z+rz*sin(a),abs(angle)<6.27?.1+.96*sin(PI*u):1]
    })
  }
  function poly(N,R,y,rot=0,w=.046,motion=2,z=0,flat=false,skip=1,x=0){
    const pt=i=>{const a=tau*i/N+rot;return [x+cos(a)*R,y+(flat?0:sin(a)*R),z+(flat?sin(a)*R:0)]}
    for(let j=0;j<N;j++)line(pt(j),pt(j+skip),w,0,motion)
  }
  function lance(a,b,w,skin,motion,bow=0,depth=0,bias=0){
    path(abs(bow)+abs(depth)>.3?37:26,w,skin,motion,t=>{
      const k=sin(t*PI)
      return [a[0]+(b[0]-a[0])*t+bow*k,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+depth*k,.014+pow(max(0,k),.63)*(1.43-.78*t)]
    },bias)
  }
  function flare(x,y,z,R,motion=0){
    path(2,R,4,motion,u=>[x+R*(u-.5)*2,y,z,1],0,1)
  }
  function bolt(a,b,w,motion=0,scale=.24){
    // Hierarchical displacement keeps the trunk and major kinks stable
    // when the renderer drops the last one or two subdivision levels.
    const pts=[a]
    pts[64]=b
    let amp=scale
    for(let half=32;half>=1;half/=2){
      for(let j=half;j<64;j+=half*2){
        const l=pts[j-half],h=pts[j+half]
        pts[j]=[.5*(l[0]+h[0])+(random()-.5)*amp,.5*(l[1]+h[1])+(random()-.5)*amp*.48,
          .5*(l[2]+h[2])+(random()-.5)*amp,.71+.54*random()]
      }
      amp*=.648
    }
    path([64,48,32,16][lod],w,0,motion,t=>pts[Math.round(t*64)],0,1)
  }
  const both=[-1,1]
  function paint(name){
    switch(name){
    case 'wings':case 'void':{
      const dark=name==='void'
      for(const s of both){
        const size=dark?7:13
        for(let i=0;i<size;i++){
          const f=i/(size-1)
          const a=[s*(.14+.92*(1-f)),2.42+.59*(1-f),.25*(f-.5)]
          const b=[s*(1.12+2.03*cos(f*1.52)+.22*sin(f*PI)),1.09+3.99*(1-f)+.31*sin(f*tau),-.22-.69*sin(f*PI)]
          lance(a,b,dark?.47:.19,dark?2:1,5,s*.51,.51,f*.088)
          if(dark)lance(a,b,.038,0,5,s*.51,.48,f*.088)
          else if(i%2===0)lance([s*.09,2.4,.37],[b[0]*.7,b[1]*.77+.38,.54],.116,1,5,s*.25,.23)
        }
        lance([s*.05,2.33,0],[s*3.13,5.08,-.24],.13,0,5,s*.91,.42)
      }
      flare(0,2.4,0,.68)
      break
    }
    case 'flock':case 'feathers':{
      const free=name==='flock'
      for(let i=0;i<23;i++){
        const a=i/22*2.85-1.42
        const x=free?(random()-.5)*6.9:.33*sin(a),y=free?.27+random()*3.86:1.04
        const X=free?x+.56*sin(i):3.36*sin(a),Y=free?y+.91:1.17+3.67*cos(a)
        lance([x,y,.33*cos(i)],[X,Y,-.37*cos(i*.68)],free?.107:.194,1,free?4:5,.21*cos(i*2),.34)
      }
      break
    }
    case 'altar':
      for(const R of [1.32,2.08,2.34])oval(0,.106,0,R,0,R,.05,0,1)
      poly(7,2.03,.12,.17,.047,1,0,true,3)
      for(let i=0;i<24;i++){
        const a=tau*i/24
        line([1.76*cos(a),.12,1.76*sin(a)],[1.97*cos(a),.12,1.97*sin(a)],.04,5,1)
      }
      break
    case 'basin':case 'spiral':{
      const flat=name==='basin'
      for(let i=0;i<4;i++)path(106,flat?.115:.18,0,1,u=>{
        const a=i*PI/2+u*(flat?9:6.79),R=flat?.16+u*2.36:.73+sin(PI*u)*.82
        return [R*cos(a),flat?.11+.39*(1-u):.1+5.33*u,R*sin(a),sin(PI*u)]
      })
      break
    }
    case 'tide':
      for(let i=0;i<6;i++)path(90,.114+i*.022,3,7,u=>{
        const a=u*tau,R=1.84+i*.29
        return [R*cos(a),.16+.25*i+.27*cos(3*a+i*.48),R*sin(a),.6+.43*sin(8*a)]
      })
      break
    case 'lilies':
      for(let i=0;i<14;i++){
        const a=tau*i/14
        path(26,.29,1,1,u=>{
          const R=1.96*sin(u*1.6)
          return [R*cos(a),.08+(1.45+.56*(i%2))*u*u,R*sin(a),sin(u*PI)]
        })
      }
      break
    case 'hands':case 'wolf':{
      const jaws=name==='wolf'
      for(const s of both)for(let i=0;i<7;i++){
        const f=i/6
        if(jaws)lance([(f-.5)*4,2.5+s*(1.64-.6*abs(f-.5)),0],[(f-.5)*3.56,2.5+s*(.82-.7*(i%2)),0],.21,5,8,.12*s,.46)
        else lance([s*(.35+.3*f),.13,-1+2*f],[s*(1.08+f),1.69+f*2.3,-1+2*f],.161,5,8,s*(1.2-.46*f),.34)
      }
      break
    }
    case 'fault':
      for(let i=0;i<12;i++){
        const a=tau*i/12,R=2.2+random()*1.55
        bolt([0,.09,0],[R*cos(a),.082,R*sin(a)],.038,7,.35)
      }
      flare(0,.13,0,1.7)
      break
    case 'tree':
      for(const s of both){
        lance([0,.12,0],[s*.39,4.26,-.46],.13,0,4,.27*s,.3)
        for(let i=0;i<8;i++){
          const y=.53+i*.39
          const x=s*(2.43-.16*i)
          lance([0,y,0],[x,y+1.6,cos(i)],.076,0,4,s*.4,-.23)
          lance([x*.57,y+.55,cos(i)*.63],[x*.65,y+1.74,cos(i)],.17,1,4,s*.19,.11)
        }
      }
      break
    case 'shrine':
      for(let i=0;i<8;i++){
        const a=tau*i/8,R=2.12,X=R*cos(a),Z=R*sin(a),H=2.94+.72*cos(i*PI)
        lance([X,.11,Z],[X,H,Z],.2,5,1)
        oval(X,H,Z,.3,0,.3,.04,0,1)
      }
      break
    case 'steps':
      for(let i=0;i<8;i++){
        const x=-2.72+i*.76,y=.13+i*.49,z=1.44-i*.4
        oval(x,y,z,.67,0,.43,.074,0,4)
        line([x-.57,y,z],[x+.57,y,z],.086,2,4)
      }
      break
    case 'arch':
      for(const s of both){
        line([s*1.83,.08,-.4],[s*1.83,3.38,-.4],.11,5)
        oval(0,3.38,-.4,1.84,1.84,0,.09,0,0,0,PI)
        lance([s*2.18,.15,-.6],[0,5.73,-.6],.14,1,0,s*.97,.31)
      }
      break
    case 'nest':case 'hour':{
      const glass=name==='hour'
      for(let i=0;i<12;i++)path(44,.069,glass?5:0,1,u=>{
        const a=tau*i/12+u*(glass?2.88:.84),R=glass?.11+1.84*abs(2*u-1):.28+1.69*sin(u*PI)
        return [R*cos(a),.28+4.81*u,R*sin(a)]
      })
      for(const h of [.3,5.1])oval(0,h,0,glass?2.12:.51,0,glass?2.12:.51,.09,5)
      break
    }
    case 'crown':
      oval(0,3.12,0,1.63,0,1.63,.105,5,1)
      for(let i=0;i<15;i++){
        const a=i*tau/15
        lance([1.63*cos(a),3.12,1.63*sin(a)],[2.13*cos(a),4.09+.59*cos(a*5),2.13*sin(a)],.21,5,1)
      }
      break
    case 'spear':
      line([-1.63,.15,0],[1.32,4.55,-.52],.081,5,6)
      lance([1,4.19,-.49],[2.11,5.82,-.63],.267,5,6)
      for(const s of both)lance([1.27,4.49,-.5],[1.27+s*.78,4.49-s*.51,-.5],.11,1,6)
      break
    case 'bow':
      for(const s of both){
        lance([1.26,2.65,0],[-.65,2.65+s*2.46,0],.151,1,0,.31,.16)
        line([-.65,2.65+s*2.46,0],[-2.23,2.65,.13],.033)
      }
      line([-2.23,2.65,.13],[2.35,2.65,0],.055,5,6)
      lance([1.39,2.65,0],[2.72,2.65,0],.162,5,6)
      break
    case 'blades':case 'star':{
      const metal=name==='blades'
      for(let i=0;i<(metal?12:8);i++){
        const a=tau*i/(metal?12:8),X=cos(a),Y=sin(a)
        const R=metal?2.33:2.73-.88*(i%2)
        lance([X*(metal?.88:0),2.67+Y*(metal?.88:0),0],[X*R,2.67+Y*R,0],metal?.128:.084,metal?5:0,2,metal?.29:0,metal?.31:0)
        if(metal)line([X-.21*Y,2.67+Y+.21*X,0],[X+.21*Y,2.67+Y-.21*X,0],.041,5,2)
      }
      flare(0,2.67,0,.84)
      break
    }
    case 'sun':case 'eclipse':{
      const dark=name==='eclipse'
      const R=dark?1.54:1.21
      oval(0,2.61,-.31,R,R,0,.119,0,2)
      flare(0,2.61,-.42,dark?1.56:2.03,dark?9:0)
      for(let i=0;i<28;i++){
        const a=tau*i/28,r=R*(1.19+.44*random())
        lance([R*cos(a),2.61+R*sin(a),-.3],[r*cos(a+.095),2.61+r*sin(a+.095),-.34],dark?.037:.078,dark?3:0,2)
      }
      break
    }
    case 'rose':
      for(let i=0;i<9;i++){
        const a=i*tau/9
        oval(1.17*cos(a),2.56+1.17*sin(a),0,1.013,.44,.49,.079,0,2,0,tau,a)
      }
      poly(9,1.14,2.56,0,.043,2,0,false,2);break
    case 'moon':case 'sickle':{
      const cres=name==='moon'
      oval(0,2.56,.23,2.03,2.03,0,cres?.53:.317,cres?2:5,cres?0:2,cres?.97:.76,cres?4.49:3.47)
      if(!cres)line([-1.93,2.4,.14],[2.36,.32,.11],.06,5,2)
      break
    }
    case 'sphere':
      for(let i=0;i<5;i++){
        const a=i*PI/5
        oval(0,2.58,0,2.15,.82,1.09,.073,0,1,0,tau,a)
        flare(2.15*cos(a),2.58+2.15*sin(a),0,.41,1)
      }
      break
    case 'shield':
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
        const x=.83*i,y=(j+.5*abs(i%2))*.97
        if(x*x+y*y>4.17)continue
        const z=1.36-.19*(x*x+y*y)
        poly(6,.548,2.61+y,0,.031,0,z,false,1,x)
        line([x-.37,2.61+y,z],[x+.37,2.61+y,z],.44,2)
      }
      break
    case 'harp':
      for(const s of both)lance([0,.52,0],[s*1.47,4.95,0],.16,5,0,s*1.01,.26)
      for(let i=-6;i<=6;i++){
        const x=i*.224
        line([x,.67+abs(x)*.73,.12],[x,4.34+.3*cos(x*3.71),.12],.021,0)
      }
      line([-1.77,4.33,0],[1.77,4.33,0],.086,5);break
    case 'books':
      for(let i=0;i<11;i++){
        const a=i*tau/11,x=1.96*cos(a),z=1.96*sin(a),y=2.47+.96*sin(a*2.)
        line([x-.32,y,z],[x+.32,y,z],.49,2,1)
        for(let j=-2;j<=2;j++)line([x-.19,y+.132*j,z+.031],[x+.19,y+.132*j,z+.031],.018,0,1)
      }
      break
    case 'chains':
      for(const s of both)for(let i=-7;i<=7;i++){
        oval(i*.419,2.51+s*i*.291,.17*sin(i),.31,i%2?.129:.058,.12,.039,5,2,0,tau,s*.62)
      }
      break
    case 'smite':
      for(let i=-5;i<=5;i++){
        const x=.129*i
        lance([x,6.41,0],[x*.41,.035,0],i===0?.292:.072,i%2?3:0,3,.04*i,.13*sin(i))
      }
      flare(0,.26,0,1.71)
      break
    case 'storm':
      for(let i=0;i<9;i++){
        const a=i*tau/9
        bolt([.62*cos(a),5.62,.62*sin(a)],[2.81*cos(a),.12,2.81*sin(a)],.04,3,.89)
      }
      break
    case 'rip':
      for(const s of both){
        bolt([-.79,.18,0],[.73,5.36,0],.093,0,.67)
        for(let i=0;i<5;i++)bolt([0,2.66,.08],[s*(.48+i*.34),.6+i*.91,-.14],.032,7,.51)
      }
      break
    case 'comet':
      for(let i=-5;i<=5;i++)lance([-3.37,5.99,i*.21],[.64,.51,0],i===0?.26:.103,i%2?0:3,3,-.74+.08*i,.37)
      flare(.57,.48,0,1.4,3);break
    case 'cross':
      for(const s of both)lance([-s*2.48,.46,-.25],[s*2.48,4.95,.35],.146,0,6)
      break
    case 'arrow':case 'embers':case 'veil':{
      const shots=name==='arrow',vapour=name==='veil'
      for(let i=0;i<(vapour?37:24);i++){
        const x=vapour?(i-18)*.126:(random()-.5)*5.89,y=.11+random()*.91,z=random()*2.49-.74
        const a=shots?1.31+random():random()*.42
        lance([x-a,y+(shots?1.86:vapour?4.12:.29),z],[x,y,z],shots?.06:vapour?.119:.04,vapour?3:0,name==='embers'?4:3,vapour?.19:0,.16,random()*.11)
      }
      break
    }
    default:
      if(!extension||!extension(name,{line,lance,flare,poly,oval,path,bolt,random,key}))throw Error('Unknown celestial cue '+name)
    }
  }
  score.forEach((name,i)=>{key=i;paint(name)})
  const common=`
    uniform vec3 ink,mid,tip;
    uniform vec2 drift;
    uniform float clock,phase,theme,style,turbo,sustain,load;
    const float tau=6.28318530718;
    float sat(float x){return clamp(x,0.,1.);}
    mat2 roll(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1028,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float grain(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float ageAt(float k,float bias){
      if(sustain>.5)return .45+.17*sin(phase*tau-k*1.52-bias*8.);
      float offset=k==0.?0.:k==1.?.088:k==2.?.29:.505;
      float length0=k==0.?.61:k==1.?.74:k==2.?.62:.495;
      return sat((phase-offset-bias)/(length0-bias));
    }
    float envelope(float age){return smoothstep(.0,.148,age)*(1.-smoothstep(.62,.999,age));}
    vec3 warp(vec3 p,float motion,float age,float k,float rnd,float u){
      float a=smoothstep(.0,.51,age),f=k*.91+clock;
      float exit0=smoothstep(.58,1.,age);
      if(motion==1.)p.xz=roll(f*.63)*p.xz;
      if(motion==2.)p.xy=vec2(0.,2.61)+roll((a-.83)*.69+.38*f*mix(1.,-1.,mod(k,2.)))*(p.xy-vec2(0.,2.61));
      if(motion==3.)p.y+=1.77*(1.-a)-exit0*1.37+.11*sin(f*3.1+rnd*7.);
      if(motion==4.)p.y+=.39*sin(f*1.75+rnd*.42)+exit0*1.12-.46*(1.-a);
      if(motion==5.){
        float sweep=sin(4.44*clock+.35*p.y)*.48-.57*(1.-a);
        p.xy=vec2(0.,2.43)+roll(sweep*.42*sign(p.x))*(p.xy-vec2(0.,2.43));
        p.z+=sweep*abs(p.x)*1.18;
        p.x*=.36+.64*a;
      }
      if(motion==6.)p+=vec3(.8,.21,1.3)*(a-.83+exit0*.94);
      if(motion==7.)p.xz*=.26+.65*a+.39*exit0;
      if(motion==8.)p.xz*=1.51-.54*a-.86*exit0;
      p.xz+=drift*.019*max(0.,p.y)*(.24+.54*u);
      p.xz+=.022*turbo*vec2(sin(f*2.7+p.y*3.),cos(f*2.1-p.x*2.1));
      if(theme==2.){
        if(motion==10.){
          p.y=max(.064,p.y)*(.18+.82*a);
          p.xz+=u*vec2(sin(p.y*3.1-clock*4.6+rnd*7.),cos(p.y*2.7-clock*3.1+rnd*5.))*.17;
        }else if(motion==11.){
          p.xz*=.61+.56*a;
          p.y=.068;
        }else if(motion==12.){
          p.y=max(.1,p.y-4.9*(1.-a)+.43*exit0);
        }else if(motion==13.){
          p.y=2.6+(p.y-2.6)*(1.-.75*a+.64*exit0);
          p.xz*=1.1-.78*a+1.15*exit0;
        }else p.y+=(.18*sin(clock*2.+p.y*1.7)+exit0*.55)*u;
      }
      return p;
    }
  `
  const ribbonGeo=new T.BufferGeometry()
  ribbonGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  ribbonGeo.setAttribute('along',new T.Float32BufferAttribute(tangents,3))
  ribbonGeo.setAttribute('attrs',new T.Float32BufferAttribute(attrs,4))
  ribbonGeo.setAttribute('modes',new T.Float32BufferAttribute(modes,4))
  ribbonGeo.setIndex(indices)
  function batch(geometry,vs,fs,order,add=false){
    const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
      blending:add?T.AdditiveBlending:T.NormalBlending,vertexShader:common+vs,fragmentShader:common+fs})
    const part=new T.Mesh(geometry,material)
    part.frustumCulled=false;part.renderOrder=order;group.add(part)
  }
  batch(ribbonGeo,`
    attribute vec3 along;
    attribute vec4 attrs,modes;
    varying vec4 uvw,info;
    void main(){
      float u=attrs.x,w=attrs.y,k=modes.x,m=modes.y,rnd=modes.z;
      float age=ageAt(k,modes.w);
      float a=envelope(age);
      vec3 p=warp(position,m,age,k,rnd,u);
      vec3 q=warp(position+along*.024,m,age,k,rnd,u);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 axis=(modelViewMatrix*vec4(q-p,0.)).xy;
      vec2 normal=normalize(vec2(-axis.y,axis.x)+vec2(.0000001));
      float size=attrs.z*length(modelViewMatrix[0].xyz);
      if(attrs.w!=4.)size*=style==3.?1.54:style==2.?1.29:style==1.?.78:1.;
      size*=.4+.6*a;
      if(attrs.w==4.){
        // Camera-facing flare remains circular at every orbit angle.
        vec3 center=position-vec3((2.*u-1.)*attrs.z,0.,0.);
        mv=modelViewMatrix*vec4(warp(center,m,age,k,rnd,.5),1.);
        mv.xy+=vec2(2.*u-1.,w)*size;
      }else mv.xy+=normal*size*w;
      gl_Position=projectionMatrix*mv;
      uvw=vec4(u,w,rnd,attrs.w);
      info=vec4(age,k,m,a);
    }`,`
    varying vec4 uvw,info;
    void main(){
      float u=uvw.x,w=uvw.y,rnd=uvw.z,skin=uvw.w;
      float age=info.x,k=info.y,m=info.z,a=info.w;
      float g=abs(w);
      float aa=clamp(.47*fwidth(w),.012,.29);
      float fade=1.-smoothstep(.83-aa,1.,g);
      if(sustain<.5&&skin!=4.)a*=1.-smoothstep(age*4.8-.21,age*4.8+.02,u);
      if(a<.006)discard;
      float pulse=sin(6.283*(u*1.44-age*2.3-rnd*.61));
      float speck=grain(vec2(u*19.+rnd*17.-clock*1.53,w*3.8));
      float braid=sin(64.*w+u*41.-clock*6.86);
      ${detail?`
      vec2 thread=vec2(u*15.-clock*2.83+rnd*7.,w*4.+speck*1.21);
      float grain2=grain(thread*vec2(2.15,3.8));
      float silk=grain(vec2(thread.x*.48,thread.y*4.3+grain2*1.26));
      float fineLine=1.-smoothstep(.008,.025+aa,abs(w-.46+.22*(speck-.5)+.055*grain2));
      float ripple=exp(-abs(silk-.56)*27.)*(1.-smoothstep(.065,.19,aa));
      `:'float fineLine=.0,ripple=.0,grain2=speck;'}
      float glow=.34+.31*(1.-g)+.23*pulse;
      float hot=exp(-g*8.)*(1.+.42*pulse);
      vec3 color=mix(ink,mid,sat(glow));
      float opacity=1.;
      if(skin<.5){
        float streak=pow(max(0.,1.-g),1.23);
        color=mid*(.23+streak*1.24)+tip*(hot*2.29+.48*fineLine+.34*ripple);
        color+=tip*.58*pow(max(0.,pulse),7.)*grain2;
        opacity=fade*(.22+.78*streak)*(.68+.32*speck);
      }else if(skin<1.5){
        float rib=abs(fract(u*28.-g*2.8+.25+.12*speck)-.5);
        float hairs=sin((u*38.-g*4.71)*tau)*(1.-smoothstep(.12,.59,fwidth(u)*38.));
        float barbs=smoothstep(.22,.62,grain2)*smoothstep(.45,.87,g);
        float taper=1.-smoothstep(.53,1.,g)*(.5+.5*step(.23,rib));
        color=mix(ink,mid,sat(.42+.24*sign(w)+.36*speck+.12*hairs));
        color+=tip*(hot*1.41+(.36+.2*pulse)*smoothstep(.32,.44,rib));
        opacity=taper*fade*(.77+.23*speck)*(1.-.37*barbs);
      }else if(skin<2.5){
        float rim=smoothstep(.65,.97,g);
        float glint=pow(max(.0,pulse),12.);
        float caustic=exp(-abs(w+.48*cos(4.2*u+clock*.83+rnd*3.))*17.);
        opacity=(.19+.57*rim+.16*speck+.18*caustic)*(1.-smoothstep(.93-aa*.51,1.,g));
        color=mix(ink,mid,.13+.47*speck)+tip*(.58*rim+.18*glint+.32*caustic+.15*ripple);
      }else if(skin<3.5){
        float edge=pow(max(.0,1.-g),1.65);
        color=mid*(.83+.47*speck)+tip*hot*.44;
        opacity=edge*(.29+.48*speck+.11*braid);
      }else if(skin<4.5){
        vec2 st=vec2(u*2.-1.,w);
        float dist=length(st);
        if(abs(m-9.)<.5){
          float halo=.89+.044*(speck-.5);
          float rim=exp(-abs(dist-halo)*29.);
          color=ink*.07+mid*rim*.69+tip*rim*rim;
          opacity=1.-smoothstep(.88,1.,dist);
        }else{
          float beam=exp(-39.*min(abs(st.x),abs(st.y)))*(1.-smoothstep(.08,.98,dist));
          color=mid*1.43+tip*(1.93*beam+2.67*exp(-dist*16.));
          float impact=exp(-abs(age-(m==3.?.47:.21))*21.)*(1.-sustain);
          float echo=exp(-abs(dist-.51-.092*speck)*43.)*impact;
          color+=tip*(.33*impact+.51*echo);
          opacity=pow(max(.0,1.-dist),3.12)+beam*.49+echo*.56;
        }
      }else if(skin>5.5){
        float plasma=grain(vec2(w*2.3+1.42*speck,u*5.-clock*1.73+rnd*12.));
        float line=exp(-19.*abs(g-.63+.34*(plasma-.5)));
        color=ink*.15+mid*(.28*speck+1.1*line)+tip*line*line*.72;
        opacity=fade*smoothstep(.04,.44,plasma+.15-g*.22);
        if(skin>6.5){
          color=ink*.19+mid*(plasma*.41+line*.35);
          opacity*=.41;
        }
      }else{
        float spec=pow(max(.0,cos(14.*u+clock*1.8+w*2.31)),12.);
        color=mix(ink,mid,sat(.22+.39*speck+.38*step(.0,w)));
        color+=tip*(hot*.87+spec*.68+.41*step(.79,g));
        opacity=fade;
      }
      if(theme==2.)color=mix(color,ink*.11,.52*smoothstep(.21,.82,g));
      if(skin>5.5)color+=mid*(ripple*.34+fineLine*.36)*fade;
      if(skin<3.5&&sustain<.5){
        float head=exp(-abs(u-(age*4.8-.17))*31.);
        color+=tip*head*fade*.87;
      }
      if(theme==1.)color+=tip*.15*step(.65,g)*step(.89,speck);
      if(style==0.)color+=mid*.27*speck;
      if(style==1.){
        color=mix(color,vec3(dot(color,vec3(.22,.62,.16))),.24)*.74;
        opacity*=.76+.34*speck;
      }
      if(style==2.)color+=.42*tip*pow(.5+.5*braid,6.);
      if(style==3.){
        color=g>.76?ink*.47:floor(color*3.5+.25)/3.5;
        opacity=floor(opacity*4.8+.4)/4.;
      }
      float fadeK=k==1.?1.:k==3.?.86:.8;
      gl_FragColor=vec4(max(vec3(.0),color),sat(opacity*a*fadeK));
      #include <colorspace_fragment>
    }`,7)
  const budget=Math.floor((style===0?1024:style===3?346:612)*max(.12,d)*quality)
  const particles=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const seeds=new Float32Array(budget*4),origins=new Float32Array(budget*4),links=new Float32Array(budget*4)
  for(let i=0;i<budget;i++){
    const j=Math.floor(random()*dust.length/8)*8
    for(let k=0;k<4;k++){seeds[4*i+k]=random();origins[4*i+k]=dust[j+k];links[4*i+k]=dust[j+k+4]}
  }
  particles.setAttribute('seed4',new T.InstancedBufferAttribute(seeds,4))
  particles.setAttribute('origin4',new T.InstancedBufferAttribute(origins,4))
  particles.setAttribute('anchor4',new T.InstancedBufferAttribute(links,4))
  particles.instanceCount=budget
  batch(particles,`
    attribute vec4 seed4,origin4,anchor4;
    varying vec4 point;
    void main(){
      float age=ageAt(origin4.w,anchor4.z);
      float f=fract(clock*(.28+seed4.x*.4)+seed4.y);
      float dir=seed4.z*tau;
      vec3 velocity=vec3(cos(dir),seed4.x*2.33+.18,sin(dir));
      velocity.xz+=drift*.16;
      vec3 p=warp(origin4.xyz,anchor4.x,age,origin4.w,anchor4.y,anchor4.w)+velocity*f*seed4.w;
      p.y-=(theme==2.?.3:2.1)*f*f*seed4.w;
      p.xz+=.16*vec2(cos(clock+5.*p.y),sin(p.x+clock))*turbo*f;
      float size=(.006+.026*seed4.w*seed4.w)*(.53+.81*sin(3.14*f));
      if(style==3.)size*=1.52;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 heading=(modelViewMatrix*vec4(velocity-vec3(.0,3.8*f,0.),0.)).xy;
      vec2 along=normalize(heading+vec2(.00001));
      mv.xy+=(position.x*vec2(along.y,-along.x)+position.y*along*(.92+2.41*seed4.w))*size*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
      point=vec4(position.xy,seed4.x,envelope(age)*sin(3.14159265*f));
    }`,`
    varying vec4 point;
    void main(){
      float g=length(point.xy);
      float a=style==3.?step(abs(point.x)+abs(point.y),.72):(.29*exp(-2.6*g*g)+.86*exp(-8.*g*g))*(1.-smoothstep(.72,1.,g));
      gl_FragColor=vec4(mix(mid,tip,point.z)*(style==0.?3.:1.45),a*point.w);
      #include <colorspace_fragment>
    }`,9,style!==3)
  return (time,wx=0,wz=0)=>{
    const u=time/max(.02,r.duration)
    uniforms.phase.value=r.loop?u%1:min(1,u)
    uniforms.clock.value=time*(style===1?.79:1)
    uniforms.drift.value.set(wx,wz)
  }
}
// Shared with the packs built on this one.
