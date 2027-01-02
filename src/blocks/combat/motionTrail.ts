import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {flightAura} from '../flightAura.js'
import {
  PALETTE_COLOR_FRAG,blockMeta,createDynamicRibbon,createRibbonSpace,createTracker,
  makeBlockMaterial,paletteUniforms,resolvePoint,timeState,writeRibbonPoints
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-motion-trail'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    if(params.aura)return flightAura(ctx,params,tracker)
    const steps=Math.max(12,Math.round(Math.min(44,Math.ceil(params.trailSpan*60))*ctx.lodFactor))
    const count=Math.max(1,Math.min(5,Math.round(params.ribbonCount*(ctx.lod>=3?0.5:1))))
    const uniforms={...paletteUniforms(ctx)}
    uniforms.uIntensity.value=params.intensity

    const mat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        attribute float aEdge;
        varying vec2 vUv;
        varying float vEdge;
        void main(){
          vUv = uv;
          vEdge = aEdge;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        varying float vEdge;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float u = vUv.x;
          float center = 1.0 - abs(vEdge * 2.0 - 1.0);
          float streak = fbm(vec2(u * 5.0 - uTime * 3.8, vEdge * 2.5 + uSeed));
          float alpha = sat(pow(u, 1.35) * (1.0 - smoothstep(0.92, 1.0, u)) * pow(center, 0.7) * (0.55 + 0.65 * streak)) * uEnv;
          vec3 col = rampPalette(u * 0.65 + center * 0.35, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `
    })

    const space=createRibbonSpace(ctx)
    const ribbons=[]
    for(let r=0;r<count;r++){
      const rib=createDynamicRibbon(ctx,steps)
      tracker.mesh('motion-ribbon-'+r,rib.geometry,mat,3+r)
      const fromPts=Array.from({length:steps+1},()=>[0,0,0])
      const toPts=Array.from({length:steps+1},()=>[0,0,0])
      ribbons.push({rib,fromPts,toPts,phase:r*2.094,sign:r%2===0?1:-1})
    }

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const tRef=extra.tScene??st.t
        const span=Math.max(0.04,params.trailSpan)
        if(params.from)space.refresh()
        // All ribbons share one pose sample at each history time.
        for(let i=0;i<=steps;i++){
          const frac=i/steps
          const ts=Math.max(0,tRef-(1-frac)*span)
          const fPt=resolvePoint(ctx,params.from,ts,null)
          const tPt=resolvePoint(ctx,params.to,ts,null)
          for(let r=0;r<ribbons.length;r++){
            const {fromPts,toPts,phase,sign}=ribbons[r]
            const ringR=r===0?0:params.spread*(0.5+0.4*(r/count))
            if(fPt&&tPt){
              const ox=Math.cos(ts*5.0+phase)*ringR
              const oy=Math.sin(ts*4.0+phase)*ringR*0.6
              space.write(fromPts[i],fPt,ox,oy)
              space.write(toPts[i],tPt,ox,oy)
            }else if(fPt){
              const w=params.width*(0.5+0.5*frac)
              const oy=Math.sin(ts*4.2+phase)*ringR
              space.write(fromPts[i],fPt,-w*.5,oy)
              space.write(toPts[i],fPt,w*.5,oy)
            }else{
              const ang=ts*3.6+phase*0.25
              const cx=Math.sin(ang)*1.7,cy=1.25+Math.sin(ang*2.0)*0.42+sign*ringR*0.5,cz=Math.cos(ang)*1.25
              const w=params.width*(0.35+0.65*frac)
              fromPts[i][0]=cx;fromPts[i][1]=cy-w*0.5;fromPts[i][2]=cz
              toPts[i][0]=cx;toPts[i][1]=cy+w*0.5;toPts[i][2]=cz
            }
          }
        }
        for(const {rib,fromPts,toPts} of ribbons)writeRibbonPoints(rib,fromPts,toPts)
      },
      dispose:()=>tracker.dispose()
    }
  }
})
