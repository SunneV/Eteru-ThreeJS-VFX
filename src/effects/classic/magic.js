import * as T from 'three'
import {fxMaterial} from '../../core/material.js';
import {createFilaments} from './filaments.js';
import {flightPath,slashPath,streamPath} from './trajectories.js';
import {spanFeathers} from './wings.js';
import {stellarShock} from './nova.js';
import {coronet,telegraph,inscription} from './sigils.js';
import {fletchedArrow,forgedWeapon} from './munition.js';

/**
 * Non-particle layers. Every animation can be evaluated at any absolute time.
 * Volumes and decals share palette uniforms. Streaks are one indexed mesh per
 * emitter, expanded perpendicular to their tangent in camera space.
 */
export function magic(group,recipe) {
  const {kind,colors,style='stylized',seed=1,density=1,turbulence=1,mod=false}=recipe;
  const {sin,cos,abs,min,max,pow,sqrt,PI}=Math, tau=2*PI;
  const fract=x=>x-Math.floor(x), hash=x=>fract(sin(68.138*x+seed*.671)*31337.375);
  let stream=0;
  const rnd=()=>hash(++stream), clamp=x=>max(0,min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const wrap=(t,period=1,offset=0)=>fract(t/period+offset);
  const root=new T.Group();
  group.add(root);
  let anchor=null;
  const attach=()=>anchor={point:new T.Vector3(),back:new T.Vector3(0,1,0),strength:1};
  const cinematic=style==='cinematic',lod=recipe.lod||0,detail=lod<2&&recipe.quality!=='eco';
  const action=[],toon=style==='toon'?1:(style==='natural'||cinematic)?0:.44;
  const push=f=>action.push(f), child=(parent=root)=>{const a=new T.Group();parent.add(a);return a};
  const u=value=>({value});
  const base={
    c0:u(new T.Color(colors[0])),c1:u(new T.Color(colors[1])),c2:u(new T.Color(colors[2])),
    tm:u(0),mode:u(toon),turb:u(turbulence),wind:u(new T.Vector2()),variation:u(rnd()*8+1)
  };
  const shared=`
    varying vec2 uv0;
    varying vec3 vp, vn, ve;
    varying float vis;
    uniform vec3 c0,c1,c2;
    uniform float tm,mode,turb,variation,alpha;
    uniform vec2 wind;
  `;
  const functions=`
    float hsh(vec2 p){
      vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise2d(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+1.),f.x),f.y);
    }
    float mist(vec2 p){
      return .56*noise2d(p)+.29*noise2d(p*2.15+1.)+.15*noise2d(p*4.4-3.);
    }
    float ink(float v,float width){
      float a=max(fwidth(v)*.65,.0001);
      return 1.-smoothstep(max(.0,width-a),width+a,abs(v));
    }
    vec3 hue(float v){
      float k=mix(sat(v),floor(4.*sat(v)+.15)*.25,mode*mode);
      vec3 palette=mix(mix(c0,c1,smoothstep(.03,.54,k)),c2,smoothstep(.5,.96,k));
      if(mode<.1)palette=mix(palette,vec3(dot(palette,vec3(.2126,.7152,.0722))),.21);
      return palette;
    }
    const float tau=6.28318530718;
${cinematic?`
    // A rotated, ridged fractal for the erosion of luminous boundaries.
    float vapor(vec2 st){
      mat2 m=mat2(1.619,1.203,-1.203,1.619);
      float f=noise2d(st)*.49;
      st=m*st+11.47;
      f+=noise2d(st)*.266;
      ${detail?`st=m*st+14.712;
      f+=noise2d(st)*.14;
      st=m*st+15.327;
      f+=noise2d(st)*.069;
      return f+noise2d(m*st)*.035;`:'return f*1.14+.069;'}
    }
    float vein(vec2 p,float width){
      float d=abs(vapor(p)-.5);
      return exp(-d*width);
    }
    vec3 plasma(float heat){
      vec3 e=mix(c0*.33,c1,smoothstep(.07,.53,heat));
      e=mix(e,c2,smoothstep(.48,1.,heat));
      float spike=smoothstep(.87,1.14,heat);
      return mix(e,vec3(.98),spike*.38)*(.51+2.9*max(0.,heat-.48)+spike*1.14);
    }
`:''}
  `;
  function draw(geo,fragment,parent=root,order=2,vertex='',attrs='',extra={}) {
    const mat=fxMaterial({
      uniforms:{...base,alpha:u(1),...extra},transparent:true,side:T.DoubleSide,
      depthWrite:false,toneMapped:false,forceSinglePass:true,chunks:['sat','rot'],
      vertex:shared+attrs+`
      void main(){
        vis=1.;
        uv0=uv;
        vp=position;
        vn=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(vp,1.);
        #ifdef USE_INSTANCING
          mv=modelViewMatrix*instanceMatrix*vec4(vp,1.);
          vn=normalMatrix*mat3(instanceMatrix)*normal;
        #endif
        `+vertex+`
        ve=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
      fragment:shared+Object.keys(extra).map(name=>'uniform float '+name+';').join('')+functions+`
      void main(){
        vec2 p=uv0*2.-1.;
        float r=length(p);
        vec3 col=c1;
        float a=1.;
        `+fragment+`
        float opacity=sat(a*vis*alpha);
        if(opacity<.003) discard;
        gl_FragColor=vec4(col,opacity);
        #include <tonemapping_fragment>
      }`
    });
    const mesh=new T.Mesh(geo,mat);
    mesh.renderOrder=order;
    parent.add(mesh);
    return mesh;
  }
  const filaments=createFilaments({draw,recipe,hash,detail,root});
  const opacity=(obj,x)=>obj.material.uniforms.alpha.value=x;
  const plane=(size,frag,parent,order)=>draw(new T.PlaneGeometry(size,size),frag,parent,order);
  function glint(parent,x,y,z,size,flare=0) {
    const obj=draw(new T.PlaneGeometry(size,size),`
      float core=exp(-19.*r*r);
      float halo=pow(max(0.,1.-r),2.);
      float spark=power*halo/(.15+abs(p.x*p.y)*530.);
      col=mix(c1,c2,sat(core+spark));
      a=halo*.74+spark;
${cinematic?`
      float iris=exp(-6.*r);
      float slit=max(.006,.43*fwidth(p.y));
      float streak=exp(-abs(p.y)/slit-abs(p.x)*4.)*min(1.,.009/slit);
      float lobe=exp(-abs(p.x)*200.-abs(p.y)*8.);
      float star=(streak+.14*lobe)*power;
      a=(.61*iris+star*.75)*(1.-smoothstep(.76,1.,r));
      col=plasma(.59+.56*exp(-r*30.)+.71*star);
`:''}
    `,parent,5,`
      mv=modelViewMatrix*vec4(0.,0.,0.,1.);
      mv.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
    `,'',{power:u(flare)});
    obj.material.blending=T.AdditiveBlending;
    obj.position.set(x,y,z);
    return obj;
  }
  function pool(size=5,level=.05,parent=root){
    const glow=plane(size,`
      col=hue(1.-r);
      a=pow(max(0.,1.-r*r),2.)*.62;
${cinematic?`
      a*=.57*(.37+vapor(p*4.+tm*.05));
      col=mix(c0,c1,.8);
`:''}
    `,parent,0);
    glow.rotation.x=-PI/2; glow.position.y=level;
    glow.material.blending=T.AdditiveBlending;
    return glow;
  }
  function waves(n=2,radius=2.44,period=1.84,reverse=false,parent=root){
    for(let i=0;i<n;++i){
      const o=plane(2*radius,`
        float off=r-.86+.02*turb*sin(uv0.y*16.+tm*4.)*sin(uv0.x*22.-tm*2.);
        float core=ink(off,.012+.008*mode);
        float edge=ink(off+.1,.004);
        float light=exp(-abs(off)*16.);
        a=core+edge*.68+light*.85+.25*(1.-smoothstep(-.4,.0,off))*smoothstep(-.8,-.4,off);
        col=hue(light*.64+core*.52+edge*.44);
${cinematic?`
        vec2 st=p*6.+variation+tm*.31;
        float vort=vapor(st);
        float n=vapor(st*1.6+1.62*vort);
        float ring=off*.93 + (n-.53)*.165*turb;
        float foam=exp(-abs(ring)*49.);
        float ridges=vein(st*2.7+vort,17.)*exp(-abs(ring)*8.);
        float fault=ink(ring,.0045);
        float streak=ink(ring+.041+.012*n,.002)*smoothstep(.33,.74,n);
        float grit=exp(-abs(ring)*8.)*smoothstep(.38,.66,vort);
        a=(.46*foam+.65*fault+ridges*.51+.33*grit+.29*streak)*(1.-smoothstep(.92,1.,r));
        col=plasma(.18+foam*.44+fault*.58+.35*streak+.42*ridges);
`:''}
      `,parent,2);
      o.rotation.x=-PI/2; o.position.y=.065+.006*i;
      push(t=>{
        const f=wrap(t,period,i/n+.135),b=reverse?1-f:f;
        o.scale.setScalar(.05+.96*sqrt(b));
        opacity(o,ease(f*9)*(1-ease((f-.62)/.38)));
      });
    }
  }
  // Procedural markings, star polygons, outer timing ticks and forked glyphs.
  function seal(parent=root,size=4.4,centre=true,dir=1,period=0) {
    const o=draw(new T.PlaneGeometry(size,size),`
      float th=atan(p.y,p.x+.00001)/tau+.5;
      float lobes=n;
      float phi=fract(th*lobes+.5)-.5;
      float major=ink(r-.931,.009)+ink(r-.89,.0035)+ink(r-.731,.009);
      float ticks=ink(fract(th*lobes*12.+.5)-.5,.105)*step(.936,r)*step(r,.96);
      float dec=ink(abs(phi)*.34+abs(r-.937)-.033,.006);
      float q=floor(th*lobes*3.);
      vec2 v=vec2(fract(th*lobes*3.)-.5,(r-.811)*7.);
      float poly=ink(v.x,.044)*step(abs(v.y),.36);
      float rune=step(.24,hsh(vec2(q,variation))) * ink(abs(v.x)-abs(v.y)*.9,.05);
      float mark=step(.32,hsh(vec2(variation,q))) * ink(v.x-v.y-.22,.055);
      float text=step(abs(v.x),.28)*step(abs(v.y),.34)*sat(poly+rune+mark);
      float star=0.;
      if(center>.5) {
        float aa=cos(phi*tau/lobes)*r,bb=cos((.5-abs(phi))*tau/lobes)*r;
        star=ink(aa-.49,.007)+ink(bb-.49,.007)+ink(r-.28,.008)
             +ink(abs(phi)*.36+abs(r-.291)-.068,.006)+ink(r-.206,.005);
        vec2 diamond=abs(rot(tm*.6)*p);
        star+=ink(diamond.x+diamond.y-.15,.012)+step(diamond.x+diamond.y,.08);
      }
      float s=sat(major+ticks+dec+text+star);
      a=s+.25*exp(-abs(r-.84)*6.)*(1.-smoothstep(.93,.998,r))+.18*center*(1.-smoothstep(.65,.78,r));
      col=hue(.23+.6*s+.15*sin(tm*2.+th*tau*3.)+.16*text);
      if(grow>0.) a*=1.-smoothstep(grow,grow+.03,th);
${cinematic?`
      float etch=vapor(p*13.+variation);
      float patina=noise2d(p*166.);
      float thread=ink(r-.697,.0017)+ink(r-.666,.0028)*step(.3,fract(th*133.));
      float pitch=fract(th*lobes*6.);
      float point=ink(length(vec2((pitch-.5)*.11,r-.682))-.015,.002);
      float thorn=ink(abs(phi)*.33-r+.31,.003)*step(.18,r)*step(r,.693);
      float fringe=exp(-abs(r-.876)*22.)*vapor(rot(.14*tm)*p*8.);
      float detail=(thread+point+.73*thorn*center)*step(th,grow<0.?1.:grow);
      float pulse1=.63+.28*sin(th*tau*4.-tm*2.4+r*17.)+.34*etch;
      float gleam=smoothstep(.64,.92,patina)*s;
      a=(a+detail+fringe*.44)*(.41+.57*etch+.24*patina)*pulse1;
      col=plasma(.17+(.56+.1*patina)*max(s,detail)*pulse1+.39*gleam+.14*etch);
`:''}
    `,parent,3,'','',{n:u(recipe.sealLobes??(5+seed%4)),center:u(centre?1:0),grow:u(-1)});
    o.rotation.x=-PI/2; o.position.y=.083;
    push(t=>{
      o.rotation.z=t*.34*dir;
      if(period)o.material.uniforms.grow.value=.004+min(1.02,wrap(t,period)*1.7);
      opacity(o,.87+.13*cos(3*t));
    });
    return o;
  }
  function ribbons(n,count,path,weight=1,skin=0,parent=root) {
    // Refine analytical paths without moving indexed lightning joints or
    // shifting the seeded branches of a crack.
    if(kind!=='bolt'&&kind!=='quake'&&kind!=='crack'&&count>=20){
      const ratio=detail?(cinematic&&lod===0?1.57:1.12):lod===3?.48:.73;
      count=Math.max(14,Math.ceil(count*ratio));
    }
    // Two vertices per knot, with shared positions and opposite edge signs.
    const len=(count+1)*n*2, pos=new Float32Array(len*3), tangent=new Float32Array(len*3);
    const uv=new Float32Array(len*2),data=new Float32Array(len*2),indices=[];
    const geometry=new T.BufferGeometry();
    for(let i=0,l=0;i<n;i++){
      for(let j=0;j<=count;j++,l+=2){
        uv[2*l]=uv[2*l+2]=j/count;uv[2*l+3]=1;
        if(j<count)indices.push(l,l+1,l+2,l+1,l+3,l+2);
      }
    }
    geometry.setIndex(indices);
    const attr=(name,array,k)=>geometry.setAttribute(name,new T.BufferAttribute(array,k).setUsage(T.DynamicDrawUsage));
    attr('position',pos,3);attr('normal',tangent,3);attr('uv',uv,2);attr('stroke',data,2);
    const strip=draw(geometry,`
      float d=abs(p.y);
      float pixel=clamp(.53*fwidth(p.y),.011,.23);
      float hard=mix(.14,.28,mode);
      float shine=1.-smoothstep(hard-pixel*.43,hard+.12+pixel*.41,d);
      float rim=1.-smoothstep(.25,.65,d);
      float glow=pow(max(0.,1.-d),1.6);
      float flick=.08*sin(tm*6.-uv0.x*32.);
      col=hue(.21+.48*rim+.37*shine+flick);
      a=shine*.71+rim*.28+glow*.92;
      if(skin>.5 && skin<1.5){
        float v=.33+.43*uv0.y+.1*sin(tm*3.-p.x*8.);
        col=hue(v+.32*ink(uv0.y-.845,.043));
        a=(1.-smoothstep(.8,1.,d))*(.12+uv0.y+.29*mode);
      }else if(skin>1.5){
        col=mix(c0*.24,hue(1.-d*2.),shine);
        a=1.-smoothstep(.68,.92,d);
      }
${cinematic?`
      vec2 along=vec2(uv0.x*6.-tm*2.7+variation,uv0.y*4.);
      float roll=vapor(along+vec2(.26*tm,1.3));
      float fiber=vapor(vec2(uv0.x*11.-tm*5.,uv0.y*19.+roll*3.1*turb));
      float bias=.88+.16*sin(uv0.x*8.+tm*5.)+.16*roll;
      float abrasion=pow(sat(1.-roll),2.);
      float off=p.y+(roll-.5)*.21*turb;
      float width=clamp(fwidth(off)*.58,.012,.22);
      ${detail?`
      float gust=noise2d(vec2(uv0.x*27.-tm*6.+variation,uv0.y*11.+fiber*1.21));
      float silk=ink(off-.27-.14*(roll-.5)-.08*(gust-.5),width+.014);
      float rimGrain=exp(-abs(fiber*.71+gust*.29-.51)*34.);
      `:'float gust=roll,silk=0.,rimGrain=0.;'}
      float hair=ink(off,width+.021);
      float vein1=ink(off+(.25-.11*roll),width+.012);
      float vein2=ink(off-(.41+.085*roll),width);
      float tail=pow(sat(1.-d),1.5);
      float wash=sat(1.4*tail-.4+fiber*.8)*smoothstep(.25,.68,roll);
      if(skin<.5){
        float filaments=ink(fiber-.54,.021)*tail;
        float energy=hair*.81+.21*vein1+.14*vein2+.76*exp(-abs(off)*9.)+.51*wash+.39*filaments;
        energy+=.22*silk*gust+.33*rimGrain*tail;
        a=energy*bias*(1.-smoothstep(.75,1.,d));
        col=plasma(.17+.65*energy+.31*hair+.19*fiber);
      }else if(skin<1.5){
        float spine=off-.59;
        float rimLit=ink(spine,.025+width);
        float tendril=ink(spine+.113+.03*roll,width)*.75;
        float fold=ink(spine+.67+.1*roll,width)*.34*smoothstep(.26,.65,fiber);
        float padding=smoothstep(-1.,.51,off)*(1.-smoothstep(.62,1.,off));
        float soot=smoothstep(.12,.94,fiber)*padding;
        float pulse2=exp(-abs(spine)*9.);
        float flow=exp(-abs(fiber-.57)*46.)*padding;
        float arc=ink(spine+.26+.072*gust+.09*fiber,width)*(.28+.73*gust);
        float heat=.32*wash+.22*flow+.39*soot+.59*pulse2+rimLit+.27*tendril+.22*fold;
        heat+=.3*arc+.19*rimGrain*padding;
        col=plasma(.91*heat*bias+.15+.09*roll);
        a=(.26*wash+soot+.61*pulse2+.39*flow+rimLit+.6*tendril+fold+.37*arc)
           *(.72+.49*roll)*(1.-smoothstep(.79,1.,d));
      }else{
        float split=abs(off)+.31*(fiber-.53);
        float depth=1.-smoothstep(.03,.61,split);
        float lava=exp(-split*split*70.)*smoothstep(.21,.57,roll);
        float heat=exp(-abs(split-.41)*22.)*.61*roll;
        col=mix(vec3(.006,.004,.003),plasma(.41*roll+.9*lava+.66*heat),sat(lava+.58*heat));
        a=sat(depth+heat+.28*wash)*(1.-smoothstep(.72,.93,d));
      }
`:''}
${!cinematic&&style!=='toon'?`
      float twine=noise2d(vec2(uv0.x*13.-tm*4.+variation,p.y*5.));
      float peel=ink(p.y+.32+.1*(twine-.5),.016+pixel);
      float braid=ink(p.y-.52+.17*(twine-.5),.021+pixel);
      col+=c2*(.22*peel+.14*braid)*(.37+twine);
      a*=.83+.28*twine;
`:''}
    `,parent,4,`
      vec2 delta=(modelViewMatrix*vec4(normal,0.)).xy;
      vec2 side=vec2(-delta.y,delta.x)/max(.00001,length(delta));
      mv.xy+=side*stroke.x*length(modelViewMatrix[0].xyz);
      vis=stroke.y;
    `,'attribute vec2 stroke;',{skin:u(skin)});
    strip.frustumCulled=false;
    let offset;
    function write(x,y,z,width,value=1){
      pos[offset*3]=pos[offset*3+3]=x;
      pos[offset*3+1]=pos[offset*3+4]=y;
      pos[offset*3+2]=pos[offset*3+5]=z;
      data[offset*2]=-(data[offset*2+2]=width*weight*(cinematic?(skin===1?1.21:1.55):1));
      data[offset*2+1]=data[offset*2+3]=value;
    }
    push((t,wx,wz)=>{
      offset=0;
      for(let i=0;i<n;i++){
        for(let j=0;j<=count;j++,offset+=2)path(i,j/count,t,wx,wz,write,j);
      }
      for(let i=0,k=0;i<n;++i)for(let j=0;j<=count;j++,k+=6) {
        const a=j? k-6:k,b=j===count?k:k+6;
        for(let c=0;c<3;c++)tangent[k+c]=tangent[k+c+3]=pos[b+c]-pos[a+c];
      }
      geometry.attributes.position.needsUpdate=geometry.attributes.normal.needsUpdate=geometry.attributes.stroke.needsUpdate=true;
    });
    if(cinematic&&!mod&&(kind==='slash'||kind==='projectile'||kind==='meteor'||kind==='trail'||kind==='nova'||kind==='implosion'||kind==='aura'&&!!recipe.wingStyle))suspension(parent,kind==='meteor'||kind==='nova'?2:3,kind==='trail'?165:360,strip);
    return strip;
  }

  // Persistent instanced cinders. A deterministic knot sample anchors each fleck
  // to the moving edge, including reverse playback and export at arbitrary times.
  function suspension(parent,styleCode,count,strip=null) {
    if(!cinematic||mod)return;
    const total=Math.max(32,Math.round(count*density));
    const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    geometry.instanceCount=total;
    const flash=new Float32Array(total*4), origin=new Float32Array(total*4);
    for(let i=0;i<flash.length;i++)flash[i]=hash(i+526);
    geometry.setAttribute('flash',new T.InstancedBufferAttribute(flash,4));
    geometry.setAttribute('birth',new T.InstancedBufferAttribute(origin,4).setUsage(T.DynamicDrawUsage));
    const embers=draw(geometry,`
      float z=exp(-14.*p.x*p.x*(1.-.33*p.y)-3.*p.y*p.y);
      float heart=exp(-57.*p.x*p.x-8.*p.y*p.y);
      float flicker=.86+.14*sin(tm*13.+uv0.y*7.+vp.x*18.);
      a=(z*.92+heart*.85)*flicker*(1.-smoothstep(.76,1.,r));
      col=plasma(.37+.39*z+.56*heart+.11*vis);
    `,parent,6,`
      float phase=fract(tm*(.41+flash.w*.38)+flash.x);
      float ang=6.283185*(flash.y+tm*.041);
      float size=.009+pow(flash.z,3.)*.039;
      float flashRate=sin(phase*3.141592);
      vec3 direction=vec3(cos(ang),flash.z-.32,sin(ang));
      vec3 loc=birth.xyz;
      if(profile<.5){
        float rr=.51+flash.w*1.69;
        loc=vec3(cos(ang)*rr,.06+4.12*phase,sin(ang)*rr);
        loc.xz+=wind*.14*phase*phase+vec2(sin(phase*19.+variation),cos(phase*13.+variation))*.11;
        direction.y=1.79;
        vis=flashRate*flashRate*(.42+.5*sin(tm*5.+flash.x*198.));
      }else if(profile<1.5){
        float elev=flash.w*2.-1.;
        float radius=2.14+.16*sin(phase*13.8);
        loc=radius*vec3(sqrt(max(.0,1.-elev*elev))*cos(ang),elev,sqrt(max(.0,1.-elev*elev))*sin(ang));
        loc.xz+=wind*.013*phase;
        vis=flashRate*flashRate;
      }else{
        float age=phase*phase;
        float space=profile<2.5?1.32:.79;
        loc+=direction*(.017+age*space);
        loc.xz+=.043*wind*age;
        loc.y+=age*(.57-.92*phase);
        vis=birth.w*(1.-age)*(.36+.85*flash.w);
      }
      vec2 lateral=(modelViewMatrix*vec4(direction,0.)).xy;
      lateral/=max(.0001,length(lateral));
      vec2 front=vec2(-lateral.y,lateral.x);
      float lengthAxis=profile<1.5?1.28:(1.6+4.8*flash.w);
      mv=modelViewMatrix*vec4(loc,1.);
      mv.xy+=(front*position.x+lateral*position.y*lengthAxis)*size*length(modelViewMatrix[0].xyz)*2.;
    `,'attribute vec4 flash,birth;uniform float profile;',{profile:u(styleCode)});
    embers.frustumCulled=false;
    embers.material.blending=T.AdditiveBlending;
    if(strip){
      const attrs=strip.geometry.attributes;
      const pos=attrs.position.array,d=attrs.stroke.array,knots=attrs.position.count/2;
      push(()=>{
        for(let i=0;i<total;i++) {
          const k=Math.floor(flash[i*4+1]*knots);
          origin[i*4]=pos[k*6];
          origin[i*4+1]=pos[k*6+1];
          origin[i*4+2]=pos[k*6+2];
          origin[i*4+3]=d[k*4+1];
        }
        geometry.attributes.birth.needsUpdate=true;
      });
    }
  }
  function core(parent,radius=1,opts={}) {
    const {shield=0,black=0,hex=0}=opts;

    const rocky=cinematic&&!!recipe.rockyCore;
    const slices=detail?(cinematic?68:48):lod===3?20:32;
    const geo=rocky?new T.IcosahedronGeometry(radius,[12,9,6,4][lod]??9):new T.SphereGeometry(radius,slices,Math.floor(slices*.625));
    if(rocky){
      const attr=geo.attributes.position;
      for(let j=0;j<attr.count;++j){
        const x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j);
        const rock=1+.088*sin(x*11+seed)*sin(y*14-z*3)+.069*cos(y*7-x+z*24)+.041*sin(61*y+x*53-z*26);
        attr.setXYZ(j,x*rock,y*rock,z*rock);
      }
      geo.computeVertexNormals();
    }
    const orb=draw(geo,`
      vec3 v=normalize(vp);
      float edge=pow(1.-sat(dot(normalize(vn),normalize(ve))),1.45);
      float a1=atan(v.x,v.z+.00001);
      vec2 coord=vec2(a1*2.+tm,v.y*6.-tm*.4);
      float spirals=mist(rot(tm*.22+v.y*2.)*v.xz*4.5+v.y+vec2(tm*.21,v.y-tm*.28));
      float veins=.5+.5*sin(v.y*14.+a1*3.+turb*spirals*9.-tm*2.);
      float glint=pow(max(0.,dot(normalize(vn),normalize(vec3(-.32,.56,1.)))),40.);
      float pattern=0.;
      if(hex>.5){
        const vec2 S=vec2(1.,1.73205);
        vec2 grid=vec2(uv0.x*30.,uv0.y*15.);
        vec2 x=mod(grid,S)-S*.5;
        vec2 y=mod(grid+S*.5,S)-S*.5;
        vec2 g=abs(dot(x,x)<dot(y,y)?x:y);
        float dist=max(g.x,dot(g,vec2(.5,.866025)));
        pattern=ink(dist-.49,.016);
      }
      if(shield>.5) {
        float ring=exp(-28.*abs(length(v-vec3(.26,.26,.93))-fract(tm*.41)*2.));
        float scan=pow(.5+.5*sin(v.y*3.-tm*2.5),12.);
        float detail=pattern*(.3+.3*spirals+.42*scan);
        col=hue(.22+edge*.78+detail*.69+scan*.21+ring*.8+glint);
        a=.18+.69*edge+detail+.14*spirals+glint*.5+ring*.73+.05*veins;
      } else {
        float color=(.21+spirals*.56+.15*veins+.58*glint)*(1.-black);
        col=mix(hue(color),c0*.065,black)+c2*pow(edge,3.);
        col+=c1*edge*1.1;
      }
${cinematic?`
      vec2 sheet=v.xy*3.1+v.z*vec2(1.63,-1.37);
      float cloud=vapor(sheet*1.8-vec2(tm*.14,tm*.27));
      float striation=vapor(sheet*4.+cloud*2.7+tm*.41);
      float filigrain=noise2d(sheet*41.);
      float discharge=vein((sheet+.39*cloud)*4.3+tm*.16,28.);
      if(shield>.5){
        float arc=length(v-vec3(.26,.26,.93));
        float surge=abs(arc+.13*(cloud-.5)-fract(tm*.41)*2.);
        float front=exp(-surge*18.);
        float blast=pow(sat(1.-surge),8.)*discharge;
        float crackle=discharge*pow(sat(cloud*1.46),3.)*striation;
        float grain=step(.73,filigrain)*striation*edge;
        float mesh=pattern*(.09+.59*cloud*cloud+.79*front+.24*edge);
        float glancing=pow(edge,.63)*(.4+.47*cloud);
        float sparkle=pow(edge,4.)*2.;
        float charge=sat(mesh+.19*front+.57*blast+glancing+.48*crackle+.38*grain);
        col=plasma(.11+.83*charge+.23*edge+.25*discharge+.64*blast)+c2*(sparkle+.34*glint);
        a=.042+.49*mesh+.17*cloud*striation+.86*glancing+glint*.43+.33*crackle+.56*front+.42*blast;
      }else if(rock>.5){
        vec2 st=(vp.xy+vec2(.73,.45)*vp.z)*4.1;
        float coarse=vapor(st);
        float slag=vapor(st*3.3+coarse*2.2);
        float pit=vein(st*1.33+slag,28.);
        vec3 N=normalize(cross(dFdx(ve),dFdy(ve)));
        float diffuse=.09+max(0.,dot(N,normalize(vec3(-.5,.9,.8))));
        float temperature=smoothstep(.34,.8,coarse+.12*slag);
        float cracks=pit*smoothstep(.25,.65,coarse);
        float emission=sat(temperature*.91+cracks*.76+edge*.54)*.98;
        vec3 mineral=mix(vec3(.021,.017,.014),c0*.16,coarse)*diffuse*(.17+.91*slag);
        col=mineral+plasma(emission+.18)*emission*(.07+hotStone*1.63);
      }else if(nova>.5){
        float shell=pow(edge,1.32);
        float filament=vein(sheet*2.6+tm*.28+striation,21.);
        float impact=cloud*striation*1.47+.63*filament*striation;
        col=plasma(impact+.29+.45*shell);
        a=(.092+.18*cloud+.62*shell+.71*filament*striation)*smoothstep(.17,.57,cloud+.21*filament);
      }else{
        float whorl=vapor(rot(2.4*cloud+tm*.33)*sheet*1.78+vec2(.51,tm*.37));
        float plume=vapor(sheet*2.2+1.6*whorl+vec2(-tm*.28,.16));
        float fold=exp(-abs(plume-.57)*23.);
        float corona=sat(whorl*.53+striation*.33+fold*.35+.45*edge);
        col=mix(plasma(.21+corona),c0*.024+vec3(.003),black);
        col+=plasma(.57+edge*.41)*pow(edge,2.)*(.54+.71*cloud);
        a=black>.1?1.:sat(.51+plume+.4*discharge-edge*.31);
      }
`:''}
    `,parent,2,'','',{shield:u(shield),hex:u(hex),black:u(black),rock:u(rocky?1:0),hotStone:u(recipe.hotStone?1:0),nova:u(kind==='nova'||kind==='implosion'?1:0)});
    orb.material.side=T.FrontSide;
    return orb;
  }
  function swirl(parent,radius=1.5,count=3,tilt=.42) {
    ribbons(count,54,(i,f,t,wx,wz,set)=>{
      const phi=i*tau/count+t*(1.9+.3*hash(i))-f*4.7;
      const r=radius*(1+(cinematic?.04:.12)*sin(2*phi+t*.7+i*2.1));
      const a=cos(phi)*r,b=sin(phi)*r,ang=tilt*sin(3.84*i+.37*t+2);
      set(a,b*sin(ang)+.15*sin(t*2+i*4.1),b*cos(ang),(.08+.07*hash(i))*sin(PI*f)*(cinematic?.37:1),cinematic?.52:.9);
    },1,1,parent);
  }
  function pillar(parent=root,width=1.2,height=5.75,weight=1) {
    const ray=draw(new T.CylinderGeometry(width*.77,width, height,48,1,true),`
      float up=uv0.y;
      float face=abs(dot(normalize(vn),normalize(ve)));
      float v=.5+.5*cos(tau*uv0.x*19.+up*.17*turb*sin(tm*.7));
      float bands=pow(v,8.)*(.44+.56*sin(tau*uv0.x*5.-tm*1.4));
      float pulse=.5+.5*sin(up*6.-tm*2.);
      float rays=pow(face,6.);
      float core=pow(face,24.);
      col=hue(.21+.31*rays+.38*core+.28*bands+.1*pulse);
      a=(.14+rays*.34+core*.55+bands*.29+pulse*.11)
        *smoothstep(.06,.68,face)*(1.-smoothstep(.62,1.,up));
${cinematic?`
      float n=vapor(vec2(uv0.x*95.+variation+sin(up*7.-tm)*.5,up*3.6-tm*.48));
      float thread=vapor(vec2(uv0.x*188.+6.*n,up*1.6-tm*.68));
      float ribbon=pow(thread,3.)*4.;
      float charge=.23*n+.54*ribbon+.63*core;
      a*=.68*(.21+1.31*thread)*smoothstep(.28,.71,n)+.18*core;
      col=plasma(charge+.2*up);
`:''}
    `,parent,3);
    ray.material.side=T.FrontSide;
    ray.position.y=height/2;
    push((t,wx,wz)=>{
      const w=1+.07*sin(t*3.1)+.035*sin(8*t);
      ray.scale.set(w,1,w);
      ray.rotation.y=t*.27;
      const rx=.003*wz,rz=-.003*wx;
      ray.rotation.x=rx;ray.rotation.z=rz;
      ray.position.x=-rz*height*.5;ray.position.z=rx*height*.5;
      opacity(ray,weight);
    });
    return ray;
  }
  function portal() {
    const slit=!!recipe.slitGate,flat=!!recipe.horizontalGate;
    const gate=child();
    gate.position.y=flat?.17:2.17;
    gate.rotation.x=flat?-PI/2:-.12;
    gate.scale.x=slit?.36:flat?1:.79;
    const aperture=plane(4.5,`
      vec2 v=p;
      float m=mist(rot(tm*.6)*p*3.1+vec2(tm*.14,.0));
      float dist=r+.056*(m-.5)*turb;
      float k=atan(p.y,p.x+.00001);
      vec2 q=rot(4.*r+tm*.56+1.25*m*turb)*v;
      float waves=mist(vec2(q.x*4.,q.y*3.)+vec2(0.,tm*.53));
      float wisps=sin(k*4.+dist*22.+tm*3.+turb*waves*9.)*.5+.5;
      float rift=smoothstep(.0,.85,dist);
      float halo=exp(-19.*abs(dist-.767));
      float peak=ink(dist-.765,.008);
      float filaments=pow(wisps,4.)*waves;
      float sh=hsh(floor(q*64.));
      float dots=step(.987,sh)*ink(length(fract(q*64.)-.5),.09);
      col=hue(.14+waves*.42+filaments*.29+rift*.13+halo*.38+peak*.38);
      col=mix(c0*.08,col,smoothstep(.03,.78,dist));
      col+=c2*(dots*.93+peak*.6);
      a=(1.-smoothstep(.72,.79,dist))+.7*halo*(1.-smoothstep(.9,1.,r));
    `,gate,1);
    const rim=seal(gate,4.59,false,-1); rim.rotation.set(0,0,0);rim.position.set(0,0,.01);
    if(slit)rim.visible=false;
    const ring=child(gate);ring.rotation.x=PI/2;
    swirl(ring,1.9,slit?3:5,.16);
    push((t,wx,wz)=>{
      const f=wrap(t,3.8,.24);
      const expand=recipe.pulseGate?ease(f*3.8)*(1-ease((f-.72)*4)):.97+.015*sin(3*t);
      gate.scale.set((slit?.36:flat?1:.79)*expand,expand,expand);
      gate.rotation.z=.026*wx*sin(.74*t)+.019*wz;
      if(recipe.flickerGate)opacity(aperture,.86+.13*sin(t*19));
    });
    pool(5);
  }
  function orb() {
    const dark=!!recipe.darkOrb,eclipse=kind==='eclipse';
    const assembly=child();
    const radius=eclipse?1.52:dark?1.05:recipe.wideOrb?1.45:1.04;
    const o=core(assembly,radius,{black:dark||recipe.eclipseCore?1:0,shield:recipe.fluidOrb?1:0});
    if(recipe.eyeOrb){
      const gaze=child(assembly);
      const pupil=plane(1.43,`
        float s=atan(p.y,p.x+.0001);
        float iris=.4+.2*cos(s*44.+2.*tm)+.12*sin(s*65.)+.13*cos(16.*r);
        float slit=length(p*vec2(2.5,1.));
        float highlight=length(p-vec2(-.18,.27));
        col=mix(c0*.06,hue(iris+.24),smoothstep(.42,.48,slit));
        col+=c2*(1.-smoothstep(.07,.1,highlight));
        a=1.-smoothstep(.74,.88,r);
      `,gaze,5);
      pupil.position.z=radius;
      push(t=>{gaze.rotation.set(-.31+.12*sin(t),.27*sin(t*1.6),.04*cos(t))});
    }
    const halo=glint(assembly,0,0,0,radius*4.8);
    halo.renderOrder=1;
    if(eclipse||dark){
      const accretion=plane(radius*3.8,`
        float k=atan(p.y,p.x+.00001);
        float turbulence=mist(8.*rot(r*4.+tm*.24)*p+vec2(.0,tm*.88));
        float w=sin(k*41.+tm*3.+r*7.+turbulence*6.)*.5+.5;
        float line=exp(-abs(r-.548)*26.);
        col=hue(line*.94+turbulence*.5);
        a=step(.48,r)*sat(line+pow(w,3.)*turbulence*.72+
            .18)* (1.-smoothstep(.57,.84+.16*turbulence,r));
      `,assembly,1);
      accretion.rotation.x=-.31;
      if(dark&&!eclipse){
        const disk=child(assembly);disk.rotation.z=.28;
        swirl(disk,1.7,8,.13);
      }
    }else{
      swirl(assembly,radius*1.41,recipe.swirlArms??3,.88);
      const orbitRing=seal(assembly,radius*3.2,false,-1);
      orbitRing.rotation.x=.42;
      suspension(assembly,0,120);
      const stars=recipe.orbitStars?5:2;
      for(let i=0;i<stars;i++){
        const s=child(assembly);core(s,.12+i*.02);
        glint(s,0,0,0,1.3,.24);
        push(t=>{
          const a=t*(1.9+.3*(i%2))+i*tau/stars;
          s.position.set(1.69*cos(a),.75*sin(a*2),1.69*sin(a));
        });
      }
    }
    push((t,wx,wz)=>{
      assembly.position.set(.03*wx*cos(.81*t),2.34+.16*sin(.7*t+1),.03*wz*sin(.74*t));
      o.rotation.y=.53*t; assembly.rotation.z=.11*sin(.4*t);
      opacity(halo,.68+.23*sin(t*2.7));
      assembly.scale.setScalar(1+.033*sin(t*3));
      if(recipe.stoneOrb){
        const k=wrap(t,3.8,.4);
        assembly.position.set((k-.5)*5.92,radius+.03,.0);
        assembly.rotation.z=-k*tau;
        assembly.scale.setScalar((recipe.growingOrb?.44+.86*k:1)*ease(k*7)*(1-ease((k-.85)*7)));
      }
    });
    pool();
  }
  function shield() {
    const hex=!!recipe.hexShield;
    const disc=!!recipe.discShield,dome=!!recipe.domeShield;
    const holder=child(),copies=recipe.shieldCopies??1;
    holder.position.y=dome?.45:1.94;
    const r=copies>1?1.1:dome?2.36:2.03;
    for(let i=0;i<copies;i++) {
      const field=child(holder);
      core(field,r,{shield:1,hex:hex?1:0});
      core(field,r*1.045,{shield:1,hex:hex?0:1});
      if(disc){
        const ring=seal(field,r*2,true);
        ring.rotation.x=0;ring.position.set(0,0,r+.01);
        field.scale.z=.16;
        const a=tau*i/copies;
        field.rotation.y=a;
        if(copies>1)field.position.set(1.52*sin(a),0,1.52*cos(a));
      }
    }
    if(!disc){swirl(holder,r*1.03,3,.68);suspension(holder,1,390)}
    else{suspension(holder,1,160)}
    if(recipe.clockIcon)icon('clock');
    pool();
    const ring=seal(root,dome?4.95:3.64,false);
    push((t,wx,wz)=>{
      const shift=wrap(t,3,.16);
      const size=recipe.dismissShield?pow(1-shift,1.6)+.02:1;
      holder.scale.setScalar(size);
      holder.rotation.y=copies>1?.57*t:0;
      opacity(ring,.66+.25*sin(2*t));
      ring.scale.setScalar(1+.035*sin(2.4*t));
    });
  }
  function beam() {
    if(kind==='laser'){
      const prism=!!recipe.prismLaser,n=prism?5:3;
      ribbons(n,42,(i,u,t,wx,wz,set)=>{
        const a=(u*12.-t*8)+tau*i/n;
        const r=i===0?0:prism?(i-2.5)*u:.25*sin(PI*u);
        set((u-.5)*5.8,2.1+(u-.5)*.8+(prism?r:r*sin(a))+.012*wx*sin(9*u+t),r*cos(a)*.5+wz*.047*sin(u*PI),
          (i===0?.44:.102)*(1+.12*sin(34*u+6*t)), .95);
      });
      glint(root,-2.74,1.72,0,3.7,1);glint(root,2.8,2.5,0,2.8,.7);
      return;
    }
    const loot=!!recipe.lootBeam;
    if(!mod&&recipe.sunbeamRays){
      const rays=recipe.sunbeamRays;
      for(let j=0;j<rays;++j){
        const sun=child(),tilt=.64+(recipe.reverseRayTilt?-.28:.16)*hash(j);
        sun.position.set((j/(rays-1)-.5)*3.76,0,hash(j+5)*2.-1.);
        const b=pillar(sun,.32+hash(j+8)*.67,7.85,.49);
        push((t,wx,wz)=>{
          sun.rotation.z=tilt+.026*sin(t*.71+j)+.011*wx;
          sun.rotation.x=.021*wz;
          opacity(b,.33+.17*sin(t*.73+j));
        });
      }
      pool();return;
    }
    const multiple=!!recipe.multiBeam,n=multiple?6:1;
    for(let i=0;i<n;++i){
      const c=child();if(i)c.position.set(1.9*cos(i*tau/(n-1)),0,1.9*sin(i*tau/(n-1)));
      pillar(c,i?.46:loot?.39:1.1,5.7,mod?.67:1);
      if(!i&&!mod)glint(c,0,.33,0,3.8,.61);
    }
    pool(4.87);
    if(mod)return;
    if(loot){
      const token=draw(new T.OctahedronGeometry(.27),`
        col=hue(.61+normalize(vn).x*.36+.12*sin(4.*tm));
      `,root,5);
      token.scale.y=1.36;token.material.depthWrite=true;
      push(t=>{token.rotation.y=t*1.6;token.position.y=1.03+.16*sin(2*t)});
    }
    const m=3+Math.round(4*density);
    ribbons(m,42,(i,u,t,wx,wz,set)=>{
      const phase=t*(1.1+hash(i)*.67)+i*tau/m;
      const a=phase+u*5.2;
      const width=(loot?.31:1)*(.51+hash(i)*.72);
      set(width*cos(a)+wx*.022*u,.04+5.25*u,width*sin(a)+wz*.022*u,.05+.06*hash(i+1),sin(PI*u)*.8);
    },1,1);
    if(!loot)waves(2,2.43);
  }
  function ritual() {
    if(!mod&&recipe.coronetSigil){
      coronet({draw,glint,pool,push,root,child,opacity,filaments,suspension,recipe});
      return;
    }
    const heal=kind==='heal',runes=kind==='runes';
    const up=!mod&&!!recipe.uprightSigil;
    const style=child();
    if(up){style.rotation.x=1.27;style.position.y=2.24}
    const emblem=recipe.sigilEmblem??'';
    const glyph=seal(style,mod?4.36:4.7,!emblem&&(runes||heal),1,recipe.runeGrow?3.7:0);
    if(mod)return;
    if(emblem) icon(emblem);
    if(runes||heal)inscription({draw,parent:style,recipe,hash,heal,up});
    suspension(root,0,350);
    pool(5.36);
    if(up) {
      glint(style,0,0,0,3.44,.37);
      const g=seal(style,recipe.wideInnerSeal?3.7:2.85,false,-1);
      g.position.y=.23;
      push((t,wx,wz)=>{style.rotation.z=wx*.018;style.position.y=2.28+.11*cos(t*1.9)+wz*.011});
    }
    if(!up) {
      pillar(root,1.84,3.8,.37);
      const m=Math.max(2,Math.round((runes?3:6)*density));
      const down=!!recipe.descendingSigil;
      const profile=runes?0:heal?1:seed%4+2;
      filaments({
        parent:root,count:m,path:`
          vec4 evaluatePath(float t,float v,out float light) {
            float phase=fract(strand.x+t*(.24+.17*strand.w));
            float height=descending>.5?1.-phase:phase;
            float theta=TAU_*strand.x+t*1.28-v*3.64;
            float r=1.16+.47*strand.z+.17*sin(t+v*6.);
            float h=.13+3.69*height-.75*(v-.5)*(1.-2.*descending);
            if(profile>1.5 && profile<2.5){
              r*=.7+.35*bell(v);h=.21+3.61*v;
              theta+=2.72*sin(phase*TAU_);
            }else if(profile>2.5 && profile<3.5){
              r+=.33*sin(v*4.7+strand.y+t);
              h=.23+3.63*bell(v)*(.53+.47*strand.z);
            }else if(profile>3.5 && profile<4.5){
              h=.14+4.*v;
              r*=.57+.56*bell(1.-v);
              theta=TAU_*strand.x+t*.62+1.57*bell(v);
            }else if(profile>4.5){
              h=.39+1.73*bell(v)+1.2*phase;
              r+=.37*sin(v*6.+t);
              theta+=3.8*phase;
            }
            vec3 loc=vec3(r*cos(theta),h,r*sin(theta));
            loc.xz+=.033*wind*h;
            float width=(.083+.098*strand.w)*bell(v);
            light=.79*bell(phase)*smoothstep(.0,.21,h);
            return vec4(loc,width);
          }`,
        data:i=>[i/m,hash(127+i),hash(83+i),hash(113+i)],
        specs:{descending:+down,profile},knots:56,spray:detail?137:0,age:.72,speed:.51
      });
    }
    push(t=>{glyph.scale.setScalar(.97+.026*sin(t*1.7))});
  }
  function icon(name){
    const code={
      skull:`
        vec2 q=vec2(abs(p.x),p.y);
        float face=max(length((q-vec2(.0,.17))*vec2(1.,1.09))-.77,-q.y-.41);
        float jaw=max(q.x-.46,abs(q.y+.5)-.28);
        float teeth=max(q.y+.59,abs(fract(q.x*4.+.55)-.5)-.07);
        float hole=length(rot(.4)*(q-vec2(.32,.08))*vec2(.87,1.1))-.19;
        float nose=q.x+abs(q.y+.27)*.62-.104;
        float empty=min(teeth,min(hole,nose));
        float d=min(face,jaw);
        col=mix(c0*.18,hue(.73+.19*q.y),smoothstep(-.02,.0,empty));
        col=mix(c0*.38,col,1.-smoothstep(-.03,.0,d));
        a=1.-smoothstep(.032,.048,d);
      `,
      heart:`
        vec2 q=p*1.16;
        float d=length(vec2(q.x,q.y+.24-.72*sqrt(abs(q.x))))-.84;
        col=hue(.37-d*.83+.17*q.y);
        a=1.-smoothstep(-.01,.01,d);
      `,
      clock:`
        float ang=atan(p.x,p.y+.00001);
        float speed=1.+.25*variation;
        float longHand=max(abs((rot(tm*speed)*p).x)-.023,abs((rot(tm*speed)*p).y-.31)-.32);
        float shortHand=max(abs((rot(.144*tm*speed+2.)*p).x)-.04,abs((rot(.144*tm*speed+2.)*p).y-.23)-.23);
        float ticks=ink(fract(ang*12./tau+.5)-.5,.043)*step(.69,r)*step(r,.81);
        float lines=ink(r-.89,.018)+ticks+1.-smoothstep(-.005,.008,min(shortHand,longHand));
        col=hue(.09+.79*lines);a=lines+.41*step(r,.92);
      `,
      mark:`
        float circle=ink(r-.7,.04)+ink(r-.18,.032);
        float mark=step(.49,r)*step(r,.97)*ink(min(abs(p.x),abs(p.y)),.0625);
        a=sat(circle+mark)+.28*step(r,.68);col=hue(.12+.86*(circle+mark));
      `,
      shield:`
        vec2 q=vec2(abs(p.x),p.y);
        float s=max(max(q.x-.66,q.y-.85+.39*q.x),-q.y-.85+.84*q.x*q.x);
        float seam=abs(p.x-.12*sin(7.*p.y));
        col=mix(hue(.64+.17*s+.22*p.y),c2,ink(s+.13,.038));
        a=step(s,.0)*smoothstep(.018,.05,seam);
      `,
      cross:`
        float d=min(max(abs(p.x)-.13,abs(p.y)-.91),max(abs(p.y-.18)-.14,abs(p.x)-.67));
        col=hue(.7-.26*d+.16*sin(4.*tm));
        a=1.-smoothstep(.0,.019,d);
      `
    }[name];
    const item=plane(name==='clock'?3.74:2.63,cinematic?code+`
      float erosion=vapor(uv0*19.+vec2(tm*.24,1.));
      float detail=vein(p*8.+erosion,28.);
      a*=.61*erosion+.31*detail+.28;
      col=mix(col,plasma(.71+detail*.32),.58*detail)*(.27+.84*erosion+.22*detail);
    `:code,root,6);
    item.rotation.x=-.31;
    push((t,wx,wz)=>{
      item.position.set(wx*.025,2.24+.095*sin(t*2.7),.24+wz*.032);
      item.scale.setScalar(name==='heart'?1+.19*pow(.5+.5*sin(6.7*t),6):1+.02*sin(t*2.3));
    });
    if(name==='heart')glint(root,0,2.24,0,4,.27);
  }
  function wings() {
    const phoenix=recipe.wingStyle==='phoenix';
    spanFeathers({recipe,draw,root,detail,hash,filaments});
    if(phoenix){
      ribbons(7,28,(i,f,t,wx,wz,set)=>{
        const a=t*3.8+i*1.81+f*5.2;
        set((i-3)*.33*f+wx*.1*f,2.38-2.27*f,.33*sin(a)*f+wz*.21*f,.19*sin(PI*f));
      },1,1);
    }
    if(recipe.wingStyle!=='boots'){
      glint(root,0,2.18,0,4.32,.42);
      const crown=seal(root,1.56,false);
      push(t=>{crown.position.y=3.12+.09*sin(2.4*t)});
    }
    pool();
  }
  // One reaction front in the contact plane, evaluated in local seconds. It remains
  // attached to the named point of contact even while stepping backwards.
  function pressure(at,x,y,z,size,duration=.43){
    if(mod||recipe.loop||recipe.shieldMode==='still')return
    const ground=(kind==='quake'||kind==='crack')&&y<1||kind==='meteor'
    const lens=draw(new T.PlaneGeometry(size,size),`
      float age=contactAge;
      float theta=atan(p.y,p.x+.00001);
      float noiseS=mist(6.6*p+vec2(age*1.6,variation));
      float front=r-.82*sqrt(age)+.094*(noiseS-.51);
      float edge=ink(front,.018+.017*noiseS);
      float fine=ink(front+.061+.015*noiseS,.007);
      float shell=exp(-abs(front)*8.);
      float rays=pow(.5+.5*cos(theta*27.+noiseS*8.6),13.);
      float core=exp(-5.4*r)*pow(1.-age,3.)*2.7;
      float cloud=.37*shell*(noiseS+.71*rays);
      a=(edge*.54+fine*.36+cloud+core)*(1.-age)*(1.-smoothstep(.74,1.,r));
      col=hue(.47+.41*edge+.25*rays+.56*core);
      ${cinematic?`
      float debris=vein(p*13.4+noiseS*2.1,19.)*shell;
      a+=debris*.45*(1.-age)*(1.-smoothstep(.74,1.,r));
      col=plasma(.38+.41*edge+.38*debris+.4*cloud+.41*core);
      `:''}
    `,root,6,ground?'':`
      mv=modelViewMatrix*vec4(0.,0.,0.,1.);
      mv.xy+=position.xy*length(modelViewMatrix[0].xyz);
    `,'',{contactAge:u(0)});
    lens.material.blending=T.AdditiveBlending
    lens.position.set(x,ground?.063:y,z)
    if(ground)lens.rotation.x=-PI*.5
    if(kind==='slash')opacity(lens,recipe.softSlashPressure?.26:.53)
    lens.frustumCulled=false
    push(t=>{
      const age=(t-at*(recipe.duration||1))/duration
      lens.visible=age>=0&&age<1
      lens.material.uniforms.contactAge.value=clamp(age)
    })
  }
  function shock() {
    stellarShock({recipe,draw,glint,child,pool,push,root,filaments,detail,opacity,hash});
    if(recipe.clockIcon)icon('clock');
  }
  function fractures() {
    const quake=kind==='quake',vertical=!!recipe.verticalCrack;
    const g=child();
    if(vertical){g.rotation.x=PI*.41;g.position.y=2.36}
    const n=recipe.twinCrack?2:5+seed%4;
    ribbons(2*n,14,(i,u,t,wx,wz,set,j)=>{
      const branch=i>=n,s=i%n;
      const cycle=wrap(t,3.66,.25),f=ease(cycle*4);
      const a=s*tau/n+.5*hash(s+7),r=(branch?.43+.57*u:u);
      const split=branch?.57*u:0;
      const twirl=(hash((branch&&j?i:s)*65+((branch?6:0)+j))-.5)*.55*sin(r*PI);
      const d=(1.72+.65*hash(s))*r;
      const thickness=(1-r)*(.088+.065*hash(i))*(branch?.65:1);
      set(d*cos(a+split+twirl),.041+.01*sin(t+2*s),d*sin(a+split+twirl),thickness,ease((f-r)*9)*(1-ease((cycle-.8)*5)));
    },1,2,g);
    if(cinematic){
      const nicks=plane(5.73,`
        float open=smoothstep(.07,.38,fract(tm/3.66+.25));
        float keep=1.-smoothstep(.84,1.,fract(tm/3.66+.25));
        float m=vapor(p*9.+variation);
        float split=vein(p*6.2+1.25*m,45.);
        float rough=vein(p*17.+.5*m,57.);
        float grains=noise2d(p*129.);
        float fault=(split+.47*rough)*smoothstep(.21,.56,m);
        a=(fault+.29*m)*keep*(1.-smoothstep(.022,.94*open+.06,r));
        col=mix(vec3(.01,.008,.006),plasma(.35+.37*m+grains*.26),max(.01,fault));
      `,g,1);
      nicks.rotation.x=-PI/2;nicks.position.y=.02;
      if(!mod)suspension(g,0,175);
    }else if(!mod){suspension(g,0,90)}
    const spark=glint(g,0,.14,0,2.8,.7);
    push(t=>{opacity(spark,.35+.55*ease(wrap(t,3.66,.25)*4)*(1-ease((wrap(t,3.66,.25)-.72)*4)));});
    if(!mod&&!vertical&&quake)waves(2,2.48,2.36);
    if(quake){
      const n=Math.max(9,Math.round((cinematic?115:40)*density)),geo=new T.DodecahedronGeometry(1,cinematic&&detail?1:0);
      if(cinematic){
        const attr=geo.attributes.position;
        for(let i=0;i<attr.count;i++){
          const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
          const warp=.86+.19*sin(7.31*x-4.3*y+6.84*z);
          attr.setXYZ(i,x*warp,y*warp,z*warp);
        }
        geo.computeVertexNormals();
      }
      const rocks=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:colors[0],flatShading:true,roughness:.83}),n);
      const dummy=new T.Object3D();
      for(let i=0;i<n;++i)rocks.setColorAt(i,new T.Color(colors[0]).lerp(new T.Color(colors[2]),hash(i)*.5));
      rocks.material.color.set(0xffffff);rocks.frustumCulled=false;root.add(rocks);
      push((t,wx,wz)=>{
        for(let i=0;i<n;++i){
          const a=tau*i/n+t*.06,r=.51+hash(i)*1.52,f=wrap(t,1.73,hash(i+22)),h=4*f*(1-f);
          const s=cinematic?.019+.38*pow(hash(i+4),4):.11+.29*hash(i+4);
          dummy.position.set(r*cos(a)+wx*.029*h,h*(1.22+1.94*hash(i+5))-.31,r*sin(a)+wz*.029*h);
          dummy.rotation.set(i+t,f*3,2*t+i);
          dummy.scale.set(s*.8,s,s*.86);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
        }
        rocks.instanceMatrix.needsUpdate=true;
      });
    }
  }
  function lightning() {
    const horizontal=!!recipe.horizontalLightning,ground=!!recipe.groundLightning;
    const n=mod?1:recipe.quadLightning?4:2;
    const main=n*(mod?3:6),stride=detail?32:16;
    const points=new Float32Array(n*(stride+1)*3);
    const zig=(a,k,t)=>hash(a*169+k*253+t*31)-.5;
    const shock=glint(root,horizontal?2.36:0,ground?.14:horizontal?2.06:.31,0,3.8,.78);
    push((t,wx,wz)=>{
      const time=Math.floor(t*7);
      opacity(shock,.36+.56*hash(time+8));
      for(let i=0,v=0;i<n;++i){
        const phi=tau*i/n+sin(t*.72);
        for(let j=0;j<=stride;++j){
          const f=j/stride;
          const weight=sin(PI*f)*turbulence;
          const dx=(zig(i,j,time)*.83+.44*sin(9*f+time+i))*weight;
          const dz=(zig(i+2,j,time)*.94+.34*cos(9*f+time+i))*weight;
          const spread=(i===0?0:1.55)*(recipe.evenLightningSpread?1:f);
          points[v++]=horizontal?5.4*(f-.5):dx+spread*cos(phi)+wx*.046*f;
          points[v++]=ground?.12+.06*abs(dx):horizontal?2.12+dx+.36*i:5.63*f;
          points[v++]=spread*sin(phi)+dz+wz*.052*f+(ground?5.1*(f-.5):0);
        }
      }
    });
    ribbons(main,stride,(i,f,t,wx,wz,set,j)=>{
      const trunk=i%n,branch=Math.floor(i/n),step=Math.floor(t*7);
      const idx=(trunk*(stride+1)+(branch?2+Math.floor(hash(i+step)*(stride-5)):j))*3;
      const a=i*2.7+step;
      const k=branch?f*(.65+1.36*hash(i+step)):0;
      const x=cos(a)*k+(branch?.5*zig(i,j,step)*turbulence*sin(PI*f):0);
      const z=sin(a)*k+(branch?.7*zig(i+8,j,step)*turbulence*sin(PI*f):0);
      const width=(branch?.073*(1-f):trunk===0?.207:.126)*(.88+.43*hash(j+step+2));
      set(points[idx]+x,points[idx+1]-(ground?0:k*.66),points[idx+2]+z,width,
        (.58+.39*hash(step+i))*(branch?1-f*.65:1));
    },mod?.69:1);
    if(!horizontal&&!mod)waves(2,2.52,1.94);
  }
  function cuts(){
    const x=!!recipe.crossSlash||!!recipe.flurrySlash,claws=!!recipe.clawSlash,jabs=!!recipe.jabSlash;
    const ring=!!recipe.ringSlash,vertical=!!recipe.verticalSlash;
    const n=recipe.flurrySlash?16:claws||recipe.tripleJab?3:x?2:1;
    const period=recipe.slowSlash?1.74:1.28+hash(22)*.39;
    const pivot=child();
    pivot.position.y=2.27; pivot.rotation.x=ring?.12:claws?.09:.26;
    const tracking=n===1&&!recipe.noSlashTrack?attach():null;
    const scale=recipe.wideSlash?1.22:claws?.61:recipe.flurrySlash?.39:1;
    const whip=!!recipe.whipSlash;
    const loopArc=ring||!!recipe.loopSlash;
    const angle=j=>recipe.flurrySlash?j*1.168:vertical?1.39:claws?.84:x?(j?-.76:.76):whip?.14:.39+hash(15)*.27;
    const layers=recipe.flurrySlash?2:detail?5:3;
    filaments({
      parent:pivot,path:slashPath,count:layers*n,knots:detail?94:60,solids:n,
      spray:recipe.flurrySlash?860:495,age:.61,speed:whip?1.14:2.26,
      data:i=>{
        const j=i%n,band=Math.floor(i/n);
        return [angle(j),recipe.flurrySlash?.164*(j%5)+.011*Math.floor(j/5):(claws?.04*j:.164*j),band,hash(i+76),j,0,0,0];
      },
      specs:{period,looping:+!!recipe.loop,thrust:+jabs,claws:+claws,loopArc:+loopArc,whip:+whip,
        storm:+!!recipe.flurrySlash,crescent:+!!recipe.crescentSlash,thickness:scale,heightStep:0}
    });
    // CPU side only samples the leading edge for user-attached emitters.
    if(tracking){
      const theta=angle(0), tip=new T.Vector3();
      const position=(f,u,t,to)=>{
        const travel=ease(f/.56);
        const sweep=(-.82+travel*1.68-u*.91)*PI;
        let x=sin(sweep)*2.58,z=cos(sweep)*2.58,y=0;
        if(jabs){x=6.28*(travel-.5)-u*2.83;y=.09*sin(u*6);z=.49*sin(t*5+u)}
        if(whip){x=(travel-.49)*2.1+2.67-5.73*u;z=.67*sin(u*10-t*5);y=1.17*sin(u*8.15-t*6.6)*sin(2.84*u)}
        if(recipe.crescentSlash){x=sin((.5-u)*2.73)*2.36;y=cos((.5-u)*2.73)*2.53-1.6;z=3-5.4*ease((f-.32)/.68)}
        if(loopArc)to.set(x,.27*sin(sweep*2),z);
        else to.set(x*cos(theta)-y*sin(theta),x*sin(theta)+y*cos(theta),z);
        to.applyQuaternion(pivot.quaternion).add(pivot.position);
      };
      push(t=>{
        const f=recipe.loop?wrap(t,period,.271):t/period+.271;
        position(f,0,t,tracking.point);position(f,.01,t,tip);
        tracking.back.copy(tip).sub(tracking.point).normalize();
        tracking.strength=ease((f-.035)/.195)*(1-ease((f-.54)/.54))*.76;
      });
    }
    const burst=glint(pivot,0,0,.2,3.72,.69);
    if(cinematic&&tracking){
      const edge=glint(root,0,0,0,2.1,1.3);
      push(t=>{edge.position.copy(tracking.point);opacity(edge,tracking.strength*(.82+.17*sin(t*16.1)))});
    }
    push(t=>{opacity(burst,pow(sin(PI*wrap(t,period,.12)),8))});
  }
  function armament(parent,hammer=false){
    return forgedWeapon(draw,parent,recipe,detail,hammer);
  }
  function projectiles(){
    const sword=!!recipe.swordProjectile;
    const fall=kind==='meteor',arrow=!!recipe.arrowProjectile;
    const many=!!recipe.showerProjectiles;
    const m=many?Math.max(3,Math.round(9*density)):(recipe.projectileCount??1);
    const period=fall?1.39+hash(23):2.32+hash(47)*.44;
    const size=sword?(many?.53:recipe.largeSword?1.21:.91):(many?.37:1)*(arrow?1.05:recipe.largeBoulder?.82:.57);
    const targets=Array.from({length:m},()=>new T.Object3D());
    const carrier=targets[0],parts=[];
    let arrowBody=null;
    {
      if(sword){
        armament(carrier,!!recipe.hammerWeapon);
      }else if(arrow){
        arrowBody=fletchedArrow(draw,carrier,recipe,detail);
      }else{
        const o=core(carrier,recipe.slimCore?.57:.87,{black:recipe.darkCore?1:0});
        if(recipe.elongatedCore)o.scale.x=1.84;
      }
    }
    // One instance buffer per component, regardless of shower density.
    if(m>1){
      for(const obj of [...carrier.children]){
        obj.updateMatrix();
        const mesh=new T.InstancedMesh(obj.geometry,obj.material,m);
        mesh.renderOrder=obj.renderOrder;
        mesh.frustumCulled=false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        root.add(mesh);carrier.remove(obj);
        parts.push({mesh,local:obj.matrix});
      }
    }
    root.add(carrier);
    const star=glint(carrier,arrow?.33:0,0,0,arrow?1.38:3.58,arrow?.23:.51);
    const tracking=m===1?attach():null;
    const soloFlight=tracking&&kind==='projectile'&&!mod;
    if(soloFlight)carrier.name='Flight anchor';
    const bounce=!!recipe.reboundPath,lead=recipe.heavyTripleMeteor?-3.8:recipe.steepMeteor?2.36:(recipe.flatProjectile||sword)?.08:1.95;
    const local=new T.Matrix4();
    function path(i,f,wx,wz,to){
      if(fall){
        const spread=many?hash(i)*3.9-1.95:0;
        const length=6.1+hash(i+4)*.68;
        to.set(spread+(f-.9)*lead+wx*f*.091,length*(1-f),wz*f*.105+(many?3.4*hash(i+93)-1.7:0));
        if(recipe.ringMeteor)to.set(1.75*cos(i*tau/m),length*(1-f),1.75*sin(i*tau/m));
      }else{
        const h=bounce?abs(sin(tau*f*1.5))*(2.99-.89*f)-.9:sin(PI*f)*(1.12+.55*hash(i+7));
        const offset=m>1?(hash(i+8)-.5)*2.21:0;
        to.set((f-.5)*6.92,1.31+offset+h+.018*wx*f,.41*sin(tau*f)+wz*f*.11+offset*.55);
      }
    }
    const p1=new T.Vector3();
    const recycle=!!(recipe.loop||m>1||mod);
    const contact=fall?.41:recipe.earlyContact?.42:.79;
    const distanceAtHit=fall?.88:.89;
    const phase=(i,t)=>{
      if(recycle)return wrap(t,period,.47+i*(recipe.ringMeteor?.021:.61803));
      const p=t/period;
      if(bounce)return p<.19666667?p/.59:p<.86333333?1/3+(p-.19666667)*.5:2/3+(p-.86333333)/.41;
      const r=clamp(p/contact);
      return (r*.82+.18*r*r)*distanceAtHit+max(p-contact,0)*1.3;
    };
    const flight=new T.Vector3(1,0,0);
    // At handoff the visible arrow takes the nocked shaft's length and its
    // tip sits on the grip socket. Fade into the authored curve over launch.
    // Standalone playback, looping showers and impacts keep their own scale.
    let handoff=0,authoredScale=0;
    if(arrowBody&&soloFlight&&!recycle){
      arrowBody.geometry.computeBoundingBox();
      const {min:tail,max:tip}=arrowBody.geometry.boundingBox;
      const length=.96/(tip.x-tail.x);
      group.userData.setArrowRelease=active=>{
        const weight=active?handoff:0;
        carrier.scale.setScalar(authoredScale+length*weight);
        arrowBody.position.x=-tip.x*weight;
        star.position.x=.33*(1-weight);
      };
    }
    push((t,wx,wz)=>{
      for(let i=0;i<m;i++){
        const f=phase(i,t);
        path(i,f,wx,wz,targets[i].position);path(i,f+.001,wx,wz,p1);
        p1.sub(targets[i].position);
        targets[i].quaternion.setFromUnitVectors(flight,p1.normalize());
        targets[i].scale.setScalar(size*(.001+ease(f*7)*(1-ease((f-.83)*5.99))));
        if(arrowBody&&soloFlight&&!recycle){
          handoff=1-ease(f*7);
          authoredScale=carrier.scale.x;
          arrowBody.position.x=0;
          star.position.x=.33;
        }
        if(tracking){
          tracking.point.copy(targets[i].position);
          tracking.back.copy(p1).normalize().negate();
          tracking.strength=targets[i].scale.x*(arrow?.85:1.55);
        }
        if(m>1){
          targets[i].updateMatrix();
          for(const part of parts)part.mesh.setMatrixAt(i,local.multiplyMatrices(targets[i].matrix,part.local));
        }
      }
      for(const part of parts)part.mesh.instanceMatrix.needsUpdate=true;
      opacity(star,.84+.11*sin(t*11));
    });
    const tail=detail?(many?4:7):3;
    filaments({
      path:flightPath,count:m*tail,spray:many?550:330,age:fall?.43:.76,speed:fall?2.36:.83,knots:52,
      specs:{period,gravity:+fall,lean:lead,tipSize:size,bodyWidth:arrow?.21:sword?.39:.89,
        circle:+!!recipe.ringMeteor,contact,recycle:+recycle,rebound:+bounce,distanceAtHit,tailLife:arrow?.58:.54,shaft:+arrow},
      data:i=>{
        const j=i%m,k=Math.floor(i/m);
        const h=fall?6.1+hash(j+4)*.68:1.12+.55*hash(j+7);
        const off=fall?(many?hash(j)*3.9-1.95:0):m>1?(hash(j+8)-.5)*2.21:0;
        const x=recipe.ringMeteor?1.75*cos(j*tau/m):off;
        const z=recipe.ringMeteor?1.75*sin(j*tau/m):many?3.4*hash(j+93)-1.7:0;
        return [j*(recipe.ringMeteor?.021:.61803),h,x,z,k,hash(i+3),hash(i+6),0];
      }
    });
    if((cinematic||style==='natural')&&fall&&m===1){
      // A discrete secondary event follows the terminal point of each descent.
      const blast=child(),flare=glint(blast,0,.36,0,6.7,1.17);
      waves(2,2.9,period,false,blast);
      const burst=ribbons(Math.round(31*density),14,(i,q,t,wx,wz,set)=>{
        const u=(recycle?fract(phase(0,t)+.12):clamp(t/period-contact));
        const travel=clamp(2.72*u-.26*q);
        const theta=hash(i+19)*tau;
        const r=(.69+hash(i+41)*1.69)*sqrt(travel);
        const h=.07+travel*(1.-travel)*(1.37+hash(i+67)*5.3);
        set(cos(theta)*r+wx*.041*travel,h,sin(theta)*r+wz*.041*travel,.105*(1.-q)*sin(PI*travel),1.-travel);
      },1,0,blast);
      push((t,wx,wz)=>{
        const f=(recycle?fract(phase(0,t)+.12):clamp(t/period-contact));
        path(0,.92,wx,wz,blast.position);
        blast.position.y=.02;
        blast.visible=(recycle||t/period>=contact)&&f<.57;
        burst.visible=f<.48;
        opacity(flare,pow(1.-f,9.)*1.33);
        const wave=blast.children[1],second=blast.children[2];
        for(let i=0;i<2;++i){
          const q=clamp(f*1.8-i*.158);
          (i?second:wave).scale.setScalar(.03+sqrt(q));
          opacity(i?second:wave,sin(PI*q));
        }
      });
    }else if(fall&&!many)waves(1,2.65,period);
  }
  function trail() {
    if(recipe.slashTrail){cuts();return}
    if(recipe.projectileTrail){projectiles();return}
    if(recipe.weaponTrail){
      const grip=child();
      armament(grip);
      const tracking=attach();
      filaments({
        parent:grip,path:`
          vec4 evaluatePath(float t,float v,out float light) {
            float q=fract(t*.47+strand.y);
            float a=strand.x+v*5.87+q*6.28;
            float radius=.17+.12*bell(v)+.051*sin(7.*v-t+strand.x);
            vec3 p=vec3(-1.56+1.87*v,radius*cos(a),radius*sin(a));
            light=bell(q)*(.43+.41*strand.w);
            return vec4(p,bell(v)*.09);
          }`,count:8,data:i=>[i*tau/8,hash(i+1),hash(i+3),hash(i+66)],
          spray:190,age:.78,speed:.42,knots:40
      });
      const tip=glint(grip,.37,0,0,1.43,.57);
      push(t=>{
        grip.position.set(.9,3.8+.14*sin(t*1.6),.21);grip.rotation.z=.93;
        grip.rotation.x=.38*sin(1.7*t);grip.scale.setScalar(1.56);
        tracking.point.set(-1.17,0,0).applyQuaternion(grip.quaternion).add(grip.position);
        tracking.back.set(1,0,0).applyQuaternion(grip.quaternion);
        tracking.strength=.72;
        opacity(tip,.39+.28*sin(3.21*t));
      });
      pool(4.01);
      return;
    }
    if(recipe.telegraphTrail){
      telegraph({draw,filaments,root,push,recipe});
      return;
    }
    const arc=!!recipe.archedTrail;
    const floor=!!recipe.groundedTrail;
    const n=Math.max(2,Math.round(5*density));
    filaments({
      path:streamPath,count:n,knots:78,spray:218,age:.85,speed:.58,
      data:i=>[i*tau/n,hash(i+177),i,hash(i+12)],
      specs:{period:recipe.duration||2,looping:+!!recipe.loop,grounded:+floor,arched:+arc,reversePath:+!!recipe.reverseTrail}
    });
  }
  function links(){
    const n=28+Math.round(10*density);
    const geo=new T.TorusGeometry(.098,.027,6,13),mat=new T.MeshBasicMaterial({color:colors[1]});
    const mesh=new T.InstancedMesh(geo,mat,n),dummy=new T.Object3D();
    mesh.frustumCulled=false;root.add(mesh);
    const c=new T.Color(colors[2]),b=new T.Color(colors[1]);
    mesh.setColorAt(0,c);
    mat.color.set(0xffffff);
    function at(u,t,wx,wz,to){
      const a=u*9.17+t*1.18;
      return to.set(1.51*cos(a)+wx*.061*u,.58+3.1*u+.27*sin(a+1.23),1.51*sin(a)+wz*.086*u);
    }
    const q=new T.Vector3(),v=new T.Vector3();
    const shade=new T.Color();
    push((t,wx,wz)=>{
      for(let j=0;j<n;++j){
        const f=j/n;
        at(f,t,wx,wz,dummy.position);
        at(f+1/n,t,wx,wz,q);
        v.copy(q).sub(dummy.position);
        dummy.lookAt(q);
        dummy.rotateY(PI/2);if(j%2)dummy.rotateX(PI/2);
        dummy.scale.set(v.length()*6.85,1.21,1.07);
        dummy.updateMatrix();
        mesh.setMatrixAt(j,dummy.matrix);
        mesh.setColorAt(j,shade.copy(b).lerp(c,pow(.5+.5*sin(j*.64-t*3.1),4.)));
      }
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    });
    pool();
  }
  // Indexed stems with per-instance phase/gradient baked into the UV channel.
  function growth(){
    const vines=kind==='vines',wall=kind==='wall',roots=!!recipe.rootVines;
    const blossom=!!recipe.blossomGrowth && !mod;
    const prison=!!recipe.prisonGrowth && !mod;
    const spire=!!recipe.spireGrowth&&!mod;
    const count=blossom?Math.max(14,Math.round(13+11*density)):Math.max(5,Math.round((vines?7:wall?17:14)*(.43+.61*density)));
    const vert=[],uv=[],idx=[];
    const sides=blossom?(detail?16:10):detail?(vines?12:14):8;
    const molten=cinematic&&wall&&!!recipe.moltenWall;
    const energy=cinematic&&wall&&!!recipe.energyWall;
    const hardened=cinematic&&!!recipe.hardenedGrowth;
    for(let i=0;i<count;i++){
      const a=i*2.39996,spread=wall?.33:1.55;
      const r=spread*sqrt(i/count),h=i===0&&!wall?4.18:(wall?2.45:.95)+rnd()*(wall?.85:2.33);
      const width=(vines?.14:wall?.36:i?.43:.78)*(.76+.46*rnd())*(cinematic?(vines?.76:wall?1.18:.82):1);
      const sway=cinematic?hash(i*147+31)-.5:0;
      const f=wall?4.2*(i/(count-1)-.5):cos(a)*r;
      const z=sin(a)*r;
      const path=(v,off,R)=>{
        if(blossom){
          // A bent elliptical cross-section gives each petal an individual
          // keel. Successive whorls become taller toward the pistil.
          const rank=i/count,radial=rank**.75;
          const ribbon=pow(max(.00001,sin(PI*v)),.74);
          const breadth=(.43+.4*radial)*ribbon;
          const turn=a+.29*v;
          const lateral=breadth*cos(off);
          const bulge=sin(off)*breadth*.29+.19*ribbon*abs(cos(off));
          const spread=(.12+2.63*radial)*v**1.41+bulge;
          const rise=.16+(4.5-2.67*radial)*v+.61*sin(PI*v)*(1.-1.8*radial)+.17*bulge;
          return [spread*cos(turn)-lateral*sin(turn),rise,spread*sin(turn)+lateral*cos(turn)];
        }
        if(prison){
          const ring=1.89+.31*sin(PI*v)-.71*v*v*v;
          const yaw=i*tau/count+.11*sin(PI*v);
          return [ring*cos(yaw)+R*cos(off),h*v-.012,ring*sin(yaw)+R*sin(off)];
        }
        if(spire){
          const high=i===0;
          const spread=high?0:.88+v*.63;
          const radius=R*(high?1.27:.66);
          return [spread*cos(a)+radius*cos(off),v*h*(high?1.1:.51)-.012,spread*sin(a)+radius*sin(off)];
        }
        const coil=roots?2.4:5.86;
        const x=f+(vines?(.43+.14*i/count)*(cos(a+v*coil)-cos(a)):f*.41*v);
        const y=z+(vines?.5*(sin(a+v*coil)-sin(a+1)):z*.5*v);
        const bend=cinematic?(vines?.15*sin(v*10.+a)*sin(2.95*v):sway*v*.71):0;
        const wobble=cinematic?1.+.117*sin(off*2.+a):1;
        return [x+bend+cos(off)*R*wobble,h*v-.012,y+sin(off)*R*wobble+bend*.51];
      };
      const steps=blossom?(detail?31:16):molten||energy?24:vines?(cinematic?39:24):8;
      for(let j=0;j<=steps;++j){
        const v=blossom||vines||energy||molten?j/steps:[0,.084,.162,.52,.694,.754,.802,.953,1][j];
        const R=width*(molten||energy?1.-.86*v**2:vines?1-v*v:[.82,.97,1,.952,.9,.855,.711,.207,.007][j]);
        const start=vert.length/3;
        for(let l=0;l<sides;l++){
          const ang=tau*l/sides+a;
          const bevel=cinematic&&!blossom&&!vines&&!molten&&!energy&&j>0&&j<8?.031*(hash(i*235+j*21+l*3)-.5):0;
          vert.push(...path(v+bevel,ang,R));
          uv.push(i/count,v);
          if(!j)continue;
          const p=start+l,q=start+(l+1)%sides;
          idx.push(p-sides,p,q,q,q-sides,p-sides);
        }
      }
      if(vines&&cinematic){
        // Raised central rib, serrated blade and bowed silhouette on each leaf.
        const leafCount=recipe.sparseLeaves?10:29;
        for(let j=0;j<leafCount;j++){
          const v=.10+.82*hash(j*7+i*83);
          const ang=a+2.39996*j;
          const rootPos=path(v,ang,0);
          const length=(.29+hash(i+j*97)*.37)*(leafCount===10?.72:1);
          const droop=hash(i+92*j)*.68-.14;
          for(let l=0;l<=10;l++){
            const along=l/10;
            const size=pow(max(0,sin(PI*along)),.87)*(.27+.029*(l%2));
            const k=vert.length/3;
            for(let c=-1;c<=1;++c){
              const off=c*size;
              const horiz=along+.033*sin(ang*3+along*6);
              const rise=.44*sin(along*2.7)+along*droop-abs(off)*.39;
              vert.push(rootPos[0]+length*(horiz*cos(ang)-off*sin(ang)),
                rootPos[1]+length*rise,rootPos[2]+length*(horiz*sin(ang)+off*cos(ang)));
              uv.push(2.+c*.5,along);
            }
            if(l>0)idx.push(k-3,k,k-2,k-2,k,k+1,k-2,k+1,k-1,k-1,k+1,k+2);
          }
        }
      } else if(vines){
        for(let j=0;j<12;j++){
          const u=.19+.78*rnd(),ang=a+2.42*j,s=.34+rnd()*.29;
          const k=vert.length/3;
          const pos=path(u,ang,0);
          vert.push(...pos,...path(u+.06,ang-.58,s*.57),...path(u+.1,ang,s),...path(u+.036,ang+.66,s*.55));
          uv.push(i/count,.3,i/count,.61,i/count,.97,i/count,.46);
          idx.push(k,k+1,k+3,k+3,k+1,k+2);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(vert,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    const form=draw(geo,`
      vec3 face=normalize(cross(dFdx(ve),dFdy(ve)));
      vec3 smoothN=normalize(vn);
      face=normalize(mix(face,sign(dot(face,smoothN))*smoothN,${blossom?'.84':vines?'.56':'.42'}));
      float facet=dot(face,normalize(vec3(-.44,.63,.61)));
      float ray=pow(max(0.,facet),12.);
      float stripe=sin(vp.y*4.-tm*2.6+uv0.x)*.5+.5;
      float seam=pow(stripe,11.)*.18;
      float luma=.13+uv0.y*.5+facet*.23+seam+.065*sin(uv0.x*27.);
      col=hue(luma)+c2*ray*.43;
      col+=c2*.17*pow(1.-abs(dot(face,normalize(ve))),6.);
${cinematic?`
      vec2 stone=vec2(vp.x+.66*vp.z,vp.y-.34*vp.z);
      float noiseStone=vapor(stone*5.);
      float sediment=vapor(vec2(vp.x+vp.z*.64,vp.y*.19)*27.);
      float grain=noise2d(stone*159.);
      float edge=pow(1.-sat(abs(dot(face,normalize(ve)))),3.);
      if(vine>.5){
        float bark=vein(stone*vec2(19.,2.8)+noiseStone,15.);
        if(uv0.x>1.){
          vec2 uv=vec2((uv0.x-2.)*2.,uv0.y);
          float center=ink(uv.x,.044);
          float veinlets=ink(fract(uv.y*9.-abs(uv.x)*.62+noiseStone*.08)-.5,.041);
          float top=sat(.36*facet+.34*noiseStone+.41*uv.y);
          vec3 diffuse=mix(c0*.33,c1,top);
          col=diffuse*(.14+.62*sat(facet)+.14*grain);
          col+=c2*(.04*veinlets+.16*center+.15*edge)*top;
        }else{
          col=mix(vec3(.021,.013,.008),c0,.14+.43*sediment)*(.62+.37*facet);
          col+=plasma(.59)*bark*.28*seam;
        }
      }else if(molten>.5||energy>.5){
        float coil=vapor(stone*vec2(3.1,1.9)-vec2(.21,tm*2.4));
        float jets=vapor(stone*vec2(8.,3.2)+2.3*coil-vec2(.31,tm*4.6));
        float hot=sat(.74-uv0.y*.72+.29*coil+.71*(jets-.55));
        col=plasma(hot+.1*jets);
        a=smoothstep(.11,.68,hot)*(.57+.41*jets)*(1.-smoothstep(.72,1.,uv0.y));
      }else if(hardened>.5){
        float fissure=vein(stone*2.+.47*noiseStone,43.);
        vec3 base=mix(c0*.53,c1*.39,sediment);
        col=base*sat(.28+.4*facet+.36*noiseStone)*(.4+.56*grain);
        col+=plasma(.56)*fissure*.28*stripe+c2*pow(max(facet,0.),22.)*.28;
      }else{
        // Grazing light and internal faults use different normal frames.
        vec3 reflection=reflect(-normalize(ve),face);
        vec3 planeLight=normalize(vec3(-.2,.89,.26));
        float highlight=pow(sat(dot(normalize(planeLight+normalize(ve)),face)),42.);
        float caustic=vein(stone*2.58+.21*reflection.xy+.26*noiseStone,51.);
        float crack=vein((stone+.21*reflection.xy)*vec2(9.,6.)+.51*noiseStone,68.);
        float bubble=pow(grain,21.)*smoothstep(.45,.86,sediment);
        float sub=pow(sat(.12+.46*uv0.y+.4*sediment+.19*noiseStone),2.);
        vec3 refraction=mix(c0*.32,c1,sat(.16+.51*sub+.23*reflection.y));
        vec3 reflectance=mix(vec3(.027,.038,.045),c2,smoothstep(.0,.42,reflection.y));
        col=mix(refraction*(.39+sub),reflectance,.16+.49*edge);
        col+=c2*(bubble*.28+pow(edge,3.)*1.41+caustic*.44+crack*.27+highlight*1.43);
        col+=c1*seam*(sediment+noiseStone)*.61;
        // An internal layer behind the surface normal. View-dependent
        // parallax prevents the faults looking painted onto the facet.
        vec2 shift=reflection.xy*.32*(1.-edge);
        float strata=mist(stone*1.77+shift*2.7+.13*noiseStone);
        float sheet=exp(-abs(strata-.54)*38.);
        float layer=mist(stone*4.32-shift+vec2(.13*strata,tm*.067));
        float taper=smoothstep(.03,.61,uv0.y);
        float sparkle=smoothstep(.68,.91,layer);
        col*=.52+.42*strata+.23*taper;
        col+=c1*(.32*sheet+.67*sparkle+.16*seam)*taper;
        col+=c2*.43*pow(sat(uv0.y),6.);
        ${blossom?`
          float sheen=pow(.5+.5*cos(uv0.y*11.-tm*2.7+uv0.x*5.),7.);
          float basal=.54*(1.-smoothstep(.07,.53,uv0.y));
          vec3 gel=mix(c0*.33,c1,.21+.56*uv0.y);
          col=mix(col,gel*(.38+.63*layer),.39);
          col+=c2*(basal+.22*sheen*strata+.73*pow(edge,3.3));
        `:''}
      }
`:''}
    `,root,2,`
      float cycle=fract(tm*.18+.24);
      float open=smoothstep(.04,.31,cycle-uv.x*.102)*(1.-smoothstep(.76,1.,cycle));
      ${cinematic?`
        open=smoothstep(.015,.23,cycle-min(1.,uv.x)*.061)*(1.-smoothstep(.84,1.,cycle));
        if(uv.x>1.)vp.xz+=.031*(uv.y*uv.y)*sin(uv.y*4.+tm*4.+position.yx);
      `:''}
      ${cinematic?`
        if(molten>.5||energy>.5){
          float amp=position.y*.29;
          float lift=sin(uv.x*73.9-tm*2.7);
          vp.y*=.87+.22*lift;
          vp.x+=.12*amp*sin(uv.y*8.+uv.x*84.-tm*6.)+.18*amp*sin(uv.y*5.-tm*3.);
          vp.z+=.13*amp*cos(uv.y*12.+uv.x*21.-tm*5.);
          vp.xz+=wind*amp*amp*.18;
          open=.91+.19*sin(tm*3.1+uv.x*14.);
        }
      `:''}
      ${blossom?`
        float unfurl=smoothstep(.03,.47,tm/${(recipe.duration||5).toFixed(5)}+.15*uv.x);
        vp.xz*=.23+.77*unfurl;
        vp.y+=.49*(1.-unfurl)*uv.y;
        open=smoothstep(-.02,.16,tm/${(recipe.duration||5).toFixed(5)}-.09*uv.x);
        open*=1.-smoothstep(.75,1.,tm/${(recipe.duration||5).toFixed(5)});
      `:''}
      vp.y*=open;
      vp.xz+=wind*vp.y*vp.y*(.0017+vine*.006);
      vp.xz+=turb*vine*.17*sin(vp.y*1.41+position.xz+tm)*vp.y;
      vis=smoothstep(.02,.19,open);
      mv=modelViewMatrix*vec4(vp,1.);
    `,'uniform float vine,molten,energy;',{vine:u(vines?1:0),molten:u(molten?1:0),energy:u(energy?1:0),hardened:u(hardened?1:0)});
    form.material.depthWrite=!(energy||molten);
    if(blossom||prison||spire){
      const size=blossom?5.9:prison?6.1:4.7;
      const rays=plane(size,`
        float phi=atan(p.y,p.x+.0001);
        float radial=pow(abs(cos(phi*8.+r*.59)),24.);
        float veins=mist(p*6.+variation+tm*.13);
        float tendril=exp(-abs(r-.67-.12*veins)*29.)*veins;
        float light=(.5*radial+.76*tendril)*smoothstep(.24,.53,r);
        col=mix(c1,c2,sat(.16+.51*veins+.42*light));
        a=(.51*light+.18*veins)*(1.-smoothstep(.67,.97,r));
      `,root,1);
      rays.rotation.x=-PI*.5;rays.position.y=.054;
      rays.material.blending=T.AdditiveBlending;
      if(blossom){
        const heart=glint(root,0,2.88,.18,3.35,.53);
        push(t=>opacity(heart,.48*ease(t*.93)*(.54+.46*sin(t*3.21))));
      }
    }
    if(cinematic){
      suspension(root,0,vines?195:325);
      const light=glint(root,0,.49,0,4.2,.34);
      push(t=>opacity(light,.32+.15*sin(t*4.6)));
    }
    pool(4.47);
  }
  function fabric(){
    const flag=kind==='flag',rainbow=kind==='rainbow';
    const count=rainbow&&recipe.doubleRainbow?2:kind==='aurora'?3:1;
    if(flag){
      const pole=new T.Mesh(new T.CylinderGeometry(.051,.086,4.76,9),new T.MeshStandardMaterial({color:0x68401e}));
      pole.position.set(-1.59,2.38,0);root.add(pole);
      const knob=new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshStandardMaterial({color:0xffd978}));
      knob.position.set(-1.59,4.77,0);root.add(knob);
    }
    for(let i=0;i<count;i++) {
      const o=draw(new T.PlaneGeometry(1,1,86,18),`
        float x=uv0.x, y=uv0.y;
        if(fabricMode<.5){
          float v=.21+.13*cos(p.x*11.+tm*4.)+.24*y;
          float edge=step(.94,abs(p.y))+step(.964,abs(p.x));
          vec2 b=p*vec2(1.33,1.);
          float emblem=ink(abs(b.x)+abs(b.y)-.54,.034)+ink(length(b)-.29,.025);
          col=hue(v+.62*sat(edge+emblem));
          a=1.;
          if(torn>.1) a*=step(x,.94+.15*noise2d(vec2(y*31.,variation)));
${cinematic?`
          float grime=vapor(p*4.+variation);
          float grain=noise2d(uv0*187.);
          float warp=vapor(vec2(x*19.,y*3.1)+variation);
          float relief=.61+.34*sin(p.x*11.+tm*4.+warp);
          float braid=ink(abs(p.y)-.876,.009)*step(.46,fract(x*120.));
          float edgeFade=1.-smoothstep(.74,.97,x);
          col=mix(c0*.17,c1*.77,sat(.3+grime-.41*warp))*relief*(.56+.38*grain);
          col+=c2*(.57*emblem+.13*sat(edge)+.49*braid)*(.32+.68*warp);
          a*=step(.28,warp+edgeFade);
`:''}
        }else if(fabricMode<1.5){
          vec3 rainbow=.5+.5*cos((y*.81+vec3(.21,-.12,-.45))*tau);
          col=mix(pow(rainbow,vec3(2.2)),c1,.19)+.05;
          a=(1.-pow(abs(p.y),7.))*.81*smoothstep(.0,.13,x)*smoothstep(.0,.13,1.-x);
${cinematic?`
          float grain=vapor(vec2(x*15.,y*3.)+vec2(tm*.15,0.));
          a*=pow(1.-abs(p.y),1.23)*(.22+.53*grain);
          col=mix(col,vec3(.78),.18);
`:''}
        }else{
          float wave=mist(vec2(x*17.+tm,y*1.3));
          float veil=pow(1.-y,1.8);
          float lines=pow(noise2d(vec2(x*155.,tm*1.6)),4.);
          col=hue(.12+.37*veil+.6*wave+.15*cos(x*8.));
          a=(.58+.29*wave+.52*lines)*veil*smoothstep(.0,.05,y)*(1.-pow(abs(p.x),5.));
${cinematic?`
          float glow=vapor(vec2(x*48.+.48*y+tm*.085,y*2.1+tm*.21));
          float particle=noise2d(vec2(x*244.+wave,tm*.37));
          float curtain=pow(glow*particle,1.61);
          float body=exp(-abs(y-.16+.18*glow)*7.);
          col=plasma(.21+.31*wave+.36*curtain+.15*veil+.22*body);
          a*=(.15+.81*curtain+.53*body);
`:''}
        }
      `,root,2+i,`
        float f=uv.x;
        if(fabricMode<.5){
          float s=sin(11.*f-tm*(2.+.55*length(wind))+uv.y*.7);
          vp.x=-1.59+f*3.47;
          vp.y=2.53+2.01*uv.y+(.16*s-.08)*f;
          vp.z=(wind.y*.09+.39*s)*f;
${cinematic?`
          vp.y+=.087*sin(uv.y*9.+f*4.-tm*5.)*f-.37*f*f/(1.+.43*length(wind));
          vp.z+=.076*cos(uv.y*6.+f*24.-tm*6.)*f+.131*sin(uv.y*7.+f*16.-tm*3.1)*f;
`:''}
        }else if(fabricMode<1.5){
          float theta=(1.-f)*3.14159265;
          float rad=2.35+uv.y*.91+offset*.98;
          vp=vec3(rad*cos(theta),rad*sin(theta)+.16,.22*offset+.11*cos(tm*.7+f*5.));
        }else{
          float theta=f*8.+offset*1.31+tm*.52;
          vp.x=position.x*7.15+wind.x*.16*uv.y;
          vp.y=.53+offset*.51+.58*sin(theta)+3.6*uv.y;
          vp.z=1.28*cos(theta)+.35*sin(2.4*theta)-offset*.48+wind.y*.14*uv.y;
        }
        mv=modelViewMatrix*vec4(vp,1.);
      `,'uniform float fabricMode,offset,torn;',{fabricMode:u(flag?0:rainbow?1:2),offset:u(i),torn:u(recipe.tornFlag?1:0)});

      o.frustumCulled=false;
    }
    if(!mod)suspension(root,0,flag?70:110);
  }
  function web(){
    if(recipe.chainLinks){links();return}
    if(recipe.causticWeb){
      const floor=plane(7.86,`
        vec2 st=p*5.31+wind*.017;
        float z=mist(st*.71+tm*.24);
        st+=.21*turb*vec2(sin(st.y*2.7+tm*1.1),cos(st.x*1.8-tm*.87));
        st+=.23*vec2(z,mist(st.yx*.97+tm*.16));
        vec2 lattice=floor(st),cell=fract(st);
        float nearCell=8.,nextCell=8.;
        for(int x=-1;x<=1;x++){
          for(int y=-1;y<=1;y++){
            vec2 k=vec2(float(x),float(y));
            float a0=hsh(k+lattice);
            float a1=hsh(k+lattice+vec2(27.5,2.7));
            vec2 warp=.5+.38*sin(tau*vec2(a0,a1)+vec2(.71,-.58)*tm);
            float d=length(k-cell+warp);
            nextCell=min(nextCell,max(nearCell,d));
            nearCell=min(nearCell,d);
          }
        }
        float d=nextCell-nearCell;
        float soft=clamp(.42*fwidth(d),.017,.19);
        float caustic=1.-smoothstep(.0,.058+soft,d);
        vec2 axis=rot(tm*.046)*st;
        float secondary=mist(axis*1.46+tm*.13);
        float light=exp(-d*7.)*(.44+.63*secondary)+.56*caustic;
        float ripple=ink(secondary-.49,.017);
        float shine=light*(.67+.12*z+.43*ripple)+.29*ripple;
        a=(.14+.26*z+.61*shine)*(1.-smoothstep(.51,1.,r));
        col=mix(c0*.26,c1,sat(.27+.77*shine));
        col=mix(col,c2,sat(.69*shine))* (.41+1.23*shine);
      `,root,2);
      floor.rotation.x=-PI/2;floor.position.y=.059;
      const rays=pillar(root,2.46,4.14,.11);
      rays.material.blending=T.AdditiveBlending;
      return;
    }
    if(recipe.starMapWeb){
      const orbit=child();
      // A branching stellar map with depth offsets and an independently
      // turning celestial sphere. The endpoints stay fixed in map space.
      const stars=[[-2.63,1.27,.1],[-1.88,.18,.61],[-1.22,.58,.97],[-.51,.13,.69],
        [.26,.72,.23],[1.14,1.71,-.37],[1.72,.89,-.62],[2.65,.43,-.29],
        [.94,-.44,-.16],[1.59,-1.47,.36],[.21,-.93,.36],[-1.01,-1.68,.67],[-1.48,-.64,.18]];
      const links=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[4,6],[6,7],[6,8],[8,9],[8,10],[3,10],[10,11],[11,12],[12,1]];
      filaments({
        parent:orbit,count:links.length,path:`
          vec4 evaluatePath(float t,float v,out float light){
            vec3 loc=mix(strand.xyz,loomId.xyz,v);
            float hot=exp(-abs(fract(t*.27+strand.w)-v)*14.);
            light=.31+.64*hot;
            return vec4(loc,.024+.021*hot);
          }`,data:i=>[...stars[links[i][0]],hash(i),...stars[links[i][1]],0],
        knots:11,spray:detail?177:0,speed:.47,age:1.13
      });
      const cloud=plane(7.72,`
        float az=atan(p.y,p.x+.0001);
        float arms=sin(az*3.+r*13.-tm*.39);
        vec2 q=rot(r*1.41-.19*tm)*p;
        float s=mist(q*4.86+variation+.12*tm);
        float grain=mist(q*18.6+s*2.1);
        float veil=pow(sat(.47*s+.41*grain+.31*arms),3.);
        float arc=ink(r-.713,.0021)+ink(r-.749,.0017);
        float gauge=ink(fract(az*21.)-.5,.067)*smoothstep(.69,.71,r)*(1.-smoothstep(.73,.74,r));
        float radial=pow(sat(.5+.5*arms),2.);
        float ring=arc*radial+.46*gauge;
        col=mix(c0*.34,c1,.21+.68*grain)+c2*ring*.36;
        a=(.72*veil+.74*ring+.13*grain)*(1.-smoothstep(.54,.91,r));
      `,orbit,2);
      cloud.position.z=-1.38;
      cloud.material.blending=T.AdditiveBlending;
      const points=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
      points.instanceCount=stars.length;
      points.setAttribute('starLocation',new T.InstancedBufferAttribute(new Float32Array(stars.flat()),3));
      const lights=draw(points,`
        float hot=exp(-156.*r*r);
        float halo=exp(-8.*r);
        float u=exp(-84.*abs(p.x)-4.5*abs(p.y));
        float v=exp(-116.*abs(p.y)-3.6*abs(p.x));
        float light=hot+halo+.57*u+.74*v;
        col=mix(c1,c2,sat(.13+1.21*light))*(.62+1.83*light);
        a=light*(1.-smoothstep(.66,.93,r));
      `,orbit,5,`
        float pulse=.5+.5*sin(tm*2.3+starLocation.x*3.93);
        mv=modelViewMatrix*vec4(starLocation,1.);
        mv.xy+=position.xy*(.91+.91*pulse)*length(modelViewMatrix[0].xyz);
      `,'attribute vec3 starLocation;');
      lights.material.blending=T.AdditiveBlending;lights.frustumCulled=false;
      orbit.position.y=2.48;
      push(t=>{orbit.rotation.y=.35*sin(.54*t)});
      return;
    }
    const trap=!!recipe.netTrap;
    const cloth=draw(new T.PlaneGeometry(4.6,4.6,45,45),`
      float phi=atan(p.y,p.x+.00001)*1.909859;
      float d=(fract(phi+.5)-.5);
      float lines=ink(d*max(.1,r),.008);
      float silk=ink(fract(r*9.-d*d+.5)-.5,.037);
      if(net>.1){
        vec2 mesh=fract(p*5.)-.5;
        silk=ink(mesh.x,.04);
        lines=ink(mesh.y,.04);
      }
      float glitter=pow(.5+.5*sin(p.x*4.+p.y*6.-tm*2.),9.);
      a=sat(lines+silk)*(.62+.37*glitter)*(1.-smoothstep(.93,1.,r));
      col=hue(.65+.35*glitter);
${cinematic?`
      float highlights=pow(vapor(p*11.-tm*.09),9.);
      float beads=length(vec2(d*.35,fract(r*9.+.5)-.5));
      float pearl=exp(-beads*26.)*smoothstep(.24,.74,glitter);
      float dew=exp(-beads*72.)*smoothstep(.52,.89,glitter);
      float cut=smoothstep(.03,.13,r)*(1.-smoothstep(.83,.97,r));
      a*=.47+.41*mist(p*3.4+.12*tm)+.56*highlights;
      a+=cut*(.72*pearl+.51*dew);
      col=plasma(.32+.41*glitter+highlights+.43*pearl+dew);
`:''}
    `,root,2,`
      vp.z+=.24*sin(tm*2.+position.x*2.)*cos(position.y*2.+tm)+.021*wind.y;
      vp.x+=.056*wind.x*uv.y;
      mv=modelViewMatrix*vec4(vp,1.);
    `,'',{net:u(trap?1:0)});

    cloth.position.y=2.34;cloth.rotation.x=-.19;cloth.rotation.z=trap?.72:.09;
    if(!mod)suspension(root,0,85);
  }
  switch(kind){
    case 'orb':case 'eclipse':if(recipe.heartOrb)icon('heart');else orb();break;
    case 'shield':shield();break;
    case 'portal':portal();break;
    case 'runes':case 'aura':case 'heal':
      if(!mod&&recipe.wingStyle)wings();else ritual();
      break;
    case 'beam':case 'laser':beam();break;
    case 'nova':case 'implosion':shock();break;
    case 'bolt':lightning();break;
    case 'slash':cuts();break;
    case 'projectile':case 'meteor':projectiles();break;
    case 'trail':if(recipe.wingStyle==='boots')wings();else trail();break;
    case 'vines':case 'crystals':case 'wall':growth();break;
    case 'quake':case 'crack':fractures();break;
    case 'rainbow':case 'aurora':case 'flag':fabric();break;
    case 'web':web();break;
  }
  if(!mod&&!recipe.loop&&recipe.shieldMode!=='still'){
    // Emitter-wrap offsets also drive the public arcane camera events.
    if(kind==='laser'&&recipe.strikeAt!=null)pressure(recipe.strikeAt,2.8,2.5,0,3.39)
    if(kind==='orb'&&recipe.strikeAt!=null)pressure(recipe.strikeAt,0,2.35,.31,4.76)
    if(kind==='portal'&&recipe.strikeAt!=null)pressure(recipe.strikeAt,0,2.26,0,4.21)
    if(kind==='beam'&&recipe.strikeAt!=null)pressure(recipe.strikeAt,0,.25,0,4.53)
    if(kind==='slash'&&!recipe.noSlashPressure){
      pressure(.096,.05,2.21,2.11,2.78,.26)
      if(recipe.crossSlash)pressure(.26,0,2.17,2.11,2.5,.24)
      if(recipe.flurrySlash){pressure(.424,0,2.45,2.11,3.17,.23);pressure(.752,0,2.24,2.11,3.81,.26)}
    }
    if(kind==='projectile'){
      if(recipe.earlyContact)pressure(.42,2.7,1.31+sin(PI*.89)*(1.12+.55*hash(7)),-.26,3.43)
      if(recipe.reboundPath){
        pressure(2/3-.47,1.15,.41,-.35,2.54,.29)
        pressure(1+1/3-.47,-1.15,.41,.35,2.18,.24)
      }
    }
    if(kind==='meteor'){
      if(recipe.ringMeteor)pressure(.326,0,.37,0,5.72,.49)
      else if(recipe.tripleMeteor){
        for(let i=0;i<3;i++)pressure(fract(.41-i*.61803),recipe.heavyTripleMeteor?hash(i)*3.9-1.95:0,.51,0,2.85,.29)
      }else if(!cinematic)pressure(.41,0,.42,0,4.51)
    }
    if(kind==='quake'||kind==='crack'&&!recipe.quietCrack)
      pressure(.803,0,recipe.verticalCrack?2.36:.16,0,kind==='quake'?4.35:2.86)
  }
  const update=(t,wx=0,wz=0)=>{
    base.tm.value=t;
    base.wind.value.set(wx,wz);
    for(let j=0;j<action.length;j++)action[j](t,wx,wz);
  };
  // Keep the modifier's origin on the moving tip, even when seeking or pausing.
  if(anchor) update.bindLayer=(type,node)=>{
    const ratio={flame:.57,smoke:.56,sparks:.61,motes:.64,stars:.57,bolt:.41}[type];
    if(!ratio)return;
    const up=new T.Vector3(0,1,0);
    push(()=>{
      node.position.copy(anchor.point);
      node.quaternion.setFromUnitVectors(up,anchor.back);
      node.scale.setScalar(Math.max(.001,ratio*anchor.strength));
    });
  };
  return update;
}
