import * as T from 'three'
import {uploadPrefix} from '../combat/uploads.js'
import {fxMaterial} from '../core/material.js'
import {lcg} from '../core/rng.js'

const tau=2*Math.PI
const {smoothstep:fade,clamp}=T.MathUtils
const v=()=>new T.Vector3()

// Sort by arrival, remembering gaps in release order as well. A late dodge
// must not allow a root to join its two neighbours behind the target.
export function growthSites(events,soil,compact){
  const sites=[],links=[],skips=new Set<number>(),joined=new Set()
  const accepted=e=>e.defense==='hit'&&e.damage>0&&!e.groupWard&&!e.barrier
  for(const e of events)if(!accepted(e))skips.add(e.id)
  function interrupted(a,b){
    const lo=Math.min(a,b),hi=Math.max(a,b)
    for(const id of skips)if(id>lo&&id<hi)return true
    return false
  }
  let prev
  for(const e of events.slice().sort((a,b)=>a.contact-b.contact||a.id-b.id)){
    if(!accepted(e)){prev=null;continue}
    const p=new T.Vector3(e.end.x,.034,e.end.z)
    let site=sites.find(s=>s.p.distanceToSquared(p)<.12)
    if(!site){
      const soilWet=soil==='meadow'||(soil==='mixed'&&Math.sin(p.x*1.73+p.z*2.35)>.05)
      site={p,start:e.contact,seed:e.seed,soilWet,hits:[],index:sites.length}
      sites.push(site)
    }
    site.hits.push(e.contact)
    if(prev&&prev.beat===e.beat&&site!==prev.site&&site.soilWet&&prev.site.soilWet&&
       site.p.distanceTo(prev.site.p)<4.2&&!interrupted(e.id,prev.id)){
      const a=site.index,b=prev.site.index
      const key=Math.min(a,b)*events.length+Math.max(a,b)
      if(!joined.has(key)){
        joined.add(key)
        links.push({a:prev.site,b:site,start:e.contact})
      }
    }
    prev={site,id:e.id,beat:e.beat}
  }
  // Keep the first, the strongest interior accent and the final plant.
  // All sites still receive their timed seed flashes.
  const middle=sites.slice(1,-1).sort((a,b)=>b.hits.length-a.hits.length)[0]
  for(const s of sites)s.grow=s.soilWet&&(!compact||s===sites[0]||s===middle||s===sites.at(-1))
  return {sites,links:links.filter(l=>l.a.grow&&l.b.grow)}
}

function petals(compact){
  const geo=new T.PlaneGeometry(1,1,compact?2:6,compact?4:10)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i)*2-1,w=uv.getY(i)
    const width=Math.pow(Math.max(.00002,Math.sin(Math.PI*w)),.73)*(.68+.5*w)
    position.setXYZ(i,u*width,w,.28*Math.sin(w*4.1)+.14*u*u*width)
  }
  return geo
}

function garden(group,arrangement,compact,scale,solo,palette){
  const {sites,links}=arrangement
  if(!sites.length)return ()=>{}
  const herb=fxMaterial({
    side:T.DoubleSide,
    vertex:`varying vec2 q;
      varying vec3 dye,world;
      void main(){
        q=uv;dye=instanceColor;
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragment:`varying vec2 q;
      varying vec3 dye,world;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        float side=abs(q.x*2.-1.);
        float vein=exp(-side*36.);
        float rim=smoothstep(.83,1.,side);
        float fine=pow(max(0.,cos(q.y*48.-side*4.)),12.)*.12;
        float mixLight=.38+.51*abs(dot(n,normalize(vec3(.4,.8,-.4))));
        vec3 c=dye*(mixLight*(.59+.83*q.y)+.65*vein+fine+rim*.82);
        gl_FragColor=vec4(c+vec3(.17,.18,.06)*smoothstep(.76,1.,q.y),1.);
      }`
  })
  const plants=[]
  for(const s of sites){
    const side=s.index%2?-1:1
    plants.push({...s,bend:solo?0:side*.72})
    // Repeated strikes nourish one root. Later shoots fan around the body
    // instead of growing inside it. Each waits for its own confirmed hit.
    if(!solo&&!compact&&s.grow){
      for(let i=1;i<Math.min(s.hits.length,3);i++){
        plants.push({...s,start:s.hits[i],hits:s.hits.slice(i),seed:s.seed+i*1249,
          bend:i===1?-.82*side:.42,secondary:i})
      }
    }
  }
  const flowerCount=plants.filter(s=>s.grow).length
  function pool(name,geo,mat,capacity){
    const mesh=new T.InstancedMesh(geo,mat,Math.max(1,capacity))
    mesh.name=name;mesh.count=0;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  const leaves=pool('Folded calyx and petals',petals(compact),herb,flowerCount*(compact?9:30))
  const stems=pool('Vine joints',new T.CylinderGeometry(.76,1,1,compact?4:7),
    new T.MeshBasicMaterial(),links.length*12+flowerCount*5)
  const pollen=pool('Seed and pollen',new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }),plants.length+flowerCount*(compact?1:19))
  const pools=[leaves,stems,pollen]
  const dummy=new T.Object3D(),axis=new T.Vector3(0,1,0),dir=v(),tip=v(),base=v(),a=v(),b=v(),c=v()
  const tint=new T.Color(),gold=new T.Color('#ffbf43'),mint=new T.Color('#8dffab').lerp(palette[1],.38)
  const pine=new T.Color('#11825a').lerp(palette[0],.35),petal=new T.Color('#ff9c8b').lerp(palette[2],.18)
  const leafCount=compact?3:7,outer=compact?6:11,count=compact?6:18
  for(const s of plants){
    const random=lcg(s.seed)
    s.angle=random()*tau
    s.height=(.55+random()*.54)*scale*(s.secondary?.72:1)
    s.outerTint=.17+.19*Math.sin(s.angle)
    s.leaves=Array.from({length:leafCount},(_,i)=>({
      tilt:1.2-.32*Math.sin(i*2.13),spin:s.angle+2.39996*i,
      length:.43+.2*Math.sin(i+s.angle),weight:.14+.38*i/leafCount
    }))
    s.petals=Array.from({length:count},(_,i)=>s.angle+i*tau/(i>=outer?7:outer))
    s.dust=Array.from({length:compact?0:16},()=>[random(),random()*tau,random()])
  }
  function place(mesh,p,x,y,z,color){
    dummy.position.copy(p);dummy.scale.set(x,y,z);dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count,dummy.matrix)
    mesh.setColorAt(mesh.count++,color)
  }
  function stem(u,end,r,amount){
    dir.subVectors(end,u)
    const len=dir.length()
    if(len<.001||amount<.001)return
    dummy.quaternion.setFromUnitVectors(axis,dir.normalize())
    place(stems,c.lerpVectors(u,end,.5),r,len,r,tint.copy(pine).lerp(mint,amount*.65))
  }
  function root(l,t){
    const advance=fade(t-l.start,.025,.5),n=compact?5:12
    if(!advance)return
    a.copy(l.a.p)
    for(let i=1;i<=n;i++){
      const u=i/n*advance,w=Math.sin(u*Math.PI)
      b.lerpVectors(l.a.p,l.b.p,u)
      b.y+=.13*scale*w*(.8+.4*Math.sin(u*11))
      b.z+=.13*scale*w*Math.sin(10*u)
      stem(a,b,.016*scale,advance)
      a.copy(b)
    }
  }
  function plant(s,t,wx,wz){
    const age=t-s.start
    if(age<0)return
    let recent=age,pulses=0
    for(const time of s.hits)if(time<=t){recent=t-time;pulses++}
    const pulse=1-fade(recent,0,.37)
    const fadeOut=solo?1-fade(t,4.55,5.46):1-fade(recent,1.3,2.1)
    if(!fadeOut)return
    dummy.quaternion.identity()
    const rad=(.046+.082*pulse)*scale*fadeOut
    place(pollen,s.p,rad,rad*1.34,rad,tint.copy(gold).multiplyScalar(1.7+pulse*3))
    if(!s.grow)return
    const k=solo?age*.69:age
    const g=fade(k,.07,.63)*fadeOut
    if(g<.002)return
    const r=scale*g,angle=s.angle
    const lift=s.height*g*(1+.04*Math.min(pulses,4))
    const lean=.13*Math.sin(angle+t*2.3)+.036*clamp(wx,-6,6)
    base.copy(s.p)
    for(let i=1;i<=4;i++){
      const u=i*.25
      tip.copy(s.p)
      tip.x+=lift*(.145*Math.sin(u*5+angle)*u+lean*u*u)+s.bend*g*fade(u,0,.8)
      tip.z+=lift*(.1*Math.sin(angle+u*3)*u+.028*clamp(wz,-6,6)*u*u)+(s.secondary===2?.77:0)*g*u
      tip.y+=lift*u
      stem(base,tip,.023*r,g)
      base.copy(tip)
    }
    const open=fade(k,.29,.88),pale=fade(k,.42,.8)
    for(let i=0;i<leafCount;i++){
      const {tilt,spin,length,weight}=s.leaves[i]
      dummy.rotation.set(tilt+lean*.23,spin,0,'YXZ')
      b.lerpVectors(s.p,tip,.03+.36*i/leafCount)
      place(leaves,b,.13*r,length*r,.36*r,tint.copy(pine).lerp(mint,weight))
    }
    for(let i=0;i<count;i++){
      const inner=i>=outer,spin=s.petals[i]
      dummy.rotation.set(.16+open*(inner?.73:1.21)+.05*Math.cos(spin+t*3),spin,0,'YXZ')
      const w=r*(inner?.74:1)*(.35+open*.65)
      if(i===0||i===outer)tint.copy(mint).lerp(petal,pale*(inner?.97:s.outerTint)).multiplyScalar(.57+.57*open+.24*pulse)
      place(leaves,tip,w*(compact?.13:.11),w*.39,w*.24,tint)
    }
    const heart=(.068+.037*open)*r
    place(pollen,tip,heart,heart*1.34,heart,tint.copy(gold).multiplyScalar(2.4+1.6*open))
    for(let i=0;!compact&&i<3;i++){
      const u=(k-.97-.085*i)/1.21
      if(u<=0||u>=1)continue
      const spin=angle+u*4+i*tau/3,rise=Math.sin(u*Math.PI)
      b.copy(tip)
      b.x+=r*((.35+.47*u)*Math.cos(spin)+.095*wx*u)
      b.z+=r*((.35+.32*u)*Math.sin(spin)+.095*wz*u)
      b.y=Math.max(.045,b.y+rise*.24*r-u*u*lift)
      dummy.rotation.set(1.3+Math.sin(spin),spin,2.1*u,'YXZ')
      place(leaves,b,.06*r*rise,.21*r*rise,.16*r*rise,petal)
    }
    for(const [f,spin,phase] of s.dust){
      const u=(k-.42-phase*.42)/1.31
      if(u<=0||u>=1)continue
      const width=(.18+.45*f)*r*(.5+u)
      b.copy(tip)
      b.x+=width*Math.cos(spin+u*3)+.08*wx*u*r
      b.z+=width*Math.sin(spin+u*3)+.08*wz*u*r
      b.y+=r*(1.9*u*(1-u)+u*f*.56)
      const z=(.009+.022*f)*Math.sin(u*Math.PI)*r
      place(pollen,b,z,z*1.9,z,tint.copy(mint).lerp(gold,phase).multiplyScalar(2.1))
    }
  }
  let lastTime,lastX,lastZ
  return (t,wx=1,wz=0)=>{
    if(t===lastTime&&wx===lastX&&wz===lastZ)return
    lastTime=t;lastX=wx;lastZ=wz
    for(const m of pools)m.count=0
    for(const l of links)if((solo?t<5.4:t-l.start<1.6))root(l,t)
    for(const s of plants)plant(s,t,wx,wz)
    for(const m of pools){
      m.visible=m.count>0
      if(!m.visible)continue
      uploadPrefix(m.instanceMatrix,m.count)
      uploadPrefix(m.instanceColor,m.count)
    }
  }
}

export function bloomSolo(group,r){
  const samples=[[-3.4,.15],[-1.85,-.91],[0,.32],[1.73,-.84],[3.25,.25]]
  const events=samples.map(([x,z],i)=>({id:i,beat:0,defense:'hit',damage:1,
    end:{x,z},contact:.16+.37*i,seed:r.seed+613*i}))
  const grow=garden(group,growthSites(events,r.soil??'meadow',r.lod>=2),r.lod>=2,2.04,true,r.colors.map(c=>new T.Color(c)))
  return (t,wx,wz)=>grow(t/r.duration*5.55,wx,wz)
}

export function bloomCombat(group,plan,cast,colors){
  const {soil,compact}=plan.config
  return garden(group,growthSites(plan.events,soil,compact),compact,1.12,false,colors)
}
