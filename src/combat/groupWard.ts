import * as T from 'three'
import {byBeat,lastContact} from './events.js'
import {createBlockContext} from '../core/blocks.js'
import {createTracker,makeBlockMaterial} from '../blocks/shared.js'
import {fromSky,maxOpponents,smooth} from './plan.js'
import {opening,shatteredGlass,spiderweb} from './wardFracture.js'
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
  const meteor=fromSky(plan.config)
  const batches=meteor?byBeat(plan):null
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
    const batch=meteor?batches[impact.beat]:[impact]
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
  if(fromSky(plan.config))return center.clone().setY(center.y+radius)
  const point=new T.Vector3().fromArray(plan.enemies[e.target].home)
  if(variant==='thunder'||variant==='pillar'||variant==='cloud'||type==='volley'&&variant==='rain'){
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
export function createWardPanels(radius,detail=6){
  const facets=new T.IcosahedronGeometry(radius,detail),pos=facets.attributes.position
  const cells=new Map(),vertices=[],centers=[]
  const x=new T.Vector3(),y=new T.Vector3()
  const corners=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  for(let i=0;i<pos.count;i+=3){
    // One retained centre belongs to three adjacent polygons. The input
    // corners are scratch data except for the first visit to a cell.
    const tip=new T.Vector3()
    for(let j=0;j<3;j++)tip.add(corners[j].fromBufferAttribute(pos,i+j))
    tip.setLength(radius)
    for(const point of corners){
      const key=Math.round(point.x*1e4)+','+Math.round(point.y*1e4)+','+Math.round(point.z*1e4)
      let cell=cells.get(key)
      if(!cell){
        cell={point:point.clone(),neighbors:[]}
        cells.set(key,cell)
      }
      cell.neighbors.push(tip)
    }
  }
  facets.dispose()
  for(const {point,neighbors} of cells.values()){
    if(point.y<-.23*radius)continue
    x.crossVectors(point,neighbors[0]).normalize()
    y.crossVectors(point,x).normalize()
    const angle=p=>Math.atan2(p.dot(y),p.dot(x))
    neighbors.sort((a,b)=>angle(a)-angle(b))
    for(let j=0;j<neighbors.length;j++){
      const p=neighbors[j],q=neighbors[(j+1)%neighbors.length]
      vertices.push(point.x,point.y,point.z,p.x,p.y,p.z,q.x,q.y,q.z)
      centers.push(point.x,point.y,point.z,point.x,point.y,point.z,point.x,point.y,point.z)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('hub',new T.Float32BufferAttribute(centers,3))
  return geometry
}

function membrane(ctx,tracker,shell,radius,uniforms){
  const mode=['hex','glass','prism','tide'].indexOf(shell)
  let geometry
  if(shell==='hex')geometry=createWardPanels(radius)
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
      uniform float clock,gain,damage,contour;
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
        float shellEdge=contour*(pow(fres,2.)+.82*base);
        gl_FragColor=vec4(color,(sat(light+base*.63)*gain+shellEdge)*(1.-removal(local)));
      }`
  })
  return tracker.mesh('Ward '+shell,geometry,mat,4)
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

// Combat precomputes contacts on its timeline. Survival supplies live strikes
// in the same shell-local coordinates and has no staff feeding the dome.
export function createWardSurface(root,field,{shell='hex',duration=1.6,palette=undefined,seed,hits=[]}){
  const {center,radius}=field
  const colors=palette?.length>=3?palette:['#112875','#149aae','#87fff0']
  const ctx=createBlockContext({group:root,duration,seed,palette:colors})
  const tracker=createTracker(ctx)
  const ports=Array.from({length:maxOpponents},()=>new T.Vector3(0,-radius*4,0))
  const uniforms={
    clock:{value:0},damage:{value:0},after:{value:0},gain:{value:0},contour:{value:0},
    fraction:{value:-1},radius:{value:radius},ports:{value:ports},
    hole:{value:hits.at(-1)?.end.clone().sub(center)??new T.Vector3()},
    low:{value:new T.Color(colors[0])},mid:{value:new T.Color(colors[1])},high:{value:new T.Color(colors[2])},
    isGlass:{value:Number(shell==='glass')},isTide:{value:Number(shell==='tide')},
    hand:{value:new T.Vector3()},tap:{value:new T.Vector3()},
    strikes:{value:Array.from({length:4},()=>new T.Vector4())}
  }
  const surface=membrane(ctx,tracker,shell,radius,uniforms)
  if(shell==='glass')spiderweb(ctx,tracker,uniforms,hits,field)
  const shards=shatteredGlass(ctx,tracker,field,hits,uniforms)
  return {ctx,tracker,uniforms,surface,shards}
}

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
  const {ctx,tracker,uniforms}=createWardSurface(root,field,{
    shell,duration,palette:plan.wardPalette,seed:plan.config.seed,hits
  })
  for(const e of plan.events)if(!e.groupWard&&e.launch<breach+duration&&e.contact>breach){
    uniforms.ports.value[e.target].copy(intercept(plan,e,e.origin)).sub(center)
  }
  const feed=conduit(ctx,tracker,uniforms)
  function update(t){
    const after=t-breach,raise=wardRise(field,t)
    const last=lastContact(hits,t)
    const damage=hits[last]?.groupWard.damage??0
    const gain=raise*(1-smooth((after/duration-.64)/.36))
    root.visible=gain>0
    uniforms.fraction.value=Math.max(-1,after/duration)
    uniforms.clock.value=t
    uniforms.damage.value=damage
    uniforms.gain.value=gain
    uniforms.after.value=Math.max(-1,after)
    const hand=uniforms.hand.value
    hand.copy(owner.point('hand_R',hand)).sub(center)
    uniforms.tap.value.copy(hand).multiplyScalar(.52).setY(radius).setLength(radius)
    const strikes=uniforms.strikes.value
    for(let i=0;i<strikes.length;i++){
      const strike=strikes[i]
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
