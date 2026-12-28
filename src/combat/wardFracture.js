import * as T from 'three'
import {makeBlockMaterial} from '../blocks/shared.js'
import {maxOpponents,stream} from './plan.js'

// The front advances along chord distance, uncovering a hole immediately
// at the last block. Entries of subsequent projectiles also clear locally.
export const opening=`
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

// Keep a persistent crack map on the triangles. Face opening times are baked
// from actual contacts once, so 40 hits cost no more GPU work than a single one.
export function shatteredGlass(ctx,tracker,field,hits,uniforms){
  const {center,radius}=field
  const geometry=new T.IcosahedronGeometry(radius,7),pos=geometry.attributes.position
  const tiles=new Float32Array(pos.count*4),timing=new Float32Array(pos.count)
  const rng=stream(ctx.seed,901),p=new T.Vector3(),v=new T.Vector3()
  // Contact positions and reach are shared by all triangles in the shell.
  const contacts=hits.map(hit=>({
    point:hit.end.clone().sub(center),reach:radius*(.21+hit.groupWard.damage*.93),at:hit.contact
  }))
  for(let i=0;i<pos.count;i+=3){
    p.set(0,0,0)
    for(let k=0;k<3;k++)p.add(v.fromBufferAttribute(pos,i+k))
    p.multiplyScalar(1/3)
    const seed=rng()
    let at=1e5
    for(const hit of contacts){
      const gap=p.distanceTo(hit.point)
      if(gap>hit.reach*(.54+seed*.78))continue
      at=hit.at+.085*gap+.048*seed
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

// Walk each root and its offshoots on great-circle arcs. The same arm
// buffers serve every hit. Only packed triangles and chip seeds persist.
function crackPaths(hits,{center,radius}){
  const vertices=[],states=[],chips=[],flights=[]
  const vector=()=>new T.Vector3()
  const up=vector().setY(1),east=vector().setX(1),side=vector()
  const origin=vector(),normal=vector(),x=vector(),y=vector()
  const direction=vector(),bend=vector(),branch=vector(),tangent=vector(),middle=vector()
  const tips=[vector(),vector()],crossings=[2,5,8]
  const arms=[]
  function vertex(p,sign,time){
    vertices.push(p.x+sign*side.x,p.y+sign*side.y,p.z+sign*side.z)
    states.push(time,sign)
  }
  function line(a,b,start,end,width){
    if(a.y<0&&b.y<0)return
    side.crossVectors(a,b).setLength(width*1.72)
    vertex(a,1,start);vertex(a,-1,start);vertex(b,1,end)
    vertex(a,-1,start);vertex(b,-1,end);vertex(b,1,end)
  }
  function arc(out,base,angle){
    tangent.addScaledVector(base,-tangent.dot(base)/(radius*radius)).normalize()
    return out.copy(base).multiplyScalar(Math.cos(angle)).addScaledVector(tangent,radius*Math.sin(angle))
  }
  function shoot(base,at,reach,rng){
    branch.copy(direction).addScaledVector(bend,(rng()>.5?1:-1)*(.56+rng()))
    let p=base
    for(let i=1;i<=5;i++){
      tangent.copy(branch).addScaledVector(direction,rng()-.5)
      const tip=arc(tips[i%2],p,reach*.043)
      line(p,tip,at+(i-1)*.056,at+i*.056,radius*.00172)
      p=tip
    }
  }
  function grow({nodes,times},hit,angle,rng){
    const damage=hit.groupWard.damage
    direction.copy(x).multiplyScalar(Math.cos(angle)).addScaledVector(y,Math.sin(angle))
    bend.crossVectors(normal,direction)
    const reach=(.46+damage*1.1)*(.61+.49*rng())
    const span=(.47+.63*rng())*(.73+.33*damage)
    times[0]=hit.contact
    for(let j=1;j<=16;j++){
      const k=j/16
      const skew=(rng()-.5)*(.53+.33*k)
      tangent.copy(direction).addScaledVector(bend,skew)
      const p=arc(nodes[j],nodes[j-1],reach/16)
      const at=hit.contact+span*k**1.25
      line(nodes[j-1],p,times[j-1],at,radius*(.0038-.0025*k))
      times[j]=at
      if(j===4||j===9||j===13)shoot(p,at,reach,rng)
      if(j%4===0&&p.y>0){
        chips.push(p.x,p.y,p.z)
        flights.push(at,rng(),rng())
      }
    }
  }
  function join(arm,next,rng){
    for(const j of crossings){
      if(j>2&&rng()>.58)continue
      const a=arm.nodes[j],b=next.nodes[j+(rng()>.5?1:0)]
      const at=Math.max(arm.times[j],next.times[j])
      middle.copy(a).lerp(b,.37+.24*rng()).lerp(origin,.12).setLength(radius)
      line(a,middle,at,at+.08,radius*.0024)
      line(middle,b,at+.08,at+.16,radius*.002)
    }
  }
  for(const hit of hits){
    const rng=stream(hit.seed,879),damage=hit.groupWard.damage
    origin.subVectors(hit.end,center)
    normal.copy(origin).normalize()
    x.crossVectors(normal,Math.abs(normal.y)>.96?east:up).normalize()
    y.crossVectors(normal,x)
    const count=Math.max(4,Math.round((8+damage*3)/Math.sqrt(1+hits.length*.068)))
    const phase=rng()*6.28
    for(let i=0;i<count;i++){
      const angle=phase+(i+.32*rng())*Math.PI*2/count
      arms[i]??={nodes:[origin,...Array.from({length:16},vector)],times:new Float64Array(17)}
      grow(arms[i],hit,angle,rng)
    }
    for(let i=0;i<count;i++)join(arms[i],arms[(i+1)%count],rng)
  }
  return {vertices,states,chips,flights}
}

export function spiderweb(ctx,tracker,uniforms,hits,field){
  const {vertices,states,chips,flights}=crackPaths(hits,field)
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
  const debris=ctx.geo.instancedFromOwned(new T.OctahedronGeometry(1),chips.length/3,{anchor:[chips,3],launch:[flights,3]})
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

// The walk of the cracks alone, for a barrier that draws them in its own way.
export {crackPaths}
