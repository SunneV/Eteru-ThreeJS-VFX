import {maxOpponents} from './plan.js'
import {Vector3,Vector4} from 'three'
import {barrierWindow} from './defenses.js'
import {wardRise} from './groupWard.js'

// One caster, one body and shield per opponent, and a formation dome.
// xyz/radius and normal/kind describe each solid in stage coordinates.
const count=2+2*maxOpponents
const vectors=()=>Array.from({length:count},()=>new Vector4())
export function mistObstacles(plan,cast){
  const solids=vectors(),normals=vectors(),active={value:0},dome=plan.groupWard
  const bodies=[cast.hero,...cast.opponents]
  const barriers=cast.opponents.map(o=>{
    const hits=o.events.filter(e=>e.barrier)
    return hits.length?barrierWindow(hits,dome?.breach??0):null
  })
  function add(p,radius,kind,axis?,lift=0){
    if(radius<.02)return
    const i=active.value++
    solids[i].set(p.x,p.y+lift,p.z,radius)
    normals[i].set(axis?.x??0,axis?.y??0,axis?.z??0,kind)
  }
  const expansion={value:0},shield=new Vector3()
  function update(t,dt){
    expansion.value=0
    active.value=0
    if(dome&&t<dome.breach){
      const rise=wardRise(dome,t)
      expansion.value=dome.radius*(rise-wardRise(dome,t-dt))
      add(dome.center,dome.radius*rise,2)
    }
    for(const body of bodies){
      const actor=body.rig.group
      if(actor.visible&&actor.scale.x>.3)add(actor.position,.39*actor.scale.x,0,null,.99*actor.scale.x)
    }
    for(let i=0;i<cast.opponents.length;i++){
      const o=cast.opponents[i]
      const wall=barriers[i]
      if(wall){
        if(t<wall.breach)add(o.ward,wall.radius*wall.riseAt(t),1,o.front)
      }else if(o.defending)add(o.ward,1.2*o.guardWeight,1,o.front)
      else if(o.defense==='guard')add(o.point('weapon_mid',shield),.61,1,o.front)
    }
  }
  return {update,uniforms:{solids:{value:solids},normals:{value:normals},solidCount:active,expansion}}
}

const obstacles=`
  uniform vec4 solids[${count}],normals[${count}];
  uniform int solidCount;
  // Horizontal radius of a sphere or a vertical body capsule.
  float radiusAt(vec4 body,float kind,float y){
    float h=max(0.,abs(y-body.y)-(kind<.5?1.67*body.w:0.));
    return sqrt(max(0.,body.w*body.w-h*h));
  }
`

// A shock is deposited along an expanding front. Clip that source too,
// otherwise a ring could reappear behind a shield despite zero normal flow.
export const visibility=obstacles+`
  float passage(vec2 a,vec2 b,float height,float sourceHeight){
    vec2 path=b-a;
    float visible=1.;
    for(int i=0;i<solidCount;i++){
      vec4 body=solids[i],axis=normals[i];
      vec2 offset=body.xz-a;
      if(axis.w==1.){
        float denom=dot(path,axis.xz);
        if(abs(denom)<.0001)continue;
        float hit=(dot(offset,axis.xz)+(body.y-height)*axis.y)/denom;
        // A front originating on a shield can travel back toward its caster.
        if(hit<-.01||hit>1.||hit<=.01&&denom>0.)continue;
        float d=length(vec3(path*hit-offset,height-body.y));
        visible*=smoothstep(body.w-.09,body.w+.09,d);
      }else{
        float r=radiusAt(body,axis.w,height);
        if(r<=.001)continue;
        if(dot(offset,offset)<r*r){
          // A hit on the curved surface may project inside a wider
          // lower slice. Let it kick the outside air on the near side.
          if(axis.w>1.5){
            float distance3=length(vec3(offset,body.y-sourceHeight));
            if(distance3<body.w-.04||dot(offset,path)>.001)return 0.;
          }
          continue;
        }
        float hit=clamp(dot(offset,path)/max(.0001,dot(path,path)),0.,1.);
        visible*=smoothstep(r-.08,r+.07,length(path*hit-offset));
      }
    }
    return visible;
  }
`

// xy is the closest surface normal, z is signed clearance, w distinguishes
// an expanding dome from the smaller deflectors.
export const obstacleField=obstacles+`
  uniform float heights[8];
  void main(){
    vec2 p=worldAt(cell());
    float h=heights[int(layerId())];
    vec4 nearest=vec4(0.,0.,99.,0.);
    for(int i=0;i<solidCount;i++){
      vec4 body=solids[i],axis=normals[i];
      vec2 v=p-body.xz;
      float d;
      if(axis.w==1.){
        vec3 q=vec3(v.x,h-body.y,v.y);
        float plane=dot(q,axis.xyz);
        vec3 radial=q-axis.xyz*plane;
        float along=length(radial)-body.w;
        d=max(abs(plane)-max(.14,.66*span/cells),along);
        v=d==along?radial.xz:axis.xz*sign(plane);
      }else{
        float radius=radiusAt(body,axis.w,h);
        if(radius<=.001)continue;
        d=length(v)-radius;
      }
      if(d<nearest.z)nearest=vec4(v/max(.0001,length(v)),d,axis.w);
    }
    gl_FragColor=nearest;
  }
`
