import * as T from 'three'

// obstacles.blockRound projects every surface onto one constant-speed ray.
// Only the live muzzle before the first entry and the moving target beyond
// the last exit can leave that line. Keep all four separate energy losses.
const limit=4
const route=`
  #define ROCK_PATH
  uniform bool routed;
  uniform vec4 firstPath,lastPath,entryAt,exitAt,loss;
  vec4 passage(float t,vec3 origin,vec3 strike){
    vec3 lo=vec3(-travel,firstPath.w,lastPath.w);
    vec3 hi=vec3(firstPath.w,lastPath.w,0.);
    vec3 q=clamp((t-lo)/max(vec3(.000001),hi-lo),0.,1.);
    vec3 p=mix(origin,firstPath.xyz,q.x);
    p+=(lastPath.xyz-firstPath.xyz)*q.y+(strike-lastPath.xyz)*q.z;
    return vec4(p,4.*dot(q.xz,1.-q.xz));
  }
  float energyAt(float t){
    vec4 crossed=smoothstep(entryAt,max(entryAt+.000001,exitAt),vec4(t));
    return sqrt(max(0.,1.-dot(crossed,loss)));
  }
`

// A single path for the nose, moving ribbons, fragments, physical casing
// and the capsule lights. Keep the unimpeded curves on every other shot.
const entry=/\bvec3\s+spine\s*\(float t,float slot,float branch\)\s*\{/
function steer(source,beam){
  // Multi-ray beams converge at the first entry, then fan out on the far side.
  // Segments upstream of the first surface retain their brightness.
  const track=source.replace(entry,match=>route+match)
    .replace('float arc=sin(u*3.14159265);',match=>match+`
      if(routed&&t<0.){
        vec4 section=passage(t,origin,strike);
        base=section.xyz;
        arc=${beam?'section.w':'0.'};
      }`)
  return beam?track.replace('live*primary*k0','live*primary*k0*energyAt(at)'):track
}

export function throughRock(group,linked){
  const vector=()=>({value:new T.Vector4(0,0,0,0)})
  const entryAt=vector(),exitAt=vector(),loss=vector()
  const passages={value:0},firstPath=vector(),lastPath=vector()
  const routed={value:false},sample=new T.Vector3()
  const uniforms={routed,passages,firstPath,lastPath,entryAt,exitAt,loss}
  group.traverse(mesh=>{
    const shader=mesh.material
    if(!shader||!entry.test(shader.vertexShader))return
    const beam=linked&&mesh.name==='Ionised wake'
    shader.vertexShader=steer(shader.vertexShader,beam)
    Object.assign(shader.uniforms,uniforms)
    if(beam)shader.uniforms.strength={value:shader.uniforms.strength.value}
    // Off-axis apertures are not contained by the straight catalog bound.
    const check=mesh.intersectsFrustum
    if(check)mesh.intersectsFrustum=frustum=>routed.value||check(frustum)
  })
  function port(out,p,t){
    const shift=group.position,k=1/group.scale.x
    out.set((p.x-shift.x)*k,(p.y-shift.y)*k,(p.z-shift.z)*k,t)
  }
  // An open tunnel does no work, but still fixes the ray inside the rock.
  // Distances end at the actual stop when another body catches the shot.
  function openChannel(event){
    const from=event.origin??event.from,to=event.miss??event.directEnd
    const length=sample.copy(to).distanceTo(from)
    if(length<1e-6)return
    const lo=T.MathUtils.clamp(event.directSpan[0]/length,0,1)
    const hi=T.MathUtils.clamp(event.directSpan[1]/length,0,1)
    if(hi<=lo)return
    const front=(lo-1)*event.flight,back=(hi-1)*event.flight
    if(!routed.value||front<firstPath.value.w)port(firstPath.value,sample.lerpVectors(from,to,lo),front)
    if(!routed.value||back>lastPath.value.w)port(lastPath.value,sample.lerpVectors(from,to,hi),back)
    routed.value=true
  }
  return event=>{
    const gates=event.pierces
    const count=passages.value=Math.min(gates?.length??0,limit)
    loss.value.setScalar(0)
    const impact=event.time+event.flight
    routed.value=count>0
    if(count){
      const last=gates[count-1]
      port(firstPath.value,gates[0].entry,gates[0].at-impact)
      port(lastPath.value,last.exit,last.leaveAt-impact)
    }
    if(event.directSpan)openChannel(event)
    let energy=1
    for(let i=0;i<count;i++){
      const cut=gates[i]
      entryAt.value.setComponent(i,cut.at-impact)
      exitAt.value.setComponent(i,cut.leaveAt-impact)
      loss.value.setComponent(i,energy-cut.retained)
      energy=cut.retained
    }
    return Math.sqrt(energy)
  }
}

export function transmitted(u,t){
  let energy=1
  for(let i=0;i<(u.passages?.value??0);i++){
    const front=u.entryAt.value.getComponent(i)
    if(front>t)break
    const k=T.MathUtils.smoothstep(t,front,u.exitAt.value.getComponent(i))
    energy-=k*u.loss.value.getComponent(i)
  }
  return Math.sqrt(Math.max(0,energy))
}

export function samplePassage(out,u,slot,t){
  const first=u.firstPath.value,last=u.lastPath.value
  const {clamp}=T.MathUtils
  if(t<first.w){
    const flight=u.travel.value
    const q=(t+flight)/Math.max(1e-6,first.w+flight)
    return out.lerpVectors(u.releases.value[slot],first,clamp(q,0,1))
  }
  if(t<last.w)return out.lerpVectors(first,last,(t-first.w)/(last.w-first.w))
  const q=(t-last.w)/Math.max(1e-6,-last.w)
  return out.lerpVectors(last,u.intercepts.value[slot],clamp(q,0,1))
}
