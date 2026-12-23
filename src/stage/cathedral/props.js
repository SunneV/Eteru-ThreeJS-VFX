import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {fused,put} from '../../core/solid.js'
import {noise3} from '../../effects/formKit/glsl.js'
import {sealPaint} from '../../effects/formKit/circle.js'
import {flightOf,pieces} from '../ruin.js'
import {BAY,END,RISE,SIDE,SPRING} from './nave.js'

const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
const metal=(color,rough,glow=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:.86,emissive:color,emissiveIntensity:glow})

// Flames face the eye, lick upwards and lean with the air of a hit.
function flames(parent,count,time){
  const geo=new T.PlaneGeometry(1,1,1,5),air=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage),seat=new T.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  geo.translate(0,.5,0)
  geo.setAttribute('air',air)
  geo.setAttribute('seat',seat)
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  material.defines={OCTAVES:2}
  material.onBeforeCompile=shader=>{
    shader.uniforms.time=time
    shader.vertexShader='attribute vec4 air;attribute vec3 seat;varying vec2 vFlame;varying vec2 vAir;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vFlame=uv;vAir=air.zw;
      vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz,to=eye-seat;to.y=0.;to=normalize(to);
      vec3 side=vec3(to.z,0.,-to.x);float h=position.y;
      vec3 q=seat+side*position.x*.26*(.4+.6*air.z)+vec3(0.,h*.40*air.z-.05,0.)+vec3(air.x,0.,air.y)*h*h;
      vec4 mvPosition=modelViewMatrix*vec4(q,1.);
      gl_Position=projectionMatrix*mvPosition;`)
    shader.fragmentShader='varying vec2 vFlame,vAir;uniform float time;\n'+noise3+shader.fragmentShader.replace('#include <color_fragment>',`
      if(vAir.x<.02)discard;
      vec2 q=vec2((vFlame.x-.5)*2.,vFlame.y);float s=time*2.3+vAir.y*19.;
      q.x+=.30*q.y*(lattice(vec3(q.y*2.6-s*1.8,vAir.y*31.,0.))-.5);
      float wide=.36*sqrt(max(0.,q.y))*pow(max(0.,1.-q.y),.75)*1.7,d=abs(q.x)/max(.01,wide);
      float body=smoothstep(1.,.35,d)*smoothstep(1.,.75,q.y),halo=exp(-length(vec2(q.x,(q.y-.35)*1.1))*4.2)*.16;
      diffuseColor.rgb=mix(vec3(1.,.36,.07),vec3(1.,.86,.52),smoothstep(.75,.1,d)*smoothstep(1.,.2,q.y))*body*1.5+vec3(1.,.45,.13)*halo;
      diffuseColor.rgb*=vAir.x*(.86+.28*lattice(vec3(s*2.,vAir.y*7.,1.)));`)
  }
  material.customProgramCacheKey=()=>'cathedral-flame'
  const mesh=new T.InstancedMesh(geo,material,count)
  for(let i=0;i<count;i++)mesh.setMatrixAt(i,new T.Matrix4())
  mesh.frustumCulled=false
  mesh.renderOrder=3
  mesh.name='cathedral_flames'
  parent.add(mesh)
  return {set(i,p,x,z,burn,id){seat.setXYZ(i,p.x,p.y,p.z);air.setXYZW(i,x,z,burn,id)},done(){seat.needsUpdate=true;air.needsUpdate=true}}
}

const CUPS=7,cups=Array.from({length:CUPS},(_,i)=>i?[Math.cos(i*Math.PI/3)*.46,2.72+.10*(i%2),Math.sin(i*Math.PI/3)*.46]:[0,3.0,0])
function standGeometry(){
  const parts=[new T.LatheGeometry([[.36,0],[.36,.06],[.20,.12],[.09,.26],[.055,.5],[.085,.62],[.045,.74],[.04,1.7],[.09,1.8],[.045,1.92],[.045,2.62],[.10,2.72],[.03,2.86]].map(([r,y])=>new T.Vector2(r,y)),16)]
  for(let i=0;i<3;i++){const a=i*2.094;parts.push(put(new T.SphereGeometry(.09,8,6),{at:[Math.cos(a)*.34,.05,Math.sin(a)*.34]}))}
  parts.push(put(new T.TorusGeometry(.46,.026,6,30),{at:[0,2.5,0],turn:[Math.PI/2,0,0]}))
  for(const [x,y,z] of cups)parts.push(put(new T.CylinderGeometry(.095,.04,.07,10),{at:[x,y-.03,z]}),...(x||z?[put(new T.CylinderGeometry(.02,.02,.30,5),{at:[x,y-.15,z]})]:[]))
  return fused(parts)
}
function candleGeometry(){
  const parts=cups.map(([x,y,z],i)=>put(new T.CylinderGeometry(.048,.052,.34+.10*((i*.618)%1),9),{at:[x,y+.17,z]}))
  return fused(parts)
}
export function candles(parent,{seed,time}){
  const random=lcg(seed),stands=[]
  for(let k=-END/BAY;k<END/BAY;k++)for(const s of [-1,1])stands.push([s*11.4,0,k*BAY+BAY/2])
  for(let i=0;i<12;i++){const x=(i-5.5)*1.62;stands.push([x,Math.abs(x)<7?.78:.52,-END+6.2-Math.abs(x)*.12])}
  const iron=metal(0x2c2620,.42,.02),wax=new T.MeshStandardMaterial({color:0xf3dfb8,roughness:.6,emissive:0xff9a3c,emissiveIntensity:.55})
  const frame=new T.InstancedMesh(standGeometry(),iron,stands.length),tapers=new T.InstancedMesh(candleGeometry(),wax,stands.length)
  for(const m of [frame,tapers]){m.frustumCulled=false;m.castShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(m)}
  const fire=flames(parent,stands.length*CUPS,time),dice=stands.map(()=>[random(),random(),random()])
  const matrix=new T.Matrix4(),q=new T.Quaternion(),axis=new T.Vector3(),at=new T.Vector3(),one=new T.Vector3(1,1,1),p=new T.Vector3()
  let hits=[],last='x',glow=1
  function update(t){
    const live=hits.filter(h=>t>=h.t),key=live.map(h=>Math.min(6,t-h.t).toFixed(3)).join()
    if(key===last)return glow
    last=key
    let burning=0
    stands.forEach((s,n)=>{
      let fall=0,dir=null,ax=0,az=0,burn=1
      for(const h of live){
        const dx=s[0]-h.at[0],dz=s[2]-h.at[2],d=Math.hypot(dx,dz,h.at[1]*.7)||1,late=t-h.t-d/22
        if(late<=0)continue
        const push=h.power*Math.exp(-d/(h.radius*1.5))
        const gust=push*Math.exp(-2.4*late)*(1+.4*Math.sin(late*17))
        ax+=dx/d*gust;az+=dz/d*gust
        // Weak air only bends a flame, a strong gust takes it.
        if(push>.26+.30*dice[n][0])burn=Math.min(burn,1-ease(late/.22))
        else burn=Math.min(burn,1-.6*Math.min(1,push*3)*Math.exp(-1.5*late))
        if(push>.30+.35*dice[n][1]&&!fall){
          const a=1.5*Math.min(1,.05*(Math.exp(4.3*late)-1)),hit=Math.log(1/.05+1)/4.3
          fall=late<hit?a:1.5-.16*Math.abs(Math.sin((late-hit)*9))*Math.exp(-(late-hit)*5)
          dir=[dx/d,dz/d]
        }
      }
      q.identity()
      if(fall)q.setFromAxisAngle(axis.set(dir[1],0,-dir[0]).normalize(),fall)
      at.set(s[0],s[1]+Math.sin(fall)*.20,s[2])
      matrix.compose(at,q,one)
      frame.setMatrixAt(n,matrix)
      tapers.setMatrixAt(n,matrix)
      if(fall>1)burn=0
      burning+=burn
      cups.forEach((c,i)=>fire.set(n*CUPS+i,p.set(c[0],c[1]+.34+.10*((i*.618)%1),c[2]).applyMatrix4(matrix),ax*.9,az*.9,burn,(n*7+i)*.618%1))
    })
    fire.done()
    frame.instanceMatrix.needsUpdate=tapers.instanceMatrix.needsUpdate=true
    return glow=burning/stands.length
  }
  update(0)
  return {update,strike(list){hits=list;last='x'}}
}

// Long cloths on the columns: a sun on one side of the nave, a moon on the
// other.
export function banners(parent,columns,{time,candle}){
  const geo=new T.PlaneGeometry(2.3,7.6,12,30),n=columns.length,gust=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage),kind=new T.InstancedBufferAttribute(Float32Array.from(columns,([x],i)=>(x<0?0:1)+i*.013),1)
  geo.translate(0,-3.8,0)
  geo.setAttribute('gust',gust)
  geo.setAttribute('kind',kind)
  const material=new T.MeshStandardMaterial({roughness:.72,side:T.DoubleSide})
  material.defines={OCTAVES:3}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{time,candle})
    shader.vertexShader='attribute vec4 gust;attribute float kind;varying vec3 vBanner;varying float vFold;uniform float time;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      float down=-position.y/7.6,s=time*1.25+kind*61.,hang=down*down;
      float fold=sin(position.x*3.4+sin(down*4.+s)*.7+s*.6)*.5+.5*sin(position.x*6.1-down*5.-s*1.3);
      float slopeX=(3.4*cos(position.x*3.4+sin(down*4.+s)*.7+s*.6)*.5+3.05*cos(position.x*6.1-down*5.-s*1.3))*.085*(.25+.75*down);
      vec3 objectNormal=normalize(vec3(-slopeX,.10*cos(down*7.-s*1.7),1.));`)
      .replace('#include <begin_vertex>',`
      vec3 transformed=position;
      transformed.z+=fold*.085*(.25+.75*down)+.16*down*sin(s*.9-down*3.)+gust.x*hang*3.2+gust.x*sin(down*9.-time*13.)*.35*down;
      transformed.x+=.10*hang*sin(s*.7)+gust.y*hang*2.2;
      transformed.y+=(abs(gust.x)+abs(gust.y))*hang*1.6;
      // Torn off, it sinks and folds up on the ground.
      transformed.y=mix(transformed.y,transformed.y*(1.-.93*gust.w),step(.001,gust.w))-gust.z;
      transformed.z+=gust.w*(.5*sin(down*21.)+down*1.2);
      vBanner=vec3(uv,kind);vFold=fold;`)
    shader.fragmentShader='varying vec3 vBanner;varying float vFold;uniform float candle;\n'+noise3+sealPaint+shader.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=vec2((vBanner.x-.5)*2.3,vBanner.y*7.6);float sun=step(vBanner.z,.5),thread=0.;
      float tail=.95*abs(p.x)/1.15;
      if(p.y<.95-tail+.05*sin(p.x*60.))discard;
      vec3 field=mix(vec3(.030,.085,.115),vec3(.23,.020,.032),sun),gold=mix(vec3(.60,.68,.76),vec3(.80,.52,.19),sun);
      float edge=min(1.15-abs(p.x),(p.y-.95+tail)*.72),w=fwidth(edge);
      thread=max(smoothstep(.10+w,.10-w,edge),smoothstep(.022+w,.022-w,abs(edge-.17)));
      vec2 q=(p-vec2(0.,4.6))/.86;float r=length(q),a=atan(q.y,q.x);
      if(sun>.5){
        float ray=.72+.26*pow(abs(cos(a*8.)),3.)*step(.5,fract(a/6.2832*8.+.25));
        thread=max(thread,smoothstep(.02,-.02,r-.40)+smoothstep(.02,-.02,r-ray)*smoothstep(-.02,.02,r-.47));
      }else{
        float moon=max(r-.86,.74-length(q-vec2(.30,.12)));
        thread=max(thread,smoothstep(.02,-.02,moon));
        for(int i=0;i<3;i++){vec2 e=q-vec2(.33+.22*float(i),.32-.34*float(i));float b=atan(e.y,e.x);thread=max(thread,smoothstep(.02,-.02,length(e)-.10*(.45+.55*pow(abs(cos(b*2.)),4.))));}
      }
      vec4 seal=sealAt((p-vec2(0.,2.35))/.62,12.,vec2(6.,2.),sun*4.);thread=max(thread,max(seal.x,seal.y)*.8);
      float weave=.80+.20*sin(p.x*260.)*sin(p.y*230.)*smoothstep(.012,.002,w),worn=strata(vec3(p*1.1,vBanner.z*40.));
      diffuseColor.rgb=mix(field*(.7+.7*worn),gold*.85,min(1.,thread))*weave*(.62+.38*vFold);
      float thr=min(1.,thread);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.82,.36,thr);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=.75*thr;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.5,.2)*candle*.8*smoothstep(7.6,0.,p.y)+.22);')
  }
  material.customProgramCacheKey=()=>'cathedral-banner'
  const mesh=new T.InstancedMesh(geo,material,n),rods=new T.InstancedMesh(fused([put(new T.CylinderGeometry(.045,.045,2.7,8),{turn:[0,0,Math.PI/2]}),put(new T.SphereGeometry(.09,10,8),{at:[1.38,0,0]}),put(new T.SphereGeometry(.09,10,8),{at:[-1.38,0,0]})]),metal(0xb98a3e,.3,.04),n),m=new T.Matrix4(),dummy=new T.Object3D()
  columns.forEach(([x,z],i)=>{
    dummy.position.set(x-Math.sign(x)*1.34,13.5,z)
    dummy.rotation.set(0,-Math.sign(x)*Math.PI/2,0)
    dummy.updateMatrix()
    mesh.setMatrixAt(i,dummy.matrix)
    rods.setMatrixAt(i,dummy.matrix)
  })
  for(const o of [mesh,rods]){o.frustumCulled=false;o.receiveShadow=true;parent.add(o)}
  let hits=[]
  return {strike(list){hits=list},update(t,falls){
    columns.forEach(([x,z],i)=>{
      let push=0,side=0
      for(const h of hits){
        const dx=x-h.at[0],dy=10-h.at[1],dz=z-h.at[2],d=Math.hypot(dx,dy,dz)||1,s=t-h.t-d/24
        if(s<=0||s>5)continue
        const force=h.power*Math.exp(-d/(h.radius*2.1))*Math.exp(-1.5*s)
        push-=force*Math.abs(dx)/d*Math.cos(s*4.2)*.8
        side+=force*dz/d*Math.sign(x)*Math.cos(s*3.7)
      }
      const s=t-(falls.get(i)??1e9),drop=s>0?Math.min(12.9,4.1*s*s/(1+.25*s)):0
      gust.setXYZW(i,push,side,drop,s>0?ease((drop-5.5)/7.4):0)
      if(s>0||rods.userData.fallen){
        rods.userData.fallen=true
        rods.getMatrixAt(i,m)
        m.elements[13]=13.5-Math.min(13.3,s>0?4.9*s*s:0)
        rods.setMatrixAt(i,m)
        rods.instanceMatrix.needsUpdate=true
      }
    })
    gust.needsUpdate=true
  }}
}

const LAMP={y:15.5,r:2.75,g:15,rest:.62}
export const lampLands=at=>at+Math.sqrt(2*(LAMP.y-LAMP.rest)/LAMP.g)
export function chandelier(parent,{seed,time,dropAt}){
  const random=lcg(seed),pivot=new T.Group(),body=new T.Group(),top=SPRING+RISE-.3,iron=metal(0x241f1d,.4,.02),gold=metal(0xc08f3f,.28,.07)
  const crystal=new T.MeshPhysicalMaterial({color:0xcfeaff,roughness:.06,metalness:.05,emissive:0x5fa9e8,emissiveIntensity:.65,clearcoat:1})
  pivot.name='chandelier'
  pivot.position.y=top
  body.position.y=LAMP.y-top
  pivot.add(body)
  parent.add(pivot)
  const add=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;body.add(o);return o}
  const ring=(r,w,y)=>put(new T.TorusGeometry(r,w,9,56),{at:[0,y,0],turn:[Math.PI/2,0,0]}),spokes=[],trims=[]
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,c=new T.CatmullRomCurve3([[.14,1.5],[.6,.9],[1.5,.15],[2.2,-.12],[LAMP.r,0]].map(([r,y])=>new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)))
    spokes.push(new T.TubeGeometry(c,18,.055,7))
    trims.push(put(new T.SphereGeometry(.13,10,8),{at:[Math.cos(a)*LAMP.r,-.14,Math.sin(a)*LAMP.r],size:[1,1.4,1]}))
  }
  add(fused([ring(LAMP.r,.10,0),ring(1.45,.07,.95),new T.LatheGeometry([[.05,2.2],[.16,1.9],[.10,1.6],[.24,1.4],[.13,1.0],[.22,.5],[.10,.1],[.18,-.2],[.02,-.6]].map(([r,y])=>new T.Vector2(r,y)),16),...spokes]),iron)
  add(fused([ring(LAMP.r+.02,.045,.13),ring(LAMP.r+.02,.045,-.13),ring(1.45,.03,1.06),...trims]),gold)
  const lights=[]
  for(let i=0;i<24;i++){const inner=i>=16,a=inner?(i-16)*Math.PI/4+.2:i*Math.PI/8+.2,r=inner?1.45:LAMP.r;lights.push(new T.Vector3(Math.cos(a)*r,inner?1.02:.12,Math.sin(a)*r))}
  add(fused(lights.flatMap(p=>[put(new T.CylinderGeometry(.05,.055,.36,8),{at:[p.x,p.y+.18,p.z]}),put(new T.CylinderGeometry(.10,.05,.06,10),{at:p.toArray()})])),new T.MeshStandardMaterial({color:0xf3dfb8,roughness:.6,emissive:0xff9a3c,emissiveIntensity:.5}))
  const fire=flames(parent,lights.length,time)
  // Cut drops on both rings and one large one in the middle.
  const cut=()=>{const g=new T.LatheGeometry([[0,.5],[.10,.36],[.13,.20],[.09,-.22],[0,-.5]].map(([r,y])=>new T.Vector2(r,y)),6).toNonIndexed();g.computeVertexNormals();return g}
  const drops=[]
  for(let i=0;i<34;i++){const inner=i>=22,a=inner?(i-22)*Math.PI/6:i*Math.PI/11,r=inner?1.45:LAMP.r,s=inner?.42:.56;drops.push({p:[Math.cos(a)*r,(inner?.62:-.42),Math.sin(a)*r],s})}
  drops.push({p:[0,-1.05,0],s:1.5})
  const hung=add(fused(drops.map(({p,s})=>put(cut(),{at:p,size:[s,s,s]}))),crystal)
  // Chains of links.
  const links=[],to=new T.Vector3(),quarter=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2)
  for(let c=0;c<4;c++){
    const a=c*Math.PI/2+Math.PI/4,from=new T.Vector3(Math.cos(a)*LAMP.r,.1,Math.sin(a)*LAMP.r),end=new T.Vector3(Math.cos(a)*.3,top-LAMP.y,Math.sin(a)*.3),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),to.subVectors(end,from).normalize()),n=Math.floor(from.distanceTo(end)/.24)
    for(let i=0;i<n;i++)links.push(new T.Matrix4().compose(from.clone().lerp(end,i/n),i%2?q.clone().multiply(quarter):q,new T.Vector3(.75,1.25,.75)))
  }
  const chain=new T.InstancedMesh(new T.TorusGeometry(.10,.026,6,12),iron,links.length)
  links.forEach((m,i)=>chain.setMatrixAt(i,m))
  chain.frustumCulled=false
  body.add(chain)
  const land=dropAt==null?1e9:lampLands(dropAt)
  const shards=dropAt==null?null:pieces(parent,cut(),crystal,drops.flatMap(({p,s})=>Array.from({length:s>1?5:2},()=>{
    const l=Math.hypot(p[0],p[2])||1,k=.45+.5*random(),speed=2+6*random()
    return {from:land,size:[s*k,s*k,s*k],flight:flightOf({at:[p[0],.75,p[2]],velocity:[p[0]/l*speed+(random()-.5)*3,2+5*random(),p[2]/l*speed+(random()-.5)*3],spin:[random()*20-10,random()*20-10,random()*20-10],reach:.13*s*k+.02,lying:true})}
  })),{name:'Crystal shards'})
  const p=new T.Vector3()
  let hits=[]
  return {group:pivot,land,get height(){return pivot.position.y+body.position.y},strike(list){hits=list},update(t){
    const age=dropAt==null?-1:t-dropAt,down=Math.max(0,t-land)
    let sx=.020*Math.sin(t*1.1),sz=.026*Math.sin(t*.93+1)
    // It hangs on its chains and swings after every hit.
    for(const h of hits){
      const s=t-h.t
      if(s<=0||s>14||age>0)continue
      const dx=-h.at[0],dy=LAMP.y-h.at[1],dz=-h.at[2],d=Math.hypot(dx,dy,dz)||1,force=.17*h.power*Math.exp(-d/(h.radius*2.2))*Math.exp(-.22*s)*Math.sin(1.35*s)
      sz+=-dx/d*force;sx+=dz/d*force
    }
    chain.visible=age<0
    hung.visible=down<=0
    if(age<0){
      pivot.rotation.set(sx,0,sz)
      body.position.set(0,LAMP.y-top,0)
      body.rotation.set(0,.06*Math.sin(t*.21),0)
    }else{
      const lean=Math.min(.34,age*.24),settle=down>0?Math.exp(-down*4.5)*Math.cos(down*15):1
      pivot.rotation.set(0,0,0)
      body.position.set(0,Math.max(LAMP.rest,LAMP.y-.5*LAMP.g*age*age)-top+(down>0?.16*Math.abs(Math.sin(down*11))*Math.exp(-down*5):0),0)
      body.rotation.set(down>0?lean*settle*.5+.03:lean*.6,age*.3*Math.exp(-down*3),down>0?lean*settle-.05:lean)
    }
    pivot.updateMatrixWorld(true)
    const burn=age<0?1:Math.max(0,1-down*7)
    lights.forEach((l,i)=>fire.set(i,p.copy(l).setY(l.y+.36).applyMatrix4(body.matrixWorld),0,age>0?-.3*Math.min(1,age):0,burn,i*.618%1))
    fire.done()
    shards?.update(t)
  }}
}

// Light that stands in the dusty air: one beam a window and, once the vault
// is open, the great one through the hole.
export function shafts(parent,{time}){
  const make=(shape,strength,key)=>{
    const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),power={value:strength}
    material.defines={OCTAVES:3}
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{time,power})
      shader.vertexShader='varying vec2 vRay;varying vec3 vPlace,vSide;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vRay=uv;vec4 seated=vec4(transformed,1.);vec3 n=normal;
        #ifdef USE_INSTANCING
          seated=instanceMatrix*seated;n=mat3(instanceMatrix)*n;
        #endif
        vPlace=(modelMatrix*seated).xyz;vSide=n;`)
      shader.fragmentShader='varying vec2 vRay;varying vec3 vPlace,vSide;uniform float time,power;\n'+noise3+shader.fragmentShader.replace('#include <color_fragment>',shape)
    }
    material.customProgramCacheKey=()=>'cathedral-ray-'+key
    material.userData.power=power
    return material
  }
  const rays=make(`
    float x=abs(vRay.x-.5)*2.,v=1.-vRay.y,dust=.45+1.1*strata(vec3(vPlace.xz*.22+time*.05,vPlace.y*.16-time*.03)),bars=.55+.45*cos(vRay.x*18.85);
    float see=abs(dot(normalize(cameraPosition-vPlace),normalize(vSide)));
    diffuseColor.rgb=vec3(.42,.62,1.)*pow(max(0.,1.-x*x),1.6)*smoothstep(0.,.10,v)*pow(1.-v,1.1)*dust*mix(.6,1.,bars)*smoothstep(.05,.5,see)*power;`,.20,'window')
  const geo=new T.PlaneGeometry(6.2,27),list=[],q=new T.Quaternion(),dir=new T.Vector3(-.80,.58,-.14).normalize(),basis=new T.Matrix4(),along=new T.Vector3(0,0,1)
  for(let k=-END/BAY;k<END/BAY;k++)for(let c=0;c<2;c++){
    const n=new T.Vector3().crossVectors(along,dir).normalize(),side=along.clone().addScaledVector(dir,-along.dot(dir)).normalize()
    if(c)n.applyAxisAngle(dir,1.15),side.applyAxisAngle(dir,1.15)
    q.setFromRotationMatrix(basis.makeBasis(side,dir,n))
    list.push(new T.Matrix4().compose(new T.Vector3(-21.6,10.6,k*BAY+BAY/2).addScaledVector(dir,-13.2),q,new T.Vector3(c?.8:1,1,1)))
  }
  const mesh=new T.InstancedMesh(geo,rays,list.length)
  list.forEach((m,i)=>mesh.setMatrixAt(i,m))
  mesh.frustumCulled=false
  mesh.renderOrder=2
  parent.add(mesh)
  const great=make(`
    float v=1.-vRay.y,dust=.35+1.3*strata(vec3(vPlace.x*.24+time*.06,vPlace.y*.10-time*.09,vPlace.z*.24)),see=abs(dot(normalize(cameraPosition-vPlace),normalize(vSide)));
    diffuseColor.rgb=vec3(.50,.70,1.)*pow(see,1.7)*(1.-.75*v)*dust*(.7+.3*cos(vRay.x*44.))*power;`,0,'hole')
  const beam=new T.Mesh(new T.CylinderGeometry(5.6,8.2,25,48,1,true),great)
  beam.position.set(1.4,11.4,-.6)
  beam.rotation.set(.05,0,.14)
  beam.renderOrder=2
  beam.frustumCulled=false
  parent.add(beam)
  return {open(v){great.userData.power.value=v;beam.visible=v>0}}
}
