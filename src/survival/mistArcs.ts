import {MAX_WAVES} from './arena.js'
import {WAVE_INNER,WAVE_Y,waveGain,waveSpan,waveTilt} from './beamFx/profile.js'

// One analytic annular sector per layer, including at the widest evolution.
// Use the negative crest width to distinguish a travelling arc from a ring.
// Clamp the angular projection to the two tips so the wake has round caps.
export const arcInlet=`
    if(front.x<0.){
      float speed=length(wind.xy);
      if(speed<.001)discard;
      vec2 dir=wind.xy/speed,across=vec2(dir.y,-dir.x);
      vec2 v=world-segment.xy;
      float along=dot(v,dir),lateral=dot(v,across);
      float r=length(v);
      bool beyond=along<front.y*r;
      vec2 n=beyond?dir*front.y+across*(lateral<0.?-front.z:front.z):v/max(.001,r);
      float taper=smoothstep(front.y,1.,dot(n,dir));
      float a=dot(n,across);
      float height=altitude.x+altitude.y*a*profile.x;
      float vertical=1.-smoothstep(.0,profile.w,abs(height-altitude.w));
      float width=-front.x*(.47+.53*taper);
      float band=profile.x*front.w*taper*.44;
      vec2 anchor=n*(profile.x-band);
      float d=length(v-anchor);
      if(d>band+1.53*width||vertical<=0.)discard;
      float edge=(d-band)/width;
      float breakUp=noise(world*1.41+altitude.w*.4)-.5;
      float lip=1.-smoothstep(.0,.68,abs(edge-.74+.31*breakUp));
      float core=1.-smoothstep(-.4,.74,edge);
      float forward=smoothstep(-.5,.37,dot(v-anchor,n)/width);
      vec2 flow=dir*speed+n*wind.z+vec2(-n.y,n.x)*a*wind.w;
      vec2 push=flow*(core+lip*(forward-.23));
      float gain=vertical*(.44+.56*sqrt(taper))*(1.+.32*breakUp);
      gl_FragColor=vec4(push,profile.y*(core-1.11*lip),profile.z*(.49*core+lip))*gain;
      return;
    }
`

export function createArcSources(geometry,heights){
  const {endpoints,motion,limits,shape,crest}=geometry.attributes
  const queue=new Array(MAX_WAVES)
  let count=0
  function emitArc(w){
    if(!(w.arcRad>0&&w.radius>0))return
    for(let i=0;i<count;i++)if(queue[i]===w)return
    if(count<queue.length)queue[count++]=w
  }
  function clear(){
    queue.fill(null,0,count)
    count=0
  }
  function flush(cx,cz,tick,budget,trail){
    for(let i=0;i<count;i++){
      const w=queue[i],r=w.radius
      const x=w.x-cx,z=w.z-cz
      const amp=(.73+.16*r)*waveGain(w)
      if(amp<.003)continue
      const dx=Math.sin(w.angle),dz=Math.cos(w.angle)
      const half=waveSpan(w),sin=Math.sin(half),cos=Math.cos(half)
      const tilt=Math.sin(waveTilt(w,r*sin))
      for(let j=0;j<heights.length;j++){
        const k=geometry.instanceCount++
        endpoints.setXYZW(k,x,z,x,z)
        limits.setXYZW(k,WAVE_Y,tilt,j,heights[j])
        motion.setXYZW(k,2.7*amp*dx,2.7*amp*dz,1.94*amp,.82*amp)
        shape.setXYZW(k,r,.93*amp,.58*amp,1.51)
        crest.setXYZW(k,-.34-.066*r,cos,sin,1-WAVE_INNER)
      }
      // Rotors break away at the ends instead of painting two straight rails.
      if(budget<2||(tick+i*3)%5!==0)continue
      budget-=2
      for(let side=-1;side<=1;side+=2){
        const tx=w.x+r*(dx*cos+side*dz*sin),tz=w.z+r*(dz*cos-side*dx*sin)
        trail.shed(tx,tz,dx*.51,dz*.51,.43+.129*r,side*amp*1.91,.37)
      }
    }
  }
  return {emitArc,flush,clear}
}
