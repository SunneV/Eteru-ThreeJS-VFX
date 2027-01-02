import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {softDepth} from '../../core/matter/blend.js'
import {airs,grit,gritTile,torn} from '../../core/matter/grit.js'
import {bodies} from '../spell/masses.js'
import {instanced,live,slotChunk} from './slots.js'

// A blow does not stop at the skin. What was flying parts in front of the body,
// lies close around it, meets again behind it and runs on, because it still has
// all of its speed. It is the real flow around an egg: every thread keeps the
// lane it came in, so nothing goes through the body and nothing leaves it.
const f=x=>Number(x).toFixed(3)
// How thick the stream is and how far it goes, as a share of the reach.
const streams={slash:[.1,1.1],wave:[.13,1.5],beam:[.15,1.9],orb:[.17,1.65],volley:[.13,1.3],bow:[.1,1.9],crossbow:[.09,2.1]}
export const wraps=c=>c.variant!=='pillar'&&c.variant!=='rain'&&!!streams[c.type]

export function createWrap(group,slots,colors,compact,c){
  const [thick,far]=streams[c.type],matter=bodies[c.skin].at(-1),blade=c.type==='slash'||c.type==='wave'
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uGrit:{value:gritTile()},uTime:{value:0},uShade:{value:colors.shade},uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,side:T.BackSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    defines:{STEPS:compact?18:36},fragmentChunks:['hash21_a'],
    vertex:slotChunk+`
      varying vec3 eye,exitPoint,fore,aside,middle;
      varying vec4 state,stream;
      void main(){
        int k=int(aSlot);
        float t=uPoint[k].w,hold=uCast[k].w,after=max(0.,t-hold);
        const float last=.95;
        if(t<=0.||after>=last||uCast[k].x>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        float reach=uAxis[k].w,wide=reach*${f(thick)}*(.72+.28*uShare[k]),run=reach*${f(far)};
        fore=normalize(vec3(uAxis[k].x,0.,uAxis[k].z)+vec3(.0001,0.,0.));
        aside=vec3(-fore.z,0.,fore.x);
        // Out at once, then held back by the air. Its end lets go of the body
        // when nothing follows any more.
        float front=run*burst(t,6.5)-.2,rear=-1.6+(run*.95+1.6)*burst(max(0.,after-.17),3.4);
        stream=vec4(front,rear,run*burst(t,5.)+13.*min(t,hold),wide);
        state=vec4(after/last,(1.5*exp(-after*5.)+.35)*mix(.6,1.,uShare[k]),uCast[k].y,uPoint[k].y-.92);
        middle=vec3(uPoint[k].x,.92,uPoint[k].z)+fore*.3;
        float side1=wide*(1.9+.5*run/6.)+.5;
        vec3 low=vec3(-1.5,-1.1-wide,-side1),high=vec3(front+.4,1.1+wide*2.4,side1);
        exitPoint=mix(low,high,position+.5);
        vec3 seen=cameraPosition-middle;
        eye=vec3(dot(seen,fore),seen.y,dot(seen,aside));
        gl_Position=projectionMatrix*viewMatrix*vec4(middle+fore*exitPoint.x+vec3(0.,exitPoint.y,0.)+aside*exitPoint.z,1.);
      }`,
    fragment:`
      uniform mat4 projectionMatrix;
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform float uTime;
      varying vec3 eye,exitPoint,fore,aside,middle;
      varying vec4 state,stream;
      float share,grain,pull,seed,x,f,s,combed;
      ${grit}${airs}${softDepth}
      float gyre(vec3 q){return dot(sin(q),cos(q.zxy));}
      void main(){
        vec3 ray=normalize(exitPoint-eye),inv1=1./(ray+vec3(.000001)*(1.-abs(sign(ray))));
        float wide=stream.w,heat=state.y,cover=0.,body=-1.,end=length(exitPoint-eye),side1=wide*(1.9+.5*stream.x/6.)+.5;
        vec3 a0=(vec3(-1.5,-1.1-wide,-side1)-eye)*inv1,a1=(vec3(stream.x+.4,1.1+wide*2.4,side1)-eye)*inv1,near3=min(a0,a1);
        float at=max(0.,max(near3.x,max(near3.y,near3.z))),own=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float pace=clamp((end-at)/float(STEPS)*1.15,.045,.16)*(.8+.4*own);
        vec3 sum=vec3(0.);
        seed=state.z;pull=1.;share=.6;f=clamp(.12+.8*state.x,0.,1.);
        at+=own*pace;
        for(int i=0;i<STEPS;i++){
          if(at>end||cover>.98)break;
          vec3 m=eye+ray*at,o=vec3(m.x,m.y/1.85,m.z)/.42;
          float r2=dot(o,o);
          if(r2<1.){at+=.05;continue;}
          // The lane of this thread far ahead of the body, and how far on its
          // way it is. Close to the skin the lanes are pressed together.
          float r3=1./(r2*sqrt(r2)),keep=sqrt(max(0.,1.-r3)),along=m.x*(1.+.5*r3);
          vec2 lane=m.yz*keep-vec2(state.w*smoothstep(-.4,1.,-m.x+1.),0.);
          ${blade?'lane.x*=.62;':''}
          float done=max(0.,along)/max(1.,stream.x),open=1.+.4*done+.35*state.x;
          vec2 c=lane/(wide*open);
          float l=length(c);
          if(l>2.){at+=max(pace,(l-1.8)*wide*.6);continue;}
          // It is drawn long while it is fast and rolls up when it is slow.
          flow=(stream.z-along)/wide*mix(.24,.42,state.x);
          vec3 w=vec3(flow,c*mix(1.5,1.2,done))+seed;
          w.yz+=(grit(vec3(flow*.5,seed,0.)).xy-.5)*1.4*done;${torn}
          float tongue=grit(vec3(c/max(.1,l)*1.3,flow*.45)+seed*3.).z-.5;
          float R=(.85+1.7*tongue*smoothstep(0.,.5,done))*pow(clamp((stream.x-along)/(.75*stream.x+.3),0.,1.),.6)*smoothstep(0.,1.1,along-stream.y);
          float d=l-R-mix(.45,1.1,min(1.,done+state.x*.6))*grain+.75*state.x*state.x;
          // It ends in the air, never at a wall of its box.
          vec2 wall=abs(vec2(m.z/side1,(m.y-.7*wide)/(1.1+1.7*wide)));
          d+=1.6*pow(smoothstep(.5,1.05,done),2.)+1.8*pow(smoothstep(.6,1.,max(wall.x,wall.y)),2.);
          if(d>.06){at+=max(pace,d*wide*.55);continue;}
          x=1.4+2.*done;s=flow;combed=n2.w;
          vec3 q=vec3(x+1.5,c);
          float thick=smoothstep(.06,-.1,d)*17.;
          vec3 light=vec3(0.);
          ${matter.paint}
          float a=(1.-exp(-thick*pace/max(.35,wide)))*(1.-cover);
          sum+=max(light,vec3(0.))*a;cover+=a;
          if(body<0.&&cover>.12)body=at;
          at+=pace;
        }
        if(cover<.012)discard;
        float gone=1.-smoothstep(.72,1.,state.x);
        vec3 ray3=fore*ray.x+vec3(0.,ray.y,0.)+aside*ray.z;
        gl_FragDepth=softDepth(ray3,body<0.?at:body,cover);
        gl_FragColor=vec4(sum,cover)*gone;
      }`
  })
  const mesh=new T.Mesh(instanced(new T.BoxGeometry(1,1,1),1,live,37),material)
  mesh.name='Stream around the body'
  mesh.frustumCulled=false
  // It is the brightest thing there, so smoke does not lie over it.
  mesh.renderOrder=6
  group.add(mesh)
  mesh.userData.clock=material.uniforms.uTime
  return mesh
}
