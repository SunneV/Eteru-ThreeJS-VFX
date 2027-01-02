import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {instancedPlane} from '../core/geometry/index.js'
import {lcg} from '../core/rng.js'
import {conductionMap} from './conductionField.js'

const U=value=>({value})
const source=new T.Vector2(4.5/32,16.5/32)
const palette=`
  uniform vec3 deep,arc,hot;
  uniform float age,opacity,clock;
`

function layer(root,name,geometry,shader,order){
  const mesh=new T.Mesh(geometry,fxMaterial({
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,...shader
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=order
  mesh.name=name
  root.add(mesh)
  return mesh
}

function puddle(root,uniforms,compact){
  const geo=new T.PlaneGeometry(1,1)
  layer(root,'Conductive waterline',geo,{
    uniforms,fragmentChunks:['hash21_a','noise2d','tau'],
    vertex:`
      varying vec2 p;
      uniform vec2 source,span;
      void main(){
        p=uv;
        vec2 ground=(p-source)*span;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(ground.x,0.,ground.y,1.);
      }`,
    fragment:palette+`
      uniform vec2 source,span;
      uniform sampler2D field;
      varying vec2 p;
      void main(){
        vec4 m=texture2D(field,p);
        float w=clock*TAU;
        float g=noise(p*57.+.4*vec2(cos(w),sin(w)));
        float wet=m.r+.19*(g-.5);
        float border=smoothstep(.35,.55,wet);
        if(border<.005)discard;
        float rim=exp(-abs(wet-.56)*16.);
        float d=length((p-source)*span);
        float flow=noise(p*vec2(13.,43.)+vec2(.34*sin(w),.45*cos(w)));
        float ridge=smoothstep(.72,.99,flow+.08*g);
        vec2 cell=p*vec2(10.,7.);
        float drop=fract(2.*clock+hash(floor(cell)));
        float circles=exp(-63.*abs(length(fract(cell)-.5)-.43*drop))*sin(drop*3.14159);
        vec3 col=vec3(.003,.011,.024)+deep*(.034+.14*flow)+arc*(.024*flow+.052*ridge);
        col+=hot*(ridge*.12+.21*rim+.26*circles);
        float pulse=max(0.,age);
        float front=age*3.24;
        float alive=smoothstep(m.b-.06,m.b+.03,front)*(1.-smoothstep(.33,.9,age));
        float voltage=.76+.24*cos(clock*106.81+m.b*12.);
        float spark=alive*(voltage+1.6*exp(-abs(m.b-front)*18.)+1.27*exp(-abs(m.b+front-1.83)*24.));
        float wire=pow(m.g,18.);
        float spec=pow(m.g,3.);
        float ripple=abs(d-.11-6.1*pulse+.035*g);
        float wave=(exp(-ripple*32.)+.37*exp(-abs(ripple-.19)*38.))*step(0.,age)*(1.-smoothstep(.13,.74,age));
        float hit=exp(-d*3.1-9.*abs(age))*(1.+3.*step(0.,age));
        col+=deep*(wave+.2*hit+spec*alive)*1.5;
        col+=arc*(.32*wave+hit+spark*m.a*(spec*.96+wire*1.1));
        col+=hot*(spark*m.a*wire*3.9+rim*(wave+.36*hit)+.23*hit);
        ${compact?'':'col+=arc*spec*spark*ridge*.64+hot*pow(m.g,45.)*spark*m.a;'}
        gl_FragColor=vec4(col,border*opacity*.94);
      }`
  },2)
}

// A seeded ribbon tree. The first and last samples never move, so the leader
// meets the same wet cell regardless of seed, camera angle or detail level.
function leader(root,uniforms,seed,height,compact,solo){
  const rng=lcg(seed),pos=[],index=[],attrs=[]
  function trace(from,to,steps,spread,weight,phase){
    const points=[]
    for(let i=0;i<=steps;i++){
      const u=i/steps,x=Math.sin(Math.PI*u),p=from.clone().lerp(to,u)
      p.x+=x*spread*(Math.sin(u*11+phase)*.72+rng()-.5)
      p.z+=x*spread*(Math.cos(u*15+phase)*.57+rng()-.5)
      const n=pos.length/3
      for(const side of [-1,1]){
        pos.push(p.x,p.y,p.z)
        attrs.push(side,weight*(1-.58*u),p.y/height,x*spread)
      }
      if(i)index.push(n-2,n-1,n,n,n-1,n+1)
      points.push(p)
    }
    return points
  }
  const main=trace(new T.Vector3(),new T.Vector3(solo?height*.26:0,height,solo?.1:0),40,height*.118,1,rng()*6)
  for(let i=0;i<(compact?2:9);i++){
    const p=main[4+Math.floor(rng()*32)]
    const tip=p.clone().add(new T.Vector3((i%2?.21:-.21)*height,.08*height,(rng()-.5)*height*.2))
    trace(p,tip,13,height*.045,.46,rng()*6)
  }
  const geo=new T.BufferGeometry().setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('branch',new T.Float32BufferAttribute(attrs,4))
  return layer(root,'Rain leader',geo,{
    uniforms,blending:T.AdditiveBlending,
    vertex:palette+`
      attribute vec4 branch;
      varying vec3 v;
      void main(){
        vec3 a=position;
        a.x+=sin(clock*144.5+branch.z*7.)*branch.w*.45;
        vec4 eye=modelViewMatrix*vec4(a,1.);
        eye.x+=branch.x*.22*branch.y;
        v=branch.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragment:palette+`
      varying vec3 v;
      void main(){
        float x=abs(v.x);
        float front=smoothstep(-.108,-.075,age+.074*v.z);
        float back=1.-smoothstep(.115,.47,age);
        float rise=exp(-9.*abs(v.z-7.6*age));
        float flash=(.82+.18*cos(clock*131.))*(.36+1.6*exp(-abs(age)*11.)+rise);
        float core=1.-smoothstep(.06,.17+min(.46,fwidth(v.x)*.45),x);
        gl_FragColor=vec4(hot*core*2.35+arc*exp(-x*3.65),opacity*flash*front*back*v.y);
      }`
  },8)
}

// Small arcs leave and rejoin the same wet path. Sampling the solved route
// at each vertex keeps the return stroke from cutting across a dry island.
function skips(root,uniforms,route,seed){
  if(route.length<3)return
  const rng=lcg(seed^912),pos=[],index=[],attributes=[],span=uniforms.span.value
  for(let k=0;k<8;k++){
    const first=Math.floor((k+.22*rng())*(route.length-1)/8)
    const last=Math.min(route.length-1,first+2+Math.floor(rng()*4))
    const height=span.y*(.024+.076*rng())
    for(let i=0;i<=12;i++){
      const u=i/12,q=first+(last-first)*u,j=Math.floor(q)
      const a=route[j],b=route[Math.min(route.length-1,j+1)]
      const x=(a[0]-4+(b[0]-a[0])*(q-j))*span.x/32
      const z=(a[1]-16+(b[1]-a[1])*(q-j))*span.y/32
      const y=height*Math.sin(Math.PI*u)*(.75+.4*rng())
      const n=pos.length/3
      const phase=q/(route.length-1)
      pos.push(x,y+.01,z,x,y+.01,z)
      attributes.push(-1,phase,k,1,phase,k)
      if(i)index.push(n-2,n-1,n,n,n-1,n+1)
    }
  }
  const g=new T.BufferGeometry().setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('trail',new T.Float32BufferAttribute(attributes,3))
  return layer(root,'Surface streamers',g,{
    uniforms,blending:T.AdditiveBlending,
    vertex:palette+`
      attribute vec3 trail;
      varying vec3 path;
      void main(){
        vec3 p=position;
        p.y*=1.+.21*sin(age*34.+trail.z);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        eye.y+=.052*trail.x;
        path=trail;
        gl_Position=projectionMatrix*eye;
      }`,
    fragment:palette+`
      varying vec3 path;
      void main(){
        float d=abs(path.x);
        float light=age*3.45-path.y;
        float transmit=smoothstep(-.05,.03,light)*(1.-smoothstep(.09,.54,light));
        float reverse=exp(-6.*abs(path.y+age*3.45-2.));
        float spark=.81+.19*cos(age*41.+path.z);
        gl_FragColor=vec4(mix(arc,hot,exp(-8.*d)),(transmit+reverse)*spark*opacity*exp(-3.4*d));
      }`
  },7)
}

function droplets(root,uniforms,seed,compact){
  const n=compact?33:135,rng=lcg(seed^712),drops=[]
  for(let i=0;i<n;i++)drops.push(rng(),rng(),rng(),rng())
  layer(root,'Rain and corona',instancedPlane({count:n,attributes:{drop:[drops,4]}}),{
    uniforms,blending:T.AdditiveBlending,
    vertex:palette+`
      uniform vec2 span,source;
      attribute vec4 drop;
      varying vec2 q;
      varying float strength;
      void main(){
        float f=fract(clock*3.+drop.z);
        vec2 xy=(drop.xy-source)*span;
        vec3 point=vec3(xy.x+(f-1.)*.22,3.8*(1.-f),xy.y);
        vec2 size=vec2(.009,.17)*(.5+drop.w);
        strength=.39*f*f;
        if(drop.w<.46){
          float a=drop.x*6.283185,u=max(0.,age-drop.z*.048);
          point=vec3(cos(a)*u*(1.+3.*drop.z),max(0.,u*(1.+4.*drop.y-10.*u)),sin(a)*u*2.);
          size=vec2(.021,.055)*(.5+drop.y);
          strength=step(.01,point.y)*exp(-4.*u)*2.;
        }
        vec4 eye=modelViewMatrix*vec4(point,1.);
        q=position.xy;
        eye.xy+=q*size;
        gl_Position=projectionMatrix*eye;
      }`,
    fragment:palette+`
      varying vec2 q;
      varying float strength;
      void main(){gl_FragColor=vec4(mix(arc,hot,.68),strength*opacity*max(0.,1.-dot(q,q)));}
    `
  },9)
}

function discharge(group,map,colors,{seed,compact,event=undefined,origin=undefined}){
  const root=new T.Group(),solo=!event
  root.name=solo?'Charged puddle':'Ground current '+event.id
  const uniforms={
    age:U(0),opacity:U(1),clock:U(0),deep:U(colors[0]),arc:U(colors[1]),hot:U(colors[2]),
    source:U(source),span:U(solo?new T.Vector2(8.9,6.7):new T.Vector2(4.85,2.38)),field:U(map?.tex)
  }
  group.add(root)
  if(solo)root.position.set(-3.18,.025,-.09)
  else{
    root.position.set(event.end.x,.03,event.end.z)
    root.rotation.y=Math.atan2(event.end.z-origin[2],origin[0]-event.end.x)
  }
  if(map)puddle(root,uniforms,compact)
  const corona=map&&!compact&&skips(root,uniforms,map.route,seed)
  const bolt=leader(root,uniforms,seed,solo?4.7:Math.max(.2,event.end.y-.03),compact,solo)
  if(solo||!compact)droplets(root,uniforms,seed,compact)
  return (age,clock)=>{
    const fade=solo?1:T.MathUtils.smoothstep(age,-.55,-.13)*(1-T.MathUtils.smoothstep(age,.46,.88))
    root.visible=fade>.001
    bolt.visible=age>=(solo?-.18:0)&&age<.47
    if(corona)corona.visible=age>=0&&age<.86
    uniforms.age.value=age
    uniforms.clock.value=clock
    uniforms.opacity.value=fade
  }
}

export function conductionSolo(group,r){
  const compact=r.lod>=2,layout=r.wetPath??'island'
  const map=layout==='dry'?null:conductionMap(layout,r.seed,compact)
  const step=discharge(group,map,r.colors.map(c=>new T.Color(c)),{seed:r.seed,compact})
  return t=>{
    const clock=(t/r.duration)%1
    step((clock-.34)*r.duration,clock)
  }
}

export function conductionCombat(group,plan,cast,colors){
  const {compact,seed,wetPath='island'}=plan.config
  if(wetPath==='dry')return ()=>{}
  const hits=plan.events.filter(e=>e.damage>0&&e.defense==='hit'&&!e.groupWard)
  if(!hits.length)return ()=>{}
  const map=conductionMap(wetPath,seed,compact)
  const steps=hits.map(event=>discharge(group,map,colors,{
    seed:event.seed,compact,event,origin:plan.beats[event.beat].stance
  }))
  return t=>{
    for(let i=0;i<hits.length;i++)steps[i](t-hits[i].contact,t)
  }
}
