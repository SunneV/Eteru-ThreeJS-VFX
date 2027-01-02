import * as T from 'three'
import {instancedPlane} from '../core/geometry/instanced.js'
import {fxMaterial} from '../core/material.js'
import {MAX_BANDS,TRACE_TIME} from './countZones.js'

// The long axis bends into an arc for Eclipse. Only a narrow ribbon is
// rasterised, even for the outermost ring. The fragment still evaluates
// the exact radius and angular cutoff, independent of tessellation.
const vertex=`
  uniform float trace;
  attribute vec4 frame;
  attribute vec3 band;
  varying vec2 local;
  varying vec3 limits;
  varying float along;
  void main(){
    limits=band;
    along=.5+.5*position.y;
    local=position.xy*(band.yx+.21);
    if(band.z>0.){
      float a=3.14159265+position.y*(3.14159265-band.z+.21/(band.x-band.y));
      local=(band.x+local.x)*vec2(sin(a),cos(a));
    }
    vec2 p=frame.xy+local.y*frame.zw+local.x*vec2(frame.w,-frame.z);
    // Only the spent strike rises off the floor. Until impact the outline
    // stays planar and never shifts away from the contact boundary.
    float lift=smoothstep(.0,.13,trace)*(1.-smoothstep(.15,.92,trace));
    float crack=.53+.27*sin(along*183.+frame.x)+.21*cos(along*47.+frame.y);
    float taper=smoothstep(.0,.049,min(along,1.-along));
    float ridge=pow(1.-abs(position.x),3.)*lift*taper*(.17+.77*crack);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.079+ridge,p.y,1.);
  }`

const fragment=`
  uniform float charge,clock,trace;
  varying vec2 local;
  varying vec3 limits;
  varying float along;
  void main(){
    float across=local.x;
    float end=abs(local.y)-limits.x;
    if(limits.z>0.){
      float r=length(local);
      across=r-limits.x;
      end=(local.y-r*cos(limits.z))/sin(limits.z);
    }
    float signedEdge=max(abs(across)-limits.y,end);
    float aa=clamp(.65*fwidth(signedEdge),.01,.058);
    float d=abs(signedEdge);
    float rim=1.-smoothstep(.011,.046+aa,d);
    float shadow=1.-smoothstep(.054,.14+aa,d);
    float body=1.-smoothstep(-aa,aa,signedEdge);
    float fill=1.-smoothstep(charge-.008,charge+.008,along);
    float scan=exp(-abs(along-charge)*121.);
    float core=exp(-abs(across)*14.);
    float pulse=cos(along*151.-abs(across)*6.-clock*4.4);
    float hatch=smoothstep(.13,.74,pulse);
    float vein=exp(-abs(across+.041*sin(along*127.+clock*2.6))*34.);
    float marks=smoothstep(.75,.95,cos(along*214.))*exp(-abs(d-.14)*26.);
    float glow=.46+.54*charge+.09*sin(clock*7.);
    vec3 blood=vec3(.77,.009,.038)*(.39+.61*fill);
    vec3 mint=vec3(.051,1.36,.41);
    vec3 ink=blood*(.64+.36*hatch)+vec3(1.,.32,.08)*(scan+.18*core+.28*vein+marks);
    float alpha=body*(.18+fill*.2+glow*.09+scan*.34+marks*.38);
    if(trace>=0.){
      float hot=exp(-trace*5.);
      float flare=exp(-abs(across)*5.);
      ink=mix(blood,vec3(1.44,.076,.013)+flare*vec3(1.5,.71,.12)+vein*1.72,hot);
      alpha=body*(.16+hot*.21+flare*.85+.12*hatch);
      mint=vec3(1.47,.45,.083);
      glow*=hot;
      shadow*=hot;
      rim*=hot;
    }
    ink=mix(ink,vec3(.002,.011,.014),shadow);
    ink+=mint*rim*glow+mint*body*marks*.43;
    alpha=max(alpha,max(.9*shadow,rim));
    gl_FragColor=vec4(ink,alpha*(1.-smoothstep(.06,1.,trace)));
  }`

export function createZoneFx(root,embers){
  const geometry=instancedPlane({count:0,segX:4,segY:96,attributes:{
    frame:[new Float32Array(4*MAX_BANDS),4,true],
    band:[new Float32Array(3*MAX_BANDS),3,true]
  }})
  const {frame,band}=geometry.attributes
  const uniforms={charge:{value:0},clock:{value:0},trace:{value:-1}}
  const mesh=new T.Mesh(geometry,fxMaterial({vertex,fragment,uniforms,
    side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false}))
  mesh.name='Count strike zones'
  mesh.userData.warmBatch=true
  frame.setXYZW(0,0,0,0,1)
  band.setXYZ(0,3,.4,0)
  mesh.visible=mesh.frustumCulled=false
  mesh.renderOrder=6
  root.add(mesh)
  const p=new T.Vector3(),v=new T.Vector3()
  const fire=new T.Color('#ff401c'),gold=new T.Color('#ffcb68'),mint=new T.Color('#65ffb0')
  let previous

  function updateBands(zone){
    geometry.instanceCount=zone.bands.length
    for(let i=0;i<zone.bands.length;i++){
      const b=zone.bands[i]
      frame.setXYZW(i,b.x,b.z,b.dx,b.dz)
      band.setXYZ(i,b.extent,b.width,b.opening)
    }
    frame.needsUpdate=band.needsUpdate=true
    previous=zone
  }

  function sync(e,clock,lod){
    const zone=e.zone
    if(previous!==zone)updateBands(zone)
    mesh.visible=true
    const charge=1-e.windup/e.windupMax
    const trace=zone.released?zone.age/TRACE_TIME:-1
    uniforms.charge.value=charge
    uniforms.clock.value=clock
    uniforms.trace.value=trace
    embers.clear()
    const n=zone.released?12+lod*13:3+lod*2
    for(const b of zone.bands){
      for(let i=0;i<n;i++){
        const seed=i*7.31+b.x*.88+b.dz*3.1
        const flare=.5+.5*Math.sin(seed*1.31)
        const f=zone.released?(i+flare)/n:Math.max(0,charge-.014*i)
        const offset=(zone.released?Math.cos(seed)*(1+trace*.63):i%2?1:-1)*b.width
        let x=offset,z=b.extent*(f*2-1)
        if(b.opening){
          const a=b.opening+(Math.PI-b.opening)*2*f
          x=(b.extent+offset)*Math.sin(a)
          z=(b.extent+offset)*Math.cos(a)
        }
        const lift=zone.released?trace*(1.64+4.4*flare)*(1-.59*trace):.08+.07*flare
        p.set(b.x+x*b.dz+z*b.dx,.12+lift,b.z-x*b.dx+z*b.dz)
        v.set(b.dx*.21+offset*.84,1,b.dz*.21+Math.sin(seed)*.57)
        const tint=zone.released?(i%4?fire:gold):mint
        embers.emit(p,v,.018+.022*flare,zone.released?.12+.31*flare:.092,tint,zone.released?2.8*(1-trace):1.47)
      }
    }
    embers.flush()
  }
  return {sync,hide(){mesh.visible=false}}
}
