// Shared deterministic builders, GLSL helpers, ribbon sweepers, and disposal
// trackers used across src/blocks/*.js. Zero pack/API/UI imports.
import {BLOCK_BY_ID} from './catalog.js'

export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const smoothstep=(e0,e1,x)=>{const t=clamp((x-e0)/Math.max(1e-6,e1-e0),0,1);return t*t*(3-2*t)}
export const DEG=Math.PI/180

export function paletteUniforms(ctx){
  const T=ctx.T
  return {
    uShadow:{value:new T.Color(ctx.palette[0])},
    uMid:{value:new T.Color(ctx.palette[1])},
    uHigh:{value:new T.Color(ctx.palette[2])},
    uTime:{value:0},
    uPhase:{value:0},
    uEnv:{value:1},
    uSeed:{value:(ctx.seed%997)*0.137+1.0},
    uIntensity:{value:1}
  }
}

export function timeState(t,ctx,params,playback='once'){
  const dur=Math.max(0.05,ctx.duration||2.5)
  const still=params.shieldMode==='still'||playback==='still'
  const raw=still?dur*0.42:Math.max(0,t)
  const p=still?0.42:(playback==='loop'?(raw/dur)%1:clamp(raw/dur,0,1))
  const env=playback==='loop'?1:smoothstep(0,0.06,p)*(1-smoothstep(0.84,1,p))
  return {p,env,t:raw,dur,still}
}

export function createTracker(ctx){
  const geos=new Set(),mats=new Set(),objs=[]
  return {
    add(obj){
      if(!obj)return obj
      ctx.group.add(obj)
      objs.push(obj)
      return obj
    },
    trackGeo(g){if(g)geos.add(g);return g},
    trackMat(m){if(m)mats.add(m);return m},
    mesh(name,geo,mat,order=1,parent=ctx.group){
      geos.add(geo);mats.add(mat)
      const m=new ctx.T.Mesh(geo,mat)
      m.name=name;m.renderOrder=order;m.frustumCulled=false
      parent.add(m)
      if(parent===ctx.group)objs.push(m)
      return m
    },
    dispose(){
      for(const g of geos)g.dispose()
      for(const m of mats)m.dispose()
      for(const o of objs)o.removeFromParent()
      geos.clear();mats.clear();objs.length=0
    }
  }
}

export function resolvePoint(ctx,refOrVec,tSample,fallback=null){
  if(Array.isArray(refOrVec)&&refOrVec.length>=3)return [refOrVec[0],refOrVec[1],refOrVec[2]]
  if(typeof refOrVec==='string'&&refOrVec.length){
    const sampled=ctx.anchors?.sample?.(refOrVec,tSample)
    if(Array.isArray(sampled)&&sampled.length>=3)return sampled
    const got=ctx.anchors?.get?.(refOrVec)
    if(Array.isArray(got)&&got.length>=3)return got
  }
  return fallback
}

// Historical sockets are world-space samples. Transform the entire history
// into the current mesh frame, with one inverse per update and no allocations
// or mutations of shared anchor data. Procedural fallbacks stay in local space.
export function createRibbonSpace(ctx){
  const inverse=new ctx.T.Matrix4(),point=new ctx.T.Vector3()
  return {
    refresh(){
      ctx.group.updateWorldMatrix(true,false)
      inverse.copy(ctx.group.matrixWorld).invert()
      // An animated scale can pass through zero while a layer is hidden.
      if(inverse.elements[15]===0)inverse.identity()
    },
    write(out,world,dx=0,dy=0){
      point.set(world[0]+dx,world[1]+dy,world[2]).applyMatrix4(inverse).toArray(out)
    }
  }
}

// Create a dynamic double-row triangle-strip ribbon geometry (`steps` quads = `(steps+1)*2` verts).
export function createDynamicRibbon(ctx,steps){
  const vertCount=(steps+1)*2
  const pos=ctx.geo.dynamicAttribute(vertCount,3)
  const uv=new Float32Array(vertCount*2)
  const edge=new Float32Array(vertCount)
  for(let i=0;i<=steps;i++){
    const u=i/steps
    const vi=i*2
    uv[vi*2]=u;uv[vi*2+1]=0;edge[vi]=0
    uv[(vi+1)*2]=u;uv[(vi+1)*2+1]=1;edge[vi+1]=1
  }
  const geometry=ctx.geo.buildGeometry({
    position:pos,
    uv:[uv,2],
    aEdge:[edge,1]
  },ctx.geo.stripIndices(steps))
  return {geometry,posAttr:pos,steps}
}

export function writeRibbonPoints(ribbon,fromPts,toPts){
  const arr=ribbon.posAttr.array
  for(let i=0;i<=ribbon.steps;i++){
    const a=fromPts[i],b=toPts[i]
    const k=i*6
    arr[k]=a[0];arr[k+1]=a[1];arr[k+2]=a[2]
    arr[k+3]=b[0];arr[k+4]=b[1];arr[k+5]=b[2]
  }
  ribbon.posAttr.needsUpdate=true
}

// Create a faceted rock / crystal shard base geometry for instanced debris or ice spears.
export function createShardBase(ctx,elongation=1.8,seed=17){
  const rng=ctx.jumpRng(seed)
  const g=new ctx.T.OctahedronGeometry(1,0)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const j=0.75+0.45*rng()
    pos.setXYZ(i,x*j,y*elongation*(0.8+0.35*rng()),z*j)
  }
  g.computeVertexNormals()
  return g
}

export function makeBlockMaterial(ctx,{uniforms,vertex,fragment,chunks=[],blending=ctx.T.AdditiveBlending,depthWrite=false,side=ctx.T.DoubleSide}){
  return ctx.material({
    uniforms,
    chunks:['sat','tau','hash21_a','noise2d','fbm3','styleHelpers',...chunks],
    look:ctx.style,
    transparent:true,
    depthWrite,
    side,
    forceSinglePass:true,
    blending,
    vertex,
    fragment
  })
}

export const blockMeta=id=>BLOCK_BY_ID[id]

export const BILLBOARD_VERT_PREFIX=`
  vec4 billboardMV(vec3 worldPos, vec2 offset){
    vec4 mv = modelViewMatrix * vec4(worldPos, 1.0);
    mv.xy += offset;
    return mv;
  }
  vec4 streakMV(vec3 worldPos, vec3 worldVel, vec2 localXY, float width, float lengthScale){
    vec4 mv = modelViewMatrix * vec4(worldPos, 1.0);
    vec3 vd = (modelViewMatrix * vec4(worldVel, 0.0)).xyz;
    vec2 dir = length(vd.xy) > 1e-4 ? normalize(vd.xy) : vec2(0.0, 1.0);
    vec2 side = vec2(-dir.y, dir.x);
    mv.xy += side * (localXY.x * width) + dir * (localXY.y * lengthScale);
    return mv;
  }
`

export const PALETTE_COLOR_FRAG=`
  vec3 rampPalette(float t, vec3 c0, vec3 c1, vec3 c2){
    float s = sat(t);
    vec3 col = s < 0.5 ? mix(c0, c1, s * 2.0) : mix(c1, c2, (s - 0.5) * 2.0);
    return isToon(uLook) ? floor(col * 4.0 + 0.35) / 4.0 : col;
  }
`
