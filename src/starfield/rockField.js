import * as T from 'three'
import {mulberry32} from '../core/rng.js'
import {disposeTree} from '../core/dispose.js'
import {noiseVolume} from '../core/volume.js'

// One periodic volume serves the silhouette and material of both batches.
// Sample it in stone space so every mineral vein turns with its parent.
const shared=`
  uniform highp sampler3D mineral;
  varying vec3 vStone,vSeam,vEast,vNorth;
  varying vec4 vPit,vOre;
`
const shape=`
  vec3 direction=normalize(position);
  vec3 seed=sin(geology.x*vec3(3.2,5.7,9.1)+vec3(1.,.6,2.1));
  vec3 axis=normalize(seed);
  vec4 slab=textureLod(mineral,seed+direction*.069,0.);
  vec4 ridge=textureLod(mineral,seed+direction*.176+slab.yzz*.036,0.);
  float relief=.974+.245*(slab.x-.5)+.185*(ridge.w-.5)-.066*abs(slab.z-slab.y);
  vec3 body=direction*relief*(.864+.205*abs(seed));
  // Shear off two faces, keeping most of the collision shell intact.
  float ledge=.54+.17*abs(seed.z);
  body-=axis*max(0.,dot(body,axis)-ledge)*.64;
  body+=axis.yzx*max(0.,-dot(body,axis.yzx)-.74)*.68;
  if(geology.w>0.)body.y-=max(0.,body.y+.13)*.48;
  transformed=body;
  vEast=normalize(normalMatrix*instanceMatrix[0].xyz);
  vNorth=normalize(normalMatrix*instanceMatrix[1].xyz);
  vStone=body;
  vSeam=seed;
  vPit=scorch;
  vOre=geology;
`

const surface=`
  // Only cut away foreground rock in the pilot silhouette. A body
  // between the bow and the target remains solid cover at all times.
  if(bridge.w>0.&&vViewPosition.z<-bridge.z){
    vec2 offset=vViewPosition.xy*bridge.z/vViewPosition.z-bridge.xy;
    float iris=1.-smoothstep(.72,1.19,length(offset)/bridge.w);
    float depth=smoothstep(.04,1.,(-bridge.z-vViewPosition.z)/bridge.w);
    float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(iris*depth>threshold)discard;
  }
  vec3 uvw=vStone*(.151+.062*smoothstep(.35,4.4,vOre.y))+vSeam;
  vec4 layer=texture(mineral,uvw);
  vec4 split=texture(mineral,uvw*3.47+layer.xyz*.069);
  vec4 grit=texture(mineral,uvw*13.53+split.xyz*.052);
  float strata=dot(vStone,normalize(vSeam))+.32*layer.x+.103*split.y;
  float iron=smoothstep(.48,.71,layer.z*.57+split.z*.43);
  float seam=abs(fract(strata*2.7)-.5);
  float grain=grit.x+.36*split.x;
  float cleavage=abs(.31*layer.w+.69*split.w-.52);
  float crack=(1.-smoothstep(.007,.057,cleavage))*smoothstep(.43,.75,layer.y);
  float shelf=(1.-smoothstep(.01,.085,seam))*(1.-smoothstep(.04,.31,fwidth(strata)));
  float occlusion=clamp((length(vStone)-.68)*2.9,.26,1.);
  float cut=1.-smoothstep(.05,.46,length(normalize(vStone)-vPit.xyz));
  float mica=smoothstep(.96,1.22,grain)*(.23+.77*iron);
  vec3 stone=mix(vec3(.052,.058,.068),vec3(.105,.077,.055),iron);
  float density=.52+.84*layer.r+.61*(grain-.68)+.34*(split.b-.5);
  stone*=max(.15,density)*(1.-.58*crack)*(1.-.3*cut);
  stone+=vec3(.105,.109,.114)*mica+vec3(.059,.046,.039)*shelf;
  diffuseColor.rgb=stone*occlusion;
  roughnessFactor-=.36*mica;
  metalnessFactor+=.39*mica;
  // The loose strata rotate in a stable local basis. Filtering the
  // ridges instead of differentiating the fine grit avoids flicker.
  vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
  vec3 face=normalize(cross(dx,dy));
  mat3 basis=mat3(vEast,vNorth,cross(vEast,vNorth));
  vec3 grainNormal=basis*(.45*(layer.xyz-.5)+.78*(split.zxy-.5)+.55*(grit.yzx-.5));
  normal=normalize(mix(normal,face,.52)+grainNormal);
  float heat=vPit.w*cut*(cut*cut+1.6*crack)+vOre.z*(.14+crack+.15*grain);
  totalEmissiveRadiance+=vec3(1.,.235,.035)*heat;
`

function basalt(volume,bridge){
  const material=new T.MeshStandardMaterial({roughness:.94,metalness:.08})
  material.customProgramCacheKey=()=>'starfield-basalt'
  material.onBeforeCompile=program=>{
    program.uniforms.mineral={value:volume}
    program.uniforms.bridge={value:bridge}
    program.vertexShader=shared+'attribute vec4 geology,scorch;\n'+program.vertexShader
      .replace('#include <begin_vertex>','$&'+shape)
    program.fragmentShader=shared+'uniform vec4 bridge;\n'+program.fragmentShader
      .replace('#include <normal_fragment_maps>','$&'+surface)
      .replace('#include <aomap_fragment>','$&\nreflectedLight.indirectDiffuse*=.45+.53*occlusion;')
  }
  return material
}

function batch(root,geometry,material,size){
  const mesh=new T.InstancedMesh(geometry,material,size)
  geometry.deleteAttribute('uv')
  for(const name of ['geology','scorch']){
    const attribute=new T.InstancedBufferAttribute(new Float32Array(size*4),4)
    geometry.setAttribute(name,attribute.setUsage(T.DynamicDrawUsage))
  }
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=mesh.visible=false
  mesh.count=0
  root.add(mesh)
  return mesh
}

function finish(mesh,n){
  mesh.count=n
  mesh.visible=!!n
  if(!n)return
  mesh.instanceMatrix.needsUpdate=true
  mesh.geometry.attributes.geology.needsUpdate=true
}

function spin(matrix,rock,time){
  const angle=rock.phase+time*rock.spin
  matrix.rotation.set(angle,rock.phase,angle*.39)
}

export function rockField(scene,quality){
  const root=new T.Group(),matrix=new T.Object3D()
  root.name='Navigable asteroid belt'
  scene.add(root)
  const volume=noiseVolume({T,jumpRng:mulberry32})
  volume.minFilter=T.LinearMipmapLinearFilter
  volume.generateMipmaps=true
  const bridge=new T.Vector4(),pilotView=new T.Vector3()
  const material=basalt(volume,bridge)
  const compact=quality.level==='eco'||quality.level==='low'
  const rocks=batch(root,new T.SphereGeometry(1,compact?18:32,compact?11:19),material,44)
  const chips=batch(root,new T.IcosahedronGeometry(1,compact?0:1),material,128)
  const debris=Array.from({length:chips.instanceMatrix.count},()=>({start:Infinity,life:0}))
  const scars=Array.from({length:rocks.instanceMatrix.count},()=>new T.Vector3())
  const normal=new T.Vector3(),axis=new T.Vector3()
  let last,head=0
  function impact(event,battle){
    const rock=battle.rocks[event.rock],site=event.point
    const next=mulberry32(battle.seed^Math.imul(event.serial,7309))
    const pieces=event.broken?(quality.density<.5?22:36):9
    normal.subVectors(site,rock).normalize()
    spin(matrix,rock,event.time)
    scars[rock.id].copy(normal).applyQuaternion(matrix.quaternion.invert())
    for(let i=0;i<pieces;i++){
      const fragment=debris[head++%debris.length],angle=next()*6.283
      const spread=next()*2-1,span=Math.sqrt(1-spread*spread)
      axis.set(Math.cos(angle)*span,spread,Math.sin(angle)*span)
      // A glance throws flakes out through the struck face. A breakup
      // releases a few slower slabs from the core before the fine spray.
      const slab=event.broken&&i<6
      const jet=!event.broken||i>=pieces*.71
      if(jet)axis.addScaledVector(normal,.38-1.6*Math.min(0,axis.dot(normal))).normalize()
      const from=jet?site:rock
      const radius=jet?.04:rock.radius*(slab?.42:.72)
      const speed=(.8+next()*4.6)*(slab?.48:jet?1.36:1)
      const size=slab?rock.radius*(.32+.115*next()):(.04+.17*next()**3)*(event.broken?rock.radius:.64)
      const {x,y,z}=axis
      Object.assign(fragment,{start:event.time,life:(slab?1.85:.7)+next()*1.7,
        x:from.x+x*radius,y:from.y+y*radius,z:from.z+z*radius,
        dx:rock.vx+x*speed,dy:y*speed,dz:rock.vz+z*speed,
        size,angle,spin:(next()-.5)*(slab?3:12),width:slab?.8:.26+.47*next(),
        heat:(slab?.23:jet?1.24:.56)*(.3+next())})
    }
  }
  function draw(battle,events,camera){
    root.visible=!!battle?.rocks
    if(!root.visible)return
    const pilot=battle.units?.[0]
    bridge.w=0
    if(pilot?.hp>0){
      pilotView.copy(pilot).applyMatrix4(camera.matrixWorldInverse)
      bridge.set(pilotView.x,pilotView.y,pilotView.z,Math.max(pilot.radius,pilot.rise))
    }
    if(last!==battle){
      last=battle
      head=0
      for(const piece of debris)piece.start=Infinity
      for(const scar of scars)scar.setScalar(0)
    }
    for(const e of events)if(e.type==='rockHit'||e.type==='debrisHit')impact(e,battle)
    const now=battle.time
    let n=0
    for(const rock of battle.rocks){
      if(!rock.hp||n>=rocks.instanceMatrix.count)continue
      matrix.position.set(rock.x,rock.y,rock.z)
      const scale=rock.radius*T.MathUtils.smoothstep(matrix.position.distanceTo(camera.position),rock.radius+1,rock.radius*1.5+3)
      if(!scale)continue
      spin(matrix,rock,now)
      matrix.scale.setScalar(scale)
      matrix.updateMatrix()
      rocks.setMatrixAt(n,matrix.matrix)
      const scar=scars[rock.id]
      const heat=rock.struck===undefined?0:Math.exp(-5*(now-rock.struck))
      rocks.geometry.attributes.geology.setXYZW(n,rock.phase,rock.radius,0,0)
      rocks.geometry.attributes.scorch.setXYZW(n++,scar.x,scar.y,scar.z,heat)
    }
    finish(rocks,n)
    if(n)rocks.geometry.attributes.scorch.needsUpdate=true
    n=0
    for(const piece of debris){
      const t=now-piece.start
      if(t<0||t>=piece.life)continue
      const size=piece.size*(1-(t/piece.life)**3)
      matrix.position.set(piece.x+t*piece.dx,piece.y+t*piece.dy,piece.z+t*piece.dz)
      matrix.rotation.set(piece.angle+t*piece.spin,t*2,piece.angle-t*piece.spin*.73)
      matrix.scale.set(size*piece.width,size,size*1.42)
      matrix.updateMatrix()
      chips.setMatrixAt(n,matrix.matrix)
      chips.geometry.attributes.geology.setXYZW(n++,piece.angle,piece.size,piece.heat*Math.exp(-t*3),1)
    }
    finish(chips,n)
  }
  return {draw,dispose(){
    last=null
    volume.dispose()
    disposeTree(root)
  }}
}
