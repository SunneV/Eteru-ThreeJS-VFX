import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,createTracker,createLocalLight,
  makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState
} from '../shared.js'

const TAU=Math.PI*2

function homingPath(index,count,rng,span,loopAmp){
  const baseA=(index/count)*TAU+rng()*.7
  const turns=1.1+rng()*.75
  const radScale=.45+.55*rng()
  const phase=rng()*Math.PI
  return (u,out)=>{
    const env=Math.sin(u*Math.PI)
    const ang=baseA+u*turns*TAU
    out[0]=Math.cos(ang)*loopAmp*env*radScale
    out[1]=1.35+Math.sin(ang*1.15+phase)*loopAmp*.68*env+env*.55
    out[2]=(u-.45)*span
  }
}

const ribbonShader={
  vertex:`
    attribute float aEdge, aStrand;
    varying vec2 vUv;
    varying float vEdge, vStrand;
    void main(){
      vUv = uv;
      vEdge = aEdge;
      vStrand = aStrand;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uPhase, uEnv, uIntensity, uLook, uHeadU;
    varying vec2 vUv;
    varying float vEdge, vStrand;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float u = vUv.x;
      float head = clamp(uHeadU - vStrand * 0.08, 0.0, 1.06);
      if(u > head) discard;
      float trail = smoothstep(max(-0.1, head - 0.52), head, u);
      float headHot = exp(-pow((u - head) * 18.0, 2.0));
      float across = 1.0 - abs(vEdge - 0.5) * 2.0;
      float spine = pow(sat(across), 1.8);
      float core = exp(-pow((vEdge - 0.5) * 4.5, 2.0));
      float shimmer = 0.78 + 0.22 * sin(u * 30.0 - uTime * 16.0 + vStrand * 9.0);
      vec3 wakeCol = rampPalette(sat(trail * 0.65 + core * 0.35), uShadow, uMid, uHigh);
      vec3 col = mix(wakeCol, vec3(1.0, 0.98, 0.88) * 1.65, sat(headHot * 0.88 + core * 0.4));
      float alpha = sat((trail * spine * 0.85 + headHot * core * 1.1) * shimmer * uEnv);
      gl_FragColor = vec4(col * uIntensity, alpha);
    }
  `
}

const headShader={
  vertex:`
    uniform float uTime, uPhase;
    attribute vec4 aHead, aSeed;
    varying vec2 vUv;
    varying float vAct;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      vAct = aHead.w;
      float sz = (0.34 + 0.14 * aSeed.x) * vAct;
      gl_Position = projectionMatrix * billboardMV(aHead.xyz, position.xy * sz);
    }
  `,
  fragment:`
    uniform vec3 uMid, uHigh;
    uniform float uTime, uEnv, uIntensity;
    varying vec2 vUv;
    varying float vAct;
    void main(){
      vec2 d = (vUv - 0.5) * 2.0;
      float r = length(d);
      float a = atan(d.y, d.x) + uTime * 4.0;
      float rays = pow(abs(cos(a * 2.0)), 10.0) * exp(-r * 3.0);
      float core = exp(-r * r * 7.5);
      vec3 col = mix(uHigh, vec3(1.0, 0.99, 0.92) * 1.8, sat(core * 0.85 + rays * 0.4));
      gl_FragColor = vec4(col * uIntensity, sat((core + rays * 0.7) * vAct * uEnv));
    }
  `
}

const sparkShader={
  vertex:`
    uniform float uTime, uHeadU;
    attribute vec4 aSeed;
    attribute vec3 aBase, aVel;
    varying vec2 vUv;
    varying float vHeat, vTint;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      vTint = aSeed.w;
      float birth = aSeed.x + aSeed.y * 0.08;
      float age = max(0.0, uHeadU - birth) * 2.2;
      float alive = step(birth, uHeadU);
      vec3 p = aBase + aVel * age + vec3(0.0, -4.4 * age * age, 0.0);
      vec3 vel = aVel + vec3(0.0, -8.8 * age, 0.0);
      if(p.y < 0.04){
        p.y = 0.04 + abs(0.04 - p.y) * 0.42;
        vel.y = abs(vel.y) * 0.48;
      }
      vHeat = alive * smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.55, 1.35, age));
      float sz = (0.06 + 0.06 * aSeed.z) * alive;
      gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.55, sz * 3.8);
    }
  `,
  fragment:`
    uniform vec3 uMid, uHigh;
    uniform float uEnv, uIntensity;
    varying vec2 vUv;
    varying float vHeat, vTint;
    void main(){
      vec2 d = (vUv - 0.5) * 2.0;
      float m = exp(-dot(d, d) * 3.8);
      vec3 goldCol = mix(uMid, vec3(1.0, 0.96, 0.72) * 1.4, vHeat);
      vec3 iceCol = vec3(0.52, 0.88, 1.0) * 1.35;
      vec3 col = mix(goldCol, iceCol, step(0.62, vTint));
      gl_FragColor = vec4(col * uIntensity, sat(m * vHeat * uEnv));
    }
  `
}

// Both crossing strips share the same centre line and tangent. Keep the two
// contiguous index ranges in their original order for transparent rendering.
function ribbonGeometry(geo,paths,steps,halfW){
  const perPlane=(steps+1)*2,count=paths.length*perPlane*2
  const pos=new Float32Array(count*3),uv=new Float32Array(count*2)
  const edge=new Float32Array(count),strandAttr=new Float32Array(count)
  const indices=[]
  const p0=[0,0,0],p1=[0,0,0],tan=[0,0,1],up=[0,1,0],ortho=[0,1,0]
  function write(index,u,frac,nx,ny,nz,w){
    const j=index*3
    pos[j]=p0[0]-nx*w;pos[j+1]=p0[1]-ny*w;pos[j+2]=p0[2]-nz*w
    pos[j+3]=p0[0]+nx*w;pos[j+4]=p0[1]+ny*w;pos[j+5]=p0[2]+nz*w
    uv[2*index]=uv[2*index+2]=u
    uv[2*index+3]=edge[index+1]=1
    strandAttr[index]=strandAttr[index+1]=frac
  }
  for(let strand=0;strand<paths.length;strand++){
    const sample=paths[strand],frac=strand/(paths.length-1)
    const start=strand*perPlane*2
    for(let i=0;i<=steps;i++){
      const u=i/steps
      sample(u,p0)
      sample(Math.min(1,u+0.015),p1)
      tan[0]=p1[0]-p0[0];tan[1]=p1[1]-p0[1];tan[2]=p1[2]-p0[2]
      const tLen=Math.hypot(tan[0],tan[1],tan[2])||1
      tan[0]/=tLen;tan[1]/=tLen;tan[2]/=tLen
      // side = normalize(cross(tan, up))
      let sx=tan[1]*up[2]-tan[2]*up[1]
      let sy=tan[2]*up[0]-tan[0]*up[2]
      let sz=tan[0]*up[1]-tan[1]*up[0]
      const sLen=Math.hypot(sx,sy,sz)
      if(sLen>1e-4){sx/=sLen;sy/=sLen;sz/=sLen}
      else{sx=1;sy=0;sz=0}
      // ortho = cross(side, tan)
      ortho[0]=sy*tan[2]-sz*tan[1]
      ortho[1]=sz*tan[0]-sx*tan[2]
      ortho[2]=sx*tan[1]-sy*tan[0]

      const width=halfW*(0.45+0.85*Math.sin(u*Math.PI))*(1-0.25*u)
      const index=start+i*2
      write(index,u,frac,sx,sy,sz,width)
      write(index+perPlane,u,frac,ortho[0],ortho[1],ortho[2],width)
    }
    indices.push(...geo.stripIndices(steps,start),...geo.stripIndices(steps,start+perPlane))
  }
  return geo.buildGeometry({position:[pos,3],uv:[uv,2],aEdge:[edge,1],aStrand:[strandAttr,1]},indices)
}

// 35. blk-homing-ribbons
defineBlock({
  ...blockMeta('blk-homing-ribbons'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const strands=Math.max(2,Math.min(14,Math.round((params.strandCount??6)*ctx.lodFactor)))
    const steps=Math.max(18,Math.round(56*ctx.lodFactor))
    const span=params.span??8.5
    const loopAmp=params.loopAmp??2.2
    const halfW=(params.width??0.14)*0.5
    const rng=ctx.jumpRng(351)

    const paths=Array.from({length:strands},(_,i)=>homingPath(i,strands,rng,span,loopAmp))
    const uniforms={
      ...paletteUniforms(ctx),
      uHeadU:{value:0},
      uYaw:{value:(params.yaw??0)*DEG}
    }
    uniforms.uIntensity.value=params.intensity??2.0

    const holder=new T.Group()
    holder.rotation.y=(params.yaw??0)*DEG
    tracker.add(holder)

    const ribGeo=ribbonGeometry(ctx.geo,paths,steps,halfW)
    const ribMat=makeBlockMaterial(ctx,{
      uniforms,
      ...ribbonShader
    })
    tracker.mesh('homing-ribbons',ribGeo,ribMat,5,holder)

    // Moving luminous ribbon heads
    const headPosAttr=ctx.geo.dynamicAttribute(strands,4)
    const headSeeds=ctx.geo.seededArray(strands,4,ctx.jumpRng(353))
    const headGeo=ctx.geo.instancedPlane({count:strands,attributes:{aHead:headPosAttr,aSeed:[headSeeds,4]}})
    const headMat=makeBlockMaterial(ctx,{
      uniforms,
      ...headShader
    })
    tracker.mesh('homing-heads',headGeo,headMat,6,holder)

    // Cascading bouncing golden + icy-blue sparks along the ribbon arcs
    const sparkCount=Math.max(8,Math.round((params.sparkCount??96)*ctx.lodFactor))
    const spRng=ctx.jumpRng(359)
    const spSeeds=new Float32Array(sparkCount*4)
    const spBase=new Float32Array(sparkCount*3)
    const spVel=new Float32Array(sparkCount*3)
    const tmpP=[0,0,0]
    for(let i=0;i<sparkCount;i++){
      const sIdx=i%strands
      const uBirth=0.08+0.84*spRng()
      paths[sIdx](uBirth,tmpP)
      spBase[i*3]=tmpP[0];spBase[i*3+1]=tmpP[1];spBase[i*3+2]=tmpP[2]
      spVel[i*3]=(spRng()-0.5)*2.4
      spVel[i*3+1]=0.8+spRng()*2.2
      spVel[i*3+2]=(spRng()-0.5)*2.4
      spSeeds[i*4]=uBirth
      spSeeds[i*4+1]=sIdx/Math.max(1,strands-1)
      spSeeds[i*4+2]=0.4+0.6*spRng()
      spSeeds[i*4+3]=spRng()
    }
    const spGeo=ctx.geo.instancedPlane({
      count:sparkCount,
      attributes:{aSeed:[spSeeds,4],aBase:[spBase,3],aVel:[spVel,3]}
    })
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      ...sparkShader
    })
    tracker.mesh('homing-sparks',spGeo,spMat,6,holder)

    const emitLight=createLocalLight(ctx,'#'+new T.Color(ctx.palette[2]).getHexString(),12)
    const headPt=[0,0,0]
    const vLight=new T.Vector3(),start=new T.Vector3(),axis=new T.Vector3()
    const mistTail=new T.Vector3(),mistHead=new T.Vector3(),tailPt=[0,0,0]
    const forward=new T.Vector3(0,0,1),base=new T.Vector3()
    const average=new T.Vector3()
    const delays=Float64Array.from(paths,(_,i)=>i/(strands-1)*.08)
    let lastPhase

    function updateHeads(phase,mist){
      if(!mist&&phase===lastPhase)return
      if(mist)holder.updateWorldMatrix(true,false)
      const arr=headPosAttr.array
      const act=smoothstep(0.02,0.12,phase)*(1-smoothstep(0.84,1.0,phase))
      let avgX=0,avgY=0,avgZ=0
      for(let s=0;s<strands;s++){
        const delay=delays[s]
        const uLocal=smoothstep(delay,.88+delay*.5,phase)
        paths[s](uLocal,headPt)
        arr[s*4]=headPt[0];arr[s*4+1]=headPt[1];arr[s*4+2]=headPt[2];arr[s*4+3]=act
        if(mist&&act>0){
          paths[s](Math.max(0,uLocal-.085),tailPt)
          mistTail.fromArray(tailPt).applyMatrix4(holder.matrixWorld)
          mistHead.fromArray(headPt).applyMatrix4(holder.matrixWorld)
          mist.trail(mistTail,mistHead,.49,.8*act)
        }
        avgX+=headPt[0];avgY+=headPt[1];avgZ+=headPt[2]
      }
      if(phase!==lastPhase)headPosAttr.needsUpdate=true
      lastPhase=phase
      average.set(avgX/strands,avgY/strands,avgZ/strands)
    }

    return {
      update(t,extra:BlockFrame={}){
        const src=resolvePoint(ctx,params.from,extra.tScene??t)
        const dst=resolvePoint(ctx,params.to,extra.tScene??t)
        if(src&&dst){
          ctx.group.worldToLocal(start.fromArray(src))
          ctx.group.worldToLocal(axis.fromArray(dst)).sub(start)
          holder.scale.z=axis.length()/span
          holder.quaternion.setFromUnitVectors(forward,axis.normalize())
          base.set(0,1.35,-.45*span).multiply(holder.scale).applyQuaternion(holder.quaternion)
          holder.position.copy(start).sub(base)
        }
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const headU=smoothstep(0.0,0.88,st.p)
        uniforms.uHeadU.value=headU

        updateHeads(st.p,extra.mist)
        if(st.env>0.02){
          vLight.copy(average).multiply(holder.scale).applyQuaternion(holder.quaternion).add(holder.position)
          emitLight(vLight,6.0*st.env)
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
