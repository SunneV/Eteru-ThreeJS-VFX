import * as T from 'three'
import {createBlockContext} from '../core/blocks.js'
import {createTracker,makeBlockMaterial} from '../blocks/shared.js'
import {maxOpponents,smooth,stream} from './plan.js'
import {attackDamage} from './damage.js'

const byContact=(a,b)=>a.contact-b.contact||a.id-b.id

// Wrap the full formation including head height and the outer step of an idle
// defender. The CPU intercept and both shell layers share this exact sphere.
export function applyGroupWard(plan){
  const {protector,fortitude=12,type}=plan.config
  if(!plan.enemies[protector-1])return plan
  const formation=plan.enemies.map(o=>new T.Vector3().fromArray(o.home))
  const center=new T.Box3().setFromPoints(formation).getCenter(new T.Vector3())
  const outer=Math.max(...formation.map(p=>p.distanceTo(center)))
  const radius=Math.hypot(outer+.79,2.24)
  const hp=plan.config.wardHp??240,hpMode=plan.config.durability==='hp'
  const field=plan.groupWard={center,radius,caster:protector-1,start:0,breach:Infinity,fortitude,hp}
  // A meteor has one physical body and several per-victim reaction events.
  const meteor=type==='meteor'
  const impacts=plan.events.filter(e=>!e.secondary&&(!meteor||!e.index)).sort(byContact)
  let spent=0
  const intercepted=new Set()
  for(const impact of impacts){
    spent+=hpMode?attackDamage(plan.config,impact):1
    const damage=Math.min(1,spent/(hpMode?hp:fortitude))
    const breaks=damage>=1
    if(impact.blastRadius)intercepted.add(impact.beat)
    // Lightning's hold is the residual arc and may overlap the next hit.
    if(breaks)field.breach=impact.contact+(type==='beam'?impact.hold:0)
    const batch=meteor?plan.events.filter(e=>e.beat===impact.beat):[impact]
    for(const e of batch){
      e.defense='ward'
      e.groupWard={primary:e===impact,damage,breaks}
      delete e.barrier
    }
    if(breaks)break
  }
  if(intercepted.size)plan.events=plan.events.filter(e=>!e.secondary||!intercepted.has(e.beat))
  return plan
}

// Shoot a ray from the intended victim toward the attacker. Its positive
// intersection is the near surface, even for a provisional melee stance which
// lies inside the field and still needs to be moved back to strike it.
export function intercept(plan,e,origin){
  const {center,radius}=plan.groupWard
  const {type,variant}=plan.config
  const point=new T.Vector3().fromArray(plan.enemies[e.target].home)
  if(type==='meteor')return center.clone().add(new T.Vector3(0,radius,0))
  if(['thunder','pillar','cloud'].includes(variant)||type==='volley'&&variant==='rain'){
    point.y=center.y+Math.sqrt(radius*radius-point.distanceToSquared(center))
    return point
  }
  point.y+=1.13
  const ray=origin.isVector3?origin.clone():new T.Vector3().fromArray(origin)
  ray.sub(point)
  if(ray.lengthSq()<1e-8)ray.set(-1,0,0)
  ray.normalize()
  const local=point.clone().sub(center)
  const b=local.dot(ray)
  point.addScaledVector(ray,Math.sqrt(b*b+radius*radius-local.lengthSq())-b)
  if(point.y<center.y+.08){
    point.sub(center).setY(0).setLength(Math.sqrt(radius*radius-.08*.08)).setY(.08).add(center)
  }
  return point
}

// Dualize an icosphere. Adjacent polygons share their corners, while all
// triangles inside one panel share a center and therefore light up together.
function panels(radius){
  const facets=new T.IcosahedronGeometry(radius,6),pos=facets.attributes.position
  const cells=new Map(),vertices=[],centers=[]
  const x=new T.Vector3(),y=new T.Vector3()
  for(let i=0;i<pos.count;i+=3){
    const corners=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,i+j))
    const tip=new T.Vector3().add(corners[0]).add(corners[1]).add(corners[2]).setLength(radius)
    for(const point of corners){
      const key=point.toArray().map(n=>Math.round(n*1e4)).join(',')
      if(!cells.has(key))cells.set(key,{point,neighbors:[]})
      cells.get(key).neighbors.push(tip)
    }
  }
  facets.dispose()
  for(const {point,neighbors} of cells.values()){
    if(point.y<-.23*radius)continue
    x.crossVectors(point,neighbors[0]).normalize()
    y.crossVectors(point,x).normalize()
    const angle=p=>Math.atan2(p.dot(y),p.dot(x))
    neighbors.sort((a,b)=>angle(a)-angle(b))
    for(const [j,p] of neighbors.entries()){
      vertices.push(...point,...p,...neighbors[(j+1)%neighbors.length])
      centers.push(...point,...point,...point)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('hub',new T.Float32BufferAttribute(centers,3))
  return geometry
}

// The front advances along chord distance, uncovering a hole immediately
// at the last block. Entries of subsequent projectiles also clear locally.
const opening=`
  uniform float fraction,radius;
  uniform vec3 hole,ports[${maxOpponents}];
  float removal(vec3 p){
    if(fraction<0.)return 0.;
    float reach=.22+fraction*3.48;
    float gap=distance(p,hole)/radius-reach;
    for(int i=0;i<${maxOpponents};i++)gap=min(gap,distance(p,ports[i])/radius-.16);
    return 1.-smoothstep(-.035,.035,gap);
  }
`

function membrane(ctx,tracker,shell,radius,uniforms){
  const mode=['hex','glass','prism','tide'].indexOf(shell)
  let geometry
  if(shell==='hex')geometry=panels(radius)
  else if(shell==='prism')geometry=new T.IcosahedronGeometry(radius,4)
  else geometry=new T.SphereGeometry(radius,shell==='tide'?96:64,shell==='tide'?44:28,0,Math.PI*2,0,Math.PI/2)
  const mat=makeBlockMaterial(ctx,{
    uniforms,
    vertex:`
      uniform float clock;
      uniform vec4 strikes[4];
      varying vec3 local,normalView,toEye,bary;
      varying float stage,crest;
      ${mode===0?'attribute vec3 hub;':''}
      void main(){
        vec3 p=position;
        int k=gl_VertexID%3;
        bary=k==0?vec3(1.,0.,0.):k==1?vec3(0.,1.,0.):vec3(0.,0.,1.);
        vec3 cell=${mode===0?'hub':'position'};
        stage=0.;
        for(int i=0;i<4;i++){
          float d=distance(cell,strikes[i].xyz);
          float dt=strikes[i].w-floor(d*2.15)*.058;
          stage=max(stage,step(0.,dt)*exp(-dt*5.2-.17*d));
        }
        crest=0.;
        ${mode===3?`
          crest=sin(p.y*8.-clock*4.+sin(p.x*3.+clock))*cos(p.z*3.+clock*2.);
          crest+=.46*sin(p.x*9.+clock*4.)*cos(p.z*7.-clock*3.);
          p+=normalize(p)*(.064*crest+.076*stage);
        `:''}
        ${mode===0?'p+=normalize(p)*stage*.047;':''}
        local=p;
        normalView=normalMatrix*normalize(p);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        toEye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`
      uniform vec3 mid,high,low;
      uniform float clock,gain,damage;
      varying vec3 local,normalView,toEye,bary;
      varying float stage,crest;
      ${opening}
      void main(){
        if(local.y<0.)discard;
        vec3 n=normalize(normalView),v=normalize(toEye);
        float fres=pow(1.-abs(dot(n,v)),2.65);
        float base=exp(-local.y*28.);
        float pulse=stage*stage;
        float e=min(bary.x,min(bary.y,bary.z));
        float seam=1.-smoothstep(.004,.012+fwidth(e),e);
        float light=0.;
        vec3 color=mix(mid,high,fres);
        #if ${mode} == 0
          float edge=1.-smoothstep(.008,.015+fwidth(bary.x),bary.x);
          light=.018+edge*(.29+stage)+.16*fres+stage*.38;
          color+=high*(.21+stage*.74)+vec3(.39)*pulse;
        #elif ${mode} == 1
          float reflection=abs(n.y+.24*n.x+.095*sin(clock*.46));
          float band=exp(-abs(reflection-.45)*32.)+.35*exp(-abs(reflection-.5)*68.);
          light=.031+.47*fres+.089*band+.16*pulse;
          color=mix(mid,high,.46+.38*band)+fres*.48;
        #elif ${mode} == 2
          vec3 facet=normalize(cross(dFdx(toEye),dFdy(toEye)));
          float gleam=pow(abs(dot(facet,normalize(vec3(cos(clock),.6,sin(clock))))),16.);
          vec3 spectrum=.52+.48*cos(facet.y*18.+facet.x*12.+clock+vec3(2.,0.,-2.));
          color=mix(high,spectrum,.67)+gleam*.64;
          light=.068+seam*.39+gleam*.29+stage*.48;
        #else
          float foam=smoothstep(.72,1.26,crest+stage*.35);
          float caustic=fbm(local.xz*4.+vec2(local.y,clock*.85));
          color=mix(mid,high,foam+caustic*.33);
          light=.06+foam*.6+fres*.24+stage*.21+caustic*caustic*.24;
        #endif
        gl_FragColor=vec4(color,sat(light+base*.63)*gain*(1.-removal(local)));
      }`
  })
  return tracker.mesh('Ward '+shell,geometry,mat,4)
}

// Keep a persistent crack map on the triangles. Face opening times are baked
// from actual contacts once, so 40 hits cost no more GPU work than a single one.
function shatteredGlass(ctx,tracker,field,hits,uniforms){
  const {center,radius}=field
  const geometry=new T.IcosahedronGeometry(radius,7),pos=geometry.attributes.position
  const tiles=new Float32Array(pos.count*4),timing=new Float32Array(pos.count)
  const rng=stream(ctx.seed,901),p=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<pos.count;i+=3){
    p.set(0,0,0)
    for(let k=0;k<3;k++)p.add(v.fromBufferAttribute(pos,i+k))
    p.multiplyScalar(1/3)
    const seed=rng()
    let at=1e5
    for(const hit of hits){
      const gap=p.distanceTo(v.subVectors(hit.end,center))
      if(gap>radius*(.21+hit.groupWard.damage*.93)*(.54+seed*.78))continue
      at=hit.contact+.085*gap+.048*seed
      break
    }
    for(let j=i;j<i+3;j++){
      p.toArray(tiles,j*4)
      tiles[j*4+3]=seed
      timing[j]=at
    }
  }
  geometry.setAttribute('tile',new T.BufferAttribute(tiles,4))
  geometry.setAttribute('crackAt',new T.BufferAttribute(timing,1))
  const material=makeBlockMaterial(ctx,{
    uniforms,
    vertex:`
      uniform float clock,after,radius,fraction;
      uniform vec3 hole;
      attribute vec4 tile;
      attribute float crackAt;
      varying vec3 rim,local;
      varying float stress,seed,y,split;
      void main(){
        seed=tile.w;
        stress=smoothstep(crackAt,crackAt+.095,clock);
        local=position;
        int k=gl_VertexID%3;
        rim=k==0?vec3(1.,0.,0.):k==1?vec3(0.,1.,0.):vec3(0.,0.,1.);
        float delay=max(.0,distance(tile.xyz,hole)/radius-.22)*.28;
        split=fraction-delay-seed*.027;
        float u=max(0.,split)*1.15;
        vec3 axis=normalize(vec3(.4-seed,.64,sin(seed*52.)));
        float a=u*(5.+11.*seed);
        vec3 q=position-tile.xyz;
        q=q*cos(a)+cross(axis,q)*sin(a)+axis*dot(axis,q)*(1.-cos(a));
        float contract=smoothstep(.0,.44+seed*.28,u);
        vec3 p=tile.xyz+q*(1.-contract);
        p+=axis*dot(axis,q)*(.55-seed)*smoothstep(.0,.12,u)*(1.-contract);
        p+=normalize(tile.xyz)*u*(1.1+4.*seed);
        p.y+=u*(seed*1.4-5.8*u);
        y=p.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragment:`
      uniform vec4 strikes[4];
      uniform vec3 tap;
      uniform float clock,damage,after,gain;
      uniform vec3 mid,high;
      uniform float isGlass,isTide;
      varying float stress,seed,y,split;
      varying vec3 rim,local;
      void main(){
        if(y<0.||local.y<0.)discard;
        float nearEdge=min(rim.x,min(rim.y,rim.z));
        float edge=1.-smoothstep(.008,.015+fwidth(nearEdge),nearEdge);
        float vein=seed<.33?rim.x:seed<.66?rim.y:rim.z;
        float warp=.018*sin(local.x*33.+local.y*27.-local.z*19.);
        float cut=1.-smoothstep(.005,.023+fwidth(vein),abs(vein-.029+warp));
        float impulse=0.;
        for(int i=0;i<4;i++){
          float age=strikes[i].w;
          float d=distance(strikes[i].xyz,local);
          float arc=exp(-abs(d-age*4.4)*14.);
          impulse+=(arc+exp(-d*2.7)*1.5)*(1.-smoothstep(0.,.61,age));
        }
        float pulse=.55+.45*sin(clock*12.+seed*21.);
        float snap=smoothstep(-.012,.045,split);
        float scars=stress*(.5+.54*pulse)*(1.-snap)*(1.-isGlass-isTide);
        float beacon=exp(-4.3*distance(tap,local));
        float energy=cut*scars+impulse*(.49+.36*edge)+beacon*(1.+pulse)+snap*edge*(.23+seed*.45);
        float alpha=energy+.035*stress+snap*(.08+seed*.36+edge*.11);
        vec3 hue=mix(mix(mid,high,.46),vec3(1.,.26,.08),smoothstep(.54,1.,damage)*(1.-isGlass-isTide));
        if(isTide>.5){
          float bead=1.-smoothstep(.05,.46,length(rim-vec3(.333)));
          alpha=mix(alpha,bead*(.27+.54*seed),snap);
          energy=impulse+bead*.51*snap;
        }
        vec3 col=hue*(.57+.54*seed)+energy*.57+vec3(.2,.6,.4)*beacon;
        gl_FragColor=vec4(col,sat(alpha)*gain);
      }`
  })
  return tracker.mesh('Ward fractures',geometry,material,6)
}

// Walk each root and its offshoots on great-circle arcs. A single buffer
// stores the arrival time at every joint, including the small cross fractures.
function spiderweb(ctx,tracker,uniforms,hits,field){
  const {center,radius}=field
  const vertices=[],states=[],chips=[],flights=[]
  const up=new T.Vector3(0,1,0),side=new T.Vector3()
  function line(a,b,start,end,width){
    if(a.y<0&&b.y<0)return
    side.crossVectors(a,b).setLength(width*1.72)
    for(const [p,s] of [[a,1],[a,-1],[b,1],[a,-1],[b,-1],[b,1]]){
      vertices.push(p.x+s*side.x,p.y+s*side.y,p.z+s*side.z)
      states.push(p===a?start:end,s)
    }
  }
  for(const hit of hits){
    const rng=stream(hit.seed,879),damage=hit.groupWard.damage
    const origin=hit.end.clone().sub(center),normal=origin.clone().normalize()
    const x=new T.Vector3().crossVectors(normal,Math.abs(normal.y)>.96?new T.Vector3(1,0,0):up).normalize()
    const y=new T.Vector3().crossVectors(normal,x)
    const count=Math.max(4,Math.round((8+damage*3)/Math.sqrt(1+hits.length*.068)))
    const phase=rng()*6.28,arms=[]
    function arc(base,direction,angle){
      const tangent=direction.clone().addScaledVector(base,-direction.dot(base)/(radius*radius)).normalize()
      return base.clone().multiplyScalar(Math.cos(angle)).addScaledVector(tangent,radius*Math.sin(angle))
    }
    for(let arm=0;arm<count;arm++){
      const a=phase+(arm+.32*rng())*Math.PI*2/count
      const dir=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a))
      const bend=new T.Vector3().crossVectors(normal,dir)
      const reach=(.46+damage*1.1)*(.61+.49*rng())
      const span=(.47+.63*rng())*(.73+.33*damage)
      const nodes=[origin],times=[hit.contact]
      for(let j=1;j<=16;j++){
        const k=j/16
        const skew=(rng()-.5)*(.53+.33*k)
        const p=arc(nodes[j-1],dir.clone().addScaledVector(bend,skew),reach/16)
        const at=hit.contact+span*k**1.25
        line(nodes[j-1],p,times[j-1],at,radius*(.0038-.0025*k))
        nodes.push(p);times.push(at)
        if(j===4||j===9||j===13){
          const branch=dir.clone().addScaledVector(bend,(rng()>.5?1:-1)*(.56+rng()))
          let q=p
          for(let m=1;m<=5;m++){
            const tip=arc(q,branch.clone().addScaledVector(dir,rng()-.5),reach*.043)
            line(q,tip,at+(m-1)*.056,at+m*.056,radius*.00172)
            q=tip
          }
        }
        if(j%4===0&&p.y>0){
          chips.push(...p)
          flights.push(at,rng(),rng())
        }
      }
      arms.push({nodes,times})
    }
    for(const [i,arm] of arms.entries()){
      const next=arms[(i+1)%count]
      for(const j of [2,5,8]){
        if(j>2&&rng()>.58)continue
        const a=arm.nodes[j],b=next.nodes[j+(rng()>.5?1:0)]
        const at=Math.max(arm.times[j],next.times[j])
        const mid=a.clone().lerp(b,.37+.24*rng()).lerp(origin,.12).setLength(radius)
        line(a,mid,at,at+.08,radius*.0024)
        line(mid,b,at+.08,at+.16,radius*.002)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('growth',new T.Float32BufferAttribute(states,2))
  const mat=makeBlockMaterial(ctx,{
    uniforms,
    vertex:`
      attribute vec2 growth;
      varying vec2 mark;
      varying vec3 local;
      void main(){
        mark=growth;
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`
      varying vec2 mark;
      varying vec3 local;
      uniform float clock,gain,damage;
      uniform vec3 high,mid;
      ${opening}
      void main(){
        float age=clock-mark.x;
        if(age<0.||local.y<0.)discard;
        float tip=exp(-age*8.);
        float glint=.5+.5*cos(age*4.+local.y*6.);
        float shine=.4+.26*glint+.35*tip+.12*damage;
        vec3 col=mix(high,mid,abs(mark.y)*.45)+.73*tip;
        gl_FragColor=vec4(col,shine*gain*(1.-removal(local)));
      }`
  })
  tracker.mesh('Glass fracture branches',geo,mat,7)
  const debris=ctx.geo.instancedFrom(new T.OctahedronGeometry(1),chips.length/3,{anchor:[chips,3],launch:[flights,3]})
  const splinters=makeBlockMaterial(ctx,{
    uniforms,
    vertex:`
      attribute vec3 anchor,launch;
      uniform float clock;
      varying float flash;
      void main(){
        float t=clamp(clock-launch.x,0.,.61);
        float spin=launch.y*6.28+t*(14.+launch.z*29.);
        flash=step(.001,t)*(1.-smoothstep(.15,.61,t));
        vec3 q=position*vec3(.024,.055+.086*launch.y,.02)*flash;
        q.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q.xy;
        vec3 p=anchor+normalize(anchor)*t*(.55+1.6*launch.z)+q;
        p.y+=t*(1.6*launch.y-4.9*t);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragment:`
      uniform vec3 high;
      uniform float gain;
      varying float flash;
      void main(){gl_FragColor=vec4(high+.34,flash*gain);}
    `
  })
  tracker.mesh('Glass chips',debris,splinters,8)
}

function conduit(ctx,tracker,uniforms){
  const crystal=tracker.mesh('Ward focus',new T.OctahedronGeometry(.15),
    new T.MeshBasicMaterial({color:ctx.palette[2],transparent:true,blending:T.AdditiveBlending,depthWrite:false}),8)
  const material=makeBlockMaterial(ctx,{
    uniforms,
    vertex:`
      uniform float clock,damage;
      uniform vec3 hand,tap;
      varying vec2 coord;
      void main(){
        coord=uv;
        float v=uv.y,spread=sin(v*3.141593);
        vec3 p=mix(hand,tap,v);
        vec2 jitter=vec2(hash(vec2(v,floor(clock*17.))),hash(vec2(v,floor(clock*17.)+8.)))-.5;
        p.xz+=spread*(jitter*(.14+.24*damage)+.13*vec2(sin(v*8.+clock*3.),cos(v*9.+clock*3.)));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 dir=normalize((mat3(modelViewMatrix)*(tap-hand)).xy+vec2(.0001));
        mv.xy+=vec2(dir.y,-dir.x)*position.x*.23;
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`
      uniform float clock,gain;
      uniform vec3 high;
      varying vec2 coord;
      void main(){
        float edge=abs(coord.x-.5)*2.;
        float core=exp(-edge*8.);
        float pulse=pow(.5+.5*cos(17.*coord.y-17.*clock),4.);
        float light=core+.3*(1.-edge)*(1.+pulse);
        gl_FragColor=vec4(high+core,light*gain);
      }`
  })
  const ribbon=tracker.mesh('Ward feed',new T.PlaneGeometry(1,1,1,38),material,7)
  return (t,after,gain)=>{
    ribbon.visible=crystal.visible=after<0
    crystal.position.copy(uniforms.hand.value)
    crystal.rotation.set(t*3,t*2,0)
    crystal.material.opacity=gain
  }
}

export const wardRise=(field,t)=>smooth((t-field.start)/.26)

export function createGroupWard(group,plan,cast){
  const field=plan.groupWard
  if(!field){
    const skip=()=>{}
    skip.dispose=()=>{}
    return skip
  }
  const {center,radius,caster,breach}=field
  const owner=cast.opponents[caster]
  const hits=plan.events.filter(e=>e.groupWard?.primary).sort(byContact)
  const root=new T.Group()
  root.name='Formation ward'
  root.position.copy(center)
  group.add(root)
  const shell=plan.config.shell??'hex'
  const duration=(plan.config.fractureMs??1600)/1000
  const palette=plan.wardPalette?.length>=3?plan.wardPalette:['#112875','#149aae','#87fff0']
  const ctx=createBlockContext({group:root,duration,seed:plan.config.seed,palette})
  const tracker=createTracker(ctx)
  const ports=Array.from({length:maxOpponents},()=>new T.Vector3(0,-radius*4,0))
  for(const e of plan.events)if(!e.groupWard&&e.launch<breach+duration&&e.contact>breach){
    ports[e.target].copy(intercept(plan,e,e.origin)).sub(center)
  }
  const uniforms={
    clock:{value:0},damage:{value:0},after:{value:0},gain:{value:0},
    fraction:{value:-1},radius:{value:radius},ports:{value:ports},
    hole:{value:hits.at(-1)?.end.clone().sub(center)??new T.Vector3()},
    low:{value:new T.Color(palette[0])},mid:{value:new T.Color(palette[1])},high:{value:new T.Color(palette[2])},
    isGlass:{value:Number(shell==='glass')},isTide:{value:Number(shell==='tide')},
    hand:{value:new T.Vector3()},tap:{value:new T.Vector3()},
    strikes:{value:Array.from({length:4},()=>new T.Vector4())}
  }
  membrane(ctx,tracker,shell,radius,uniforms)
  if(shell==='glass')spiderweb(ctx,tracker,uniforms,hits,field)
  shatteredGlass(ctx,tracker,field,hits,uniforms)
  const feed=conduit(ctx,tracker,uniforms)
  function update(t){
    const after=t-breach,raise=wardRise(field,t)
    const last=hits.findLastIndex(e=>e.contact<=t)
    const damage=hits[last]?.groupWard.damage??0
    const gain=raise*(1-smooth((after/duration-.64)/.36))
    root.visible=gain>0
    uniforms.fraction.value=Math.max(-1,after/duration)
    uniforms.clock.value=t
    uniforms.damage.value=damage
    uniforms.gain.value=gain
    uniforms.after.value=Math.max(-1,after)
    const hand=uniforms.hand.value.copy(owner.point('hand_R')).sub(center)
    uniforms.tap.value.copy(hand).multiplyScalar(.52).setY(radius).setLength(radius)
    for(const [i,strike] of uniforms.strikes.value.entries()){
      const hit=hits[last-i]
      if(!hit){strike.set(0,0,0,2);continue}
      const age=t-hit.contact
      strike.set(hit.end.x-center.x,hit.end.y-center.y,hit.end.z-center.z,
        Math.min(age,.14)+Math.max(0,age-Math.max(.14,hit.hold)))
    }
    feed(t,after,gain)
  }
  update.dispose=()=>{tracker.dispose();root.removeFromParent()}
  return update
}
