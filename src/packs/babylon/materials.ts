import {lcg,randomFloats} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import {instancedFromOwned,dynamicAttribute} from '../../core/geometry/index.js'
import * as T from 'three'

export function bindSurfaces(group,r,{mode,lod,detail,shrine}){
  const [ink,ray,star]=r.colors.map(c=>new T.Color(c)),U=value=>({value})
  const uni={ink:U(ink),ray:U(ray),star:U(star),t:U(0),phase:U(0),mode:U(mode),
    chaos:U(r.turbulence??1),strength:U(1),air:U(new T.Vector2()),center:U(new T.Vector3()),level:U(lod)}
  const head=`
    uniform vec3 ink,ray,star,center;
    uniform vec2 air;
    uniform float t,phase,mode,chaos,strength,level;
    float field(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
  `
  function draw(g,v,f,z,blend=T.AdditiveBlending){
    const material=fxMaterial({uniforms:uni,side:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:false,blending:blend,chunks:['sat','hash21_a','rotateBy'],
      vertex:head+v,fragment:head+f.replace('FINAL','')})
    const m=new T.Mesh(g,material);m.renderOrder=z;m.frustumCulled=false;group.add(m);return m
  }
  // Masks and stars follow a local basis in 3D. A moving parallax layer shows
  // a different part of the far field as the editor camera orbits the gate.
  const gateGeo=new T.BufferGeometry(),streamGeo=new T.BufferGeometry()
  function dynamic(geo,key,n,size){
    const a=dynamicAttribute(n,size)
    geo.setAttribute(key,a);return a.array
  }
  const gp=dynamic(gateGeo,'position',72,3),guv=dynamic(gateGeo,'gateInfo',72,4)
  const gates=gateSurface(draw,gateGeo)
  const {streams,xyz,dir,style,cap}=streamSurface(draw,streamGeo,dynamic,detail)
  if(!shrine)emitSparks(draw,r,mode)
  return {draw,uni,gateGeo,streamGeo,gates,streams,gp,guv,xyz,dir,style,cap}
}

const gateFoam=`float age=sat((phase-.526)*4.1);
        vec2 st=rotateBy(q,.11*t+.19*sin(7.*d-t*2.));
        float grit=field(st*8.-.84*age);
        if(level<2.)grit=.61*grit+.39*field(st*19.+grit-.79*age);
        float r=d-.72+.18*(grit-.5);
        float upper=exp(-abs(r)*27.);
        float foam=exp(-abs(r+.13)*8.6)*smoothstep(.41,.69,grit);
        float jet=pow(abs(cos(a*16.+grit*3.)),14.);
        float f=upper+foam*(.42+.92*jet);
        vec3 col=mix(ink,ray,.52+grit*.39)+star*(.58*upper+.49*foam);
        if(mode==3.)f=step(.51,f);
        gl_FragColor=vec4(col*(.91+f),sat(f*p.w*strength)*(1.-smoothstep(.82,1.,d)));`

const gateSky=`vec2 uv=rotateBy(q*.95+.112*eye.xy,1.9*d-.24*t-.34*sin(t*.39+d));
      vec2 neb=uv*3.1+.2*vec2(sin(t*.4),cos(t*.3));
      float warp=field(neb)+.5*field(neb*2.5)+.25*field(neb*6.2);
      if(level<2.)warp+=.12*field(neb*14.)+.0625*field(neb*31.);
      float dust=sat((warp-.63)*1.59);
      float arm=exp(-abs(uv.y+.14*sin(uv.x*3.8))*3.8);
      vec3 col=ink*(.18+.47*dust)+ray*(dust*dust*.35+.32*arm*dust)+star*(arm*pow(dust,3.)*.45);
      vec2 farUV=rotateBy(q+.18*eye.xy,t*.053)*41.;
      float seed=hash(floor(farUV)),r=length(fract(farUV)-.5);
      float stars=step(.876,seed)*exp(-r*r*87.)*(.44+.4*sin(27.*seed+2.6*t));
      if(level<2.){
        vec2 nearUV=rotateBy(q+.38*eye.xy,-t*.04)*16.;
        float v=hash(floor(nearUV));
        vec2 delta=abs(fract(nearUV)-.5);
        stars+=step(.93,v)*exp(-20.*min(delta.x,delta.y)-6.*max(delta.x,delta.y))*(1.9+sin(v*74.+t));
      }
      col+=mix(ray,star,.84)*stars*2.7;`

function gateSurface(draw,gateGeo){
  return draw(gateGeo,`
    attribute vec4 gateInfo; varying vec4 p; varying vec3 eye;
    void main(){
      p=gateInfo;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      eye=normalize(-mv.xyz)*mat3(modelViewMatrix);
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 p;varying vec3 eye;
    void main(){
      vec2 q=p.xy;
      float type=p.z;
      float d=length(q),a=atan(q.y,q.x+.00001);
      if(type==5.){
        ${gateFoam}
      }else{
      if(type==1.)d=max(abs(q.x),abs(q.y))+.21*min(abs(q.x),abs(q.y));
      else if(type==2.)d=abs(q.x)+abs(q.y);
      else if(type==3.)d=length(vec2(q.x,q.y+.12*sin(5.*q.x+t)+.071*sin(14.*q.x-t*2.)));
      else if(type==4.)d+=.12*cos(a*7.+t*.67);
      float rimNoise=field(q*8.+t*.43)-.5;
      d+=rimNoise*(.036+.052*chaos);
      if(d>1.17)discard;
      ${gateSky}
      float edge=abs(d-.88);
      float aa=max(.002,.49*fwidth(d));
      float line=exp(-edge/(.009+aa))+.52*exp(-abs(d-.98)/(.006+aa));
      if(level<2.&&mode<2.){
        float swirl=field(rotateBy(q,t*.37+d*2.)*31.);
        float peel=abs(d-.925-.029*sin(12.*a+2.*t)-.071*(swirl-.5));
        line+=.44*exp(-peel/(.003+aa))*(.48+swirl);
      }
      float fire=exp(-edge*7.7)*(.29+.94*field(q*22.-t*1.9));
      float bright=pow(abs(sin(a*12.+t*1.4+d*3.)),14.);
      if(mode==3.){
        col=floor(col*8.)/8.;
        line=step(edge,.032);
        fire=step(.43,fire)*.36;
      }
      col+=ray*fire*1.6+star*line*(1.28+bright*1.44);
      if(mode==2.)col+=ray*.18*(.5+.5*cos(d*51.-6.*t));
      else if(mode==1.)col*=.77;
      gl_FragColor=vec4(col,(1.-smoothstep(.97,1.15,d))*p.w*strength);
      } FINAL
    }
  `,4,T.NormalBlending)
}

function streamSurface(draw,streamGeo,dynamic,detail){
  // Index once. At the end of each independent path the width pinches to
  // zero and a degenerate connector prevents stray segments between strokes.
  const cap=detail?5632:3072
  const xyz=dynamic(streamGeo,'position',cap*2,3),dir=dynamic(streamGeo,'flow',cap*2,3),style=dynamic(streamGeo,'paint',cap*2,4)
  const ids=new Uint16Array(cap*6)
  for(let i=0;i<cap-1;i++){
    const j=i*2,at=6*i
    ids[at]=j;ids[at+1]=j+1;ids[at+2]=j+2
    ids[at+3]=j+2;ids[at+4]=j+1;ids[at+5]=j+3
  }
  streamGeo.setIndex(new T.BufferAttribute(ids,1))
  const streams=draw(streamGeo,`
    attribute vec3 flow;
    attribute vec4 paint;
    varying vec4 shape;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      vec2 d=(mat3(modelViewMatrix)*flow).xy;
      vec2 side=vec2(-d.y,d.x)/max(.00001,length(d));
      float w=paint.y*(mode==1.?.79:mode==2.?1.21:1.);
      mv.xy+=side*w*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
      shape=paint;
    }
  `,`
    varying vec4 shape;
    void main(){
      float u=shape.z,y=shape.x;
      float d=abs(y),f=shape.w;
      float power=abs(f);
      float spark=0.;
      if(f<0.){
        d=length(vec2(y,u*2.-1.));
        spark=exp(-18.*d)*3.;
        d*=1.24;
      }else if(power>1.5){
        float n=field(vec2(u*19.-t*3.,y*5.+t))-.5;
        d=abs(y+.18*chaos*n);
        float band=sin(55.*u-18.*t+14.*n+y*19.);
        float aa=sat(1.-fwidth(band)*.57);
        spark=exp(-abs(band)*4.8)*.55*aa+exp(-d*19.)*1.52;
        if(level<2.&&mode<2.){
          float curl=field(vec2(31.*u-t*5.,y*3.6+n*2.));
          float skin=abs(y+.13*n+.18*(curl-.5));
          float thread=abs(skin-.37-.082*sin(u*26.+t*7.));
          spark+=exp(-thread*35.)*(.44+.51*curl);
          d=mix(d,skin,.6);
        }
        d=max(.0,d+n*.078);
        power*=.49;
      }
      float core=exp(-d*6.8);
      if(f>0.&&level<2.&&mode<2.){
        float stream=field(vec2(u*15.-4.7*t,y*3.27));
        d=abs(d+.13*(stream-.5));
        power*=.78+.34*stream;
        spark+=.14*stream*exp(-abs(.55-d)*16.);
      }
      float glow=pow(max(0.,1.-d),2.);
      float flicker=.88+.093*sin(46.*u-4.1*t+.93*sin(32.*u+3.*t));
      vec3 c=mix(ray,star,sat(core+spark*.59))*(1.31+core*2.+spark);
      if(mode==1.)c=mix(c,ray,.52);
      if(mode==2.)glow*=.76+.24*cos(d*15.+u*2.);
      if(mode==3.){glow=step(d,.37);c=mix(ray,star,step(d,.13));}
      gl_FragColor=vec4(c,sat(glow*power*flicker*strength));FINAL
    }
  `,9)
  return {streams,xyz,dir,style,cap}
}

function emitSparks(draw,r,mode){
  const sparks=instancedFromOwned(new T.PlaneGeometry(2,2))
  const count=Math.max(32,Math.round((r.density??1)*(mode===0?635:mode===3?126:342)))
  sparks.instanceCount=count
  sparks.setAttribute('particle',new T.InstancedBufferAttribute(randomFloats(4*count,lcg(r.seed??r.id)),4))
  draw(sparks,`
    attribute vec4 particle;
    varying vec4 light;
    void main(){
      float x=particle.x,y=particle.y,z=particle.z,w=particle.w;
      float a=6.283*y;
      float age=fract(x+.143*t);
      vec3 p,v;
      if(z<.65){
        age=sat((phase-.526-.082*x)/(.32+.19*z));
        v=vec3(cos(a)*(.6+3.*w),1.2+5.*x,sin(a)*(.6+3.*w));
        p=center+v*age;
        float ground=p.y-age*age*5.7;
        p.y=max(0.,ground)+.14*max(0.,-ground)*exp(-abs(ground));
        v.y-=11.4*age;
        if(ground<0.)v.y*=-.14;
      }else{
        a+=2.*age+t*.32;
        float rad=(1.-age)*3.95;
        p=vec3(rad*cos(a),.13+4.8*age,rad*sin(a));
        v=vec3(-sin(a),1.41,cos(a));
      }
      p.xz+=.12*air*age*age+.063*chaos*sin(p.yx*4.+t);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 dir=(mat3(modelViewMatrix)*v).xy;dir/=max(.001,length(dir));
      float size=(mode==3.?.021:.005)+.023*w*w;
      mv.xy+=(dir*position.y*(2.5+3.*z)+position.x*vec2(-dir.y,dir.x))*size*length(modelViewMatrix[0].xyz);
      light=vec4(position.xy,clamp(sin(age*3.14159),0.,1.),w);
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 light;
    void main(){
      float d=abs(light.x)+light.y*light.y;
      if(mode<2.)d=mix(d,length(vec2(light.x,light.y*.82)),.43);
      float a=mode==3.?step(d,.86):exp(-3.3*d);
      gl_FragColor=vec4(mix(ray,star,light.w)*3.5,a*light.z*strength);FINAL
    }
  `,11)
}
