import * as T from 'three'
import {mistVolume} from './mistVolume.js'

// A long take must support arbitrary cuts, reverse seeks and offline frames.
// Evaluate a low bank directly from the authored clock and a short swept path.
// The volume pass adds height, 3D noise, light and scene-depth occlusion.
const capacity=16
const maxShields=4
const shade=`
  uniform float resolution,span,clock;
  uniform vec2 breeze;
  uniform int activeWakes,shieldCount;
  uniform vec4 shields[${maxShields}],normals[${maxShields}];
  uniform int panelMask[${capacity}];
  uniform vec4 paths[${capacity}],shapes[${capacity}];
  void main(){
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 p=(uv-.5)*span;
    vec2 q=p-breeze*clock;
    float billow=fbm(q*.42+vec2(.14*sin(q.y+clock*.27),.23*cos(q.x*.74-clock*.22)));
    float tendrils=noise(q*vec2(.91,2.1)+billow*2.7);
    float mass=smoothstep(.22,.86,billow+.28*(tendrils-.5));
    float lift=.37*(billow-.5)+.092*(tendrils-.5);
    float flash=0.;
    float energy=0.;
    float openAir=1.;
    for(int j=0;j<shieldCount;j++){
      vec4 s=shields[j],n=normals[j];
      vec3 qLocal=vec3(p.x-s.x,.35-s.y,p.y-s.z);
      float side=dot(qLocal,n.xyz);
      float d=n.w>0.?length(qLocal)-s.w:max(abs(side)-.15,length(qLocal-side*n.xyz)-s.w);
      openAir*=mix(1.,smoothstep(-.1,.19,d),abs(n.w));
      energy+=abs(n.w)*(1.-smoothstep(.0,.56,abs(d)))*.55;
    }
    for(int i=0;i<activeWakes;i++){
      vec4 shape=shapes[i];
      vec2 a=paths[i].xy,v=paths[i].zw-a;
      float t=clamp(dot(p-a,v)/max(dot(v,v),.0001),0.,1.);
      float d=length(p-a-v*t);
      if(d>shape.x*1.9)continue;
      float h=mix(shape.y,shape.z,t);
      float amount=(1.-smoothstep(.15,2.25,h))*mix(.56,1.,t)*min(1.,abs(shape.w));
      // Test a cast against the actual raised plane before adding a
      // luminous lip. Analytic wakes must not shine through the shield.
      if(panelMask[i]!=0){
        vec2 origin=a+v*t;
        vec2 ray=p-origin;
        for(int j=0;j<shieldCount;j++){
          if((panelMask[i] & (1<<j))==0)continue;
          vec4 s=shields[j],n=normals[j];
          float denom=dot(ray,n.xz);
          if(abs(denom)<.0001)continue;
          float hit=(dot(s.xz-origin,n.xz)+(s.y-h)*n.y)/denom;
          if(hit<-.01||hit>1.||hit<=.01&&denom>0.)continue;
          float edge=length(vec3(origin+ray*hit-s.xz,h-s.y));
          amount*=mix(1.,smoothstep(s.w-.08,s.w+.08,edge),-n.w);
        }
      }
      float r=d/shape.x+.21*(billow-.5);
      float core=1.-smoothstep(.24,1.,r);
      float rim=1.-smoothstep(.0,.56,abs(r-1.08));
      mass*=1.-core*amount;
      energy+=amount*rim;
      flash+=amount*rim*max(0.,shape.w);
    }
    mass=openAir*(mass+min(.66,energy*.43))*(1.-smoothstep(.32,.49,length(uv-.5)));
    gl_FragColor=vec4(lift+.23*min(1.,energy),min(1.,energy*.69),mass,min(flash,1.));
  }
`
const uniform=value=>({value})
const vectors=length=>uniform(Array.from({length},()=>new T.Vector4()))
// Traced blocks already supply their own world-space paths via interaction.
const mistInteraction=new Map([
  ['blk-shockwave-ring','ring'],['blk-cloud-parting-blast','ring'],['blk-volume-plume','ring'],
  ['blk-water-serpent','shield'],
  ['blk-zoltraak-barrage','traced'],['blk-beam-tube','traced'],
  ['blk-homing-ribbons','traced'],['blk-aether-loom','traced']
])

function mistGrid(quality,fields,outdoor){
  const breeze=new T.Vector2(.16,.047)
  const draft=fields.find(f=>f.type==='wind'&&f.direction)
  if(draft)breeze.set(draft.direction[0],draft.direction[2]).multiplyScalar(.12*(draft.strength??1))
  return {
    cells:uniform(quality==='eco'?144:224),span:uniform(outdoor?80:54),layers:uniform(1),
    clock:uniform(0),breeze:uniform(breeze),vertical:uniform(new T.Vector4(0,0,0,1.65)),
    mistLook:uniform(new T.Vector3(outdoor?.28:.36,outdoor?.76:.84,.16)),
    mistLow:uniform(new T.Vector3(...(outdoor?[.43,.34,.25]:[.105,.145,.21]))),
    mistHigh:uniform(new T.Vector3(...(outdoor?[.91,.73,.53]:[.44,.55,.72]))),
    paths:vectors(capacity),shapes:vectors(capacity),activeWakes:uniform(0),
    shields:vectors(maxShields),normals:vectors(maxShields),shieldCount:uniform(0),
    panelMask:uniform(new Int32Array(capacity))
  }
}

export function sceneMist(renderer,quality,schedule){
  if(!schedule.stage||!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))return
  const outdoor=schedule.stage.preset==='meadow-aqueduct'
  const grid=mistGrid(quality,schedule.fields,outdoor)
  // Breeze and grid size are fixed for this take. At a paused time an edit
  // may still move a rig, change a traced path or resize a raised panel.
  // The panel mask is a deterministic function of these same vectors.
  let revision=0,wakes=0,shields=0
  function setVector(v,x,y,z,w){
    if(Object.is(v.x,x)&&Object.is(v.y,y)&&Object.is(v.z,z)&&Object.is(v.w,w))return
    v.set(x,y,z,w)
    revision++
  }
  function densityRevision(){
    if(wakes!==grid.activeWakes.value||shields!==grid.shieldCount.value){
      wakes=grid.activeWakes.value
      shields=grid.shieldCount.value
      revision++
    }
    return revision
  }
  let volume,triangle
  function set(enabled){
    if(enabled&&!volume){
      triangle=new T.BufferGeometry()
      triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
      const glow=new T.Color(outdoor?'#ffdab1':'#a0dfff')
      volume=mistVolume(renderer,quality,triangle,grid,glow,{fragment:shade,revision:densityRevision})
    }else if(!enabled&&volume){
      volume.dispose()
      triangle.dispose()
      triangle=null
      volume=null
    }
  }
  // The fragment shader rejects a wake beyond 1.9 radii. Its ray ends
  // there or earlier, so a disjoint panel cannot attenuate it. Include the
  // .08 m feather and a margin for float rounding. Leave exact hits to GLSL.
  function considerPanel(i,j){
    const shape=grid.shapes.value[i]
    if(shape.w<=0||grid.normals.value[j].w>=0)return
    const path=grid.paths.value[i],s=grid.shields.value[j]
    const vertical=s.w+.25,reach=vertical+1.9*shape.x
    if(s.y<Math.min(shape.y,shape.z)-vertical||s.y>Math.max(shape.y,shape.z)+vertical||
       s.x<Math.min(path.x,path.z)-reach||s.x>Math.max(path.x,path.z)+reach||
       s.z<Math.min(path.y,path.w)-reach||s.z>Math.max(path.y,path.w)+reach)return
    grid.panelMask.value[i]|=1<<j
  }
  function wake(a,b,r,light=-1){
    if(!a||!b||Math.min(a[1],b[1])>=2.25||r<.04||grid.activeWakes.value>=capacity)return
    const i=grid.activeWakes.value++
    setVector(grid.paths.value[i],a[0],a[2],b[0],b[2])
    setVector(grid.shapes.value[i],r,a[1],b[1],light)
    grid.panelMask.value[i]=0
    if(light>0)for(let j=0;j<grid.shieldCount.value;j++)considerPanel(i,j)
  }
  // Blocks already know the real world-space trajectory, including a
  // frozen release pose, deflection, target motion and individual bolt delay.
  const a=new T.Vector3(),b=new T.Vector3(),start=[0,0,0],end=[0,0,0]
  function trail(from,to,radius,strength,tail=0,head=1){
    if(strength<=.001)return
    a.lerpVectors(from,to,tail).toArray(start)
    b.lerpVectors(from,to,head).toArray(end)
    wake(start,end,radius,strength)
  }
  function shield(holder,radius,panels,raise){
    if(raise<=0||grid.shieldCount.value>=maxShields)return
    holder.updateWorldMatrix(true,false)
    const m=holder.matrixWorld
    a.setFromMatrixPosition(m)
    b.set(0,0,1).transformDirection(m)
    const i=grid.shieldCount.value++
    setVector(grid.shields.value[i],a.x,a.y,a.z,radius*m.getMaxScaleOnAxis()*raise)
    setVector(grid.normals.value[i],b.x,b.y,b.z,panels?-raise:raise)
    if(panels)for(let k=0;k<grid.activeWakes.value;k++)considerPanel(k,i)
  }
  function wave(group,radius,strength){
    group.updateWorldMatrix(true,false)
    const matrix=group.matrixWorld
    a.setFromMatrixPosition(matrix).toArray(start)
    wake(start,start,radius*matrix.getMaxScaleOnAxis(),strength)
  }
  const interaction={trail,shield,wave}
  function begin(sim,rigs){
    if(!volume)return
    if(!Object.is(grid.clock.value,sim))revision++
    grid.clock.value=sim
    grid.activeWakes.value=0
    grid.shieldCount.value=0
    for(const rig of rigs.values()){
      if(!rig.group?.visible)continue
      const now=rig.getSocket?.('origin')??rig.group.position.toArray(start)
      const then=rig.sampleSocket?.('origin',Math.max(0,sim-.34))??now
      const travel=Math.hypot(now[0]-then[0],now[2]-then[2])
      wake(travel>6?now:then,now,.83+Math.min(travel,3)*.17)
    }
    return interaction
  }
  function update(display,actors,spawns,anchors){
    if(!volume)return
    const endpoint=ref=>Array.isArray(ref)?ref:anchors.get(ref)
    for(const {node,spec} of actors){
      if(!node.visible)continue
      const render=spec.doc.render
      if(!render)continue
      const params=render.params??{}
      const [from,to]=spec.at
      const age=(display/schedule.duration-from)/Math.max(.00001,to-from)
      const fade=T.MathUtils.smoothstep(age,0,.12)*(1-T.MathUtils.smoothstep(age,.7,1))
      const mode=mistInteraction.get(render.kind)
      if(mode==='shield'||mode==='ring'){
        const pos=spec.anchor?anchors.get(spec.anchor):node.position.toArray(start)
        if(mode==='shield')wake(pos,pos,(params.radius??1)*spec.scale,.92*fade)
        else{
          const size=Math.min(13,(params.maxRadius??params.domeRadius??params.radius??2)*spec.scale)
          wake(pos,pos,size*(1-(1-age)**2),fade)
        }
      }else if(params.from&&params.to&&mode!=='traced'){
        wake(endpoint(params.from),endpoint(params.to),.43+(params.radius??.15),.75*fade)
      }
    }
    for(const {node} of spawns){
      if(!node.visible)continue
      const p=node.position.toArray(start)
      wake(p,p,.53,.42)
    }
  }
  set(schedule.stage.params?.mist!==false)
  return {set,begin,update,get volume(){return volume},dispose:()=>set(false)}
}
