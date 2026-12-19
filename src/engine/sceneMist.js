import * as T from 'three'
import {mistVolume} from './mistVolume.js'

// A long take must support arbitrary cuts, reverse seeks and offline frames.
// Evaluate a low bank directly from the authored clock and a short swept path.
// The volume pass adds height, 3D noise, light and scene-depth occlusion.
const capacity=16
const shade=`
  uniform float resolution,span,clock;
  uniform vec2 breeze;
  uniform int activeWakes,shieldCount;
  uniform vec4 shields[4],normals[4];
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
      vec3 q=vec3(p.x-s.x,.35-s.y,p.y-s.z);
      float side=dot(q,n.xyz);
      float d=n.w>0.?length(q)-s.w:max(abs(side)-.15,length(q-side*n.xyz)-s.w);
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
      if(shape.w>0.)for(int j=0;j<shieldCount;j++){
        vec4 s=shields[j],n=normals[j];
        if(n.w>=0.)continue;
        vec2 origin=a+v*t;
        vec2 ray=p-origin;
        float denom=dot(ray,n.xz);
        if(abs(denom)<.0001)continue;
        float hit=(dot(s.xz-origin,n.xz)+(s.y-h)*n.y)/denom;
        if(hit<-.01||hit>1.||hit<=.01&&denom>0.)continue;
        float edge=length(vec3(origin+ray*hit-s.xz,h-s.y));
        amount*=mix(1.,smoothstep(s.w-.08,s.w+.08,edge),-n.w);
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
const rings=new Set(['blk-shockwave-ring','blk-cloud-parting-blast','blk-volume-plume'])
const shields=new Set(['blk-water-serpent'])
const traced=new Set(['blk-zoltraak-barrage','blk-beam-tube','blk-homing-ribbons','blk-aether-loom'])

export function sceneMist(renderer,quality,schedule){
  const outdoor=schedule.stage?.preset==='meadow-aqueduct'
  if(!schedule.stage||!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))return
  const breeze=new T.Vector2(.16,.047)
  const draft=schedule.fields.find(f=>f.type==='wind'&&f.direction)
  if(draft)breeze.set(draft.direction[0],draft.direction[2]).multiplyScalar(.12*(draft.strength??1))
  const grid={
    cells:uniform(quality==='eco'?144:224),span:uniform(outdoor?80:54),layers:uniform(1),
    clock:uniform(0),breeze:uniform(breeze),vertical:uniform(new T.Vector4(0,0,0,1.65)),
    mistLook:uniform(new T.Vector3(outdoor?.28:.36,outdoor?.76:.84,.16)),
    mistLow:uniform(new T.Vector3(...(outdoor?[.43,.34,.25]:[.105,.145,.21]))),
    mistHigh:uniform(new T.Vector3(...(outdoor?[.91,.73,.53]:[.44,.55,.72]))),
    paths:vectors(capacity),shapes:vectors(capacity),activeWakes:uniform(0),
    shields:vectors(4),normals:vectors(4),shieldCount:uniform(0)
  }
  let volume,triangle
  function set(enabled){
    if(enabled&&!volume){
      triangle=new T.BufferGeometry()
      triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
      const glow=new T.Color(outdoor?'#ffdab1':'#a0dfff')
      volume=mistVolume(renderer,quality,triangle,grid,glow,shade)
    }else if(!enabled&&volume){
      volume.dispose()
      triangle.dispose()
      volume=null
    }
  }
  function wake(a,b,r,light=-1){
    if(!a||!b||Math.min(a[1],b[1])>=2.25||r<.04||grid.activeWakes.value>=capacity)return
    const i=grid.activeWakes.value++
    grid.paths.value[i].set(a[0],a[2],b[0],b[2])
    grid.shapes.value[i].set(r,a[1],b[1],light)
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
    if(raise<=0||grid.shieldCount.value>=4)return
    holder.updateWorldMatrix(true,false)
    const m=holder.matrixWorld
    a.setFromMatrixPosition(m)
    b.set(0,0,1).transformDirection(m)
    const i=grid.shieldCount.value++
    grid.shields.value[i].set(a.x,a.y,a.z,radius*m.getMaxScaleOnAxis()*raise)
    grid.normals.value[i].set(b.x,b.y,b.z,panels?-raise:raise)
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
    grid.clock.value=sim
    grid.activeWakes.value=0
    grid.shieldCount.value=0
    for(const rig of rigs.values()){
      if(!rig.group?.visible)continue
      const now=rig.getSocket?.('origin')??rig.group.position.toArray()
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
      const [start,end]=spec.at
      const age=(display/schedule.duration-start)/Math.max(.00001,end-start)
      const fade=T.MathUtils.smoothstep(age,0,.12)*(1-T.MathUtils.smoothstep(age,.7,1))
      if(shields.has(render.kind)||rings.has(render.kind)){
        const pos=spec.anchor?anchors.get(spec.anchor):node.position.toArray()
        if(shields.has(render.kind))wake(pos,pos,(params.radius??1)*spec.scale,.92*fade)
        else{
          const size=Math.min(13,(params.maxRadius??params.domeRadius??params.radius??2)*spec.scale)
          wake(pos,pos,size*(1-(1-age)**2),fade)
        }
      }else if(params.from&&params.to&&!traced.has(render.kind)){
        wake(endpoint(params.from),endpoint(params.to),.43+(params.radius??.15),.75*fade)
      }
    }
    for(const {node} of spawns){
      if(!node.visible)continue
      const p=node.position.toArray()
      wake(p,p,.53,.42)
    }
  }
  set(schedule.stage.params?.mist!==false)
  return {set,begin,update,get volume(){return volume},dispose:()=>set(false)}
}
