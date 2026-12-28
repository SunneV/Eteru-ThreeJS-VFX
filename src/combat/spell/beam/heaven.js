import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {layer,premultiplied} from '../table.js'

// The sky answers. Clouds are drawn together over the target and begin to turn,
// the middle faster than the rim. They sink into a funnel, an eye opens in it,
// and through the eye comes what has been called.
const wide=8.4,tall=2.1
export const heavenHeight=1.15
// The dark and the pale of the clouds, how hard their seams burn, how far the
// wind draws them out.
const skies={
  fire:{dark:'vec3(.012,.009,.010)',pale:'vec3(.12,.085,.075)',seam:1.5,draw:1},
  ice:{dark:'vec3(.020,.038,.055)',pale:'vec3(.34,.45,.54)',seam:.25,draw:.8},
  wind:{dark:'vec3(.014,.022,.021)',pale:'vec3(.24,.29,.28)',seam:.35,draw:2.1},
  light:{dark:'vec3(.045,.035,.024)',pale:'vec3(.48,.41,.30)',seam:.6,draw:1.2},
  lunar:{dark:'vec3(.010,.014,.034)',pale:'vec3(.20,.24,.37)',seam:.3,draw:.9},
  eclipse:{dark:'vec3(.004,.002,.005)',pale:'vec3(.045,.028,.04)',seam:1.7,draw:1.3}
}

export function createHeaven(group,tones,skin,{compact=false}={}){
  const n=skies[skin]??skies.fire,own={uEye:{value:new T.Vector3()},uOpen:{value:new T.Vector4(0,0,0,0)},uClock:{value:0}}
  const uniforms={...own,...tones,uGrit:{value:gritTile()}}
  const clouds=layer(group,'Clouds that turn',new T.BoxGeometry(2,2,2),fxMaterial({...premultiplied,uniforms,side:T.BackSide,
    defines:{STEPS:compact?20:44},fragmentChunks:['hash21_a'],
    vertex:`
      uniform vec3 uEye;
      varying vec3 from,to;
      void main(){
        to=position*vec3(${wide.toFixed(2)},${tall.toFixed(2)},${wide.toFixed(2)});from=cameraPosition-uEye;
        gl_Position=projectionMatrix*viewMatrix*vec4(uEye+to,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform vec4 uOpen;
      uniform float uClock;
      varying vec3 from,to;
      ${grit}
      void main(){
        const vec3 size=vec3(${wide.toFixed(2)},${tall.toFixed(2)},${wide.toFixed(2)});
        vec3 ray=normalize(to-from),inv1=1./(ray+vec3(.000001)*(1.-abs(sign(ray)))),near3=min((-size-from)*inv1,(size-from)*inv1);
        float end=length(to-from),at=max(0.,max(near3.x,max(near3.y,near3.z))),own=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float open=uOpen.x,glow=uOpen.y,gone=uOpen.z,seed=uOpen.w,cover=0.,pace=clamp((end-at)/float(STEPS),.09,.42);
        float eye=(.35+1.15*smoothstep(.25,1.,open))*(1.+.03*sin(uClock*23.)),rim=size.x*(.3+.66*smoothstep(0.,.8,open));
        // Lightning that stays inside the cloud: a place that is lit for a moment.
        float tick=floor(uClock*11.),bolt=step(.72,hash(vec2(tick,seed)))*open,turn1=6.2832*hash(vec2(tick,seed+3.));
        vec3 sum=vec3(0.);
        at+=own*pace;
        for(int i=0;i<STEPS;i++){
          if(at>end||cover>.98)break;
          vec3 p=from+ray*at;
          float r=length(p.xz),low=-1.35*open*exp(-r*r*.13)+.35;
          float h=(p.y-low),thick=(.2+.72*smoothstep(eye*.5,eye+2.2,r))*(1.-smoothstep(.45,1.,r/rim));
          if(r>rim||abs(h)>thick+.75){at+=pace;continue;}
          // It is wound up by its own turning.
          float w=-(uClock*(.22+1.9/(1.1+r))+2.7*log(r+.55)),c=cos(w),s=sin(w);
          vec2 way1=mat2(c,s,-s,c)*p.xz;
          vec3 q=vec3(way1*vec2(.5,.5*${n.draw.toFixed(2)}),h*.7)+seed;
          vec4 n1=grit(q);
          vec4 n2=grit(q*2.3+(n1.yzw-.5)*1.7);
          vec4 n3=grit(q*5.6+(n2.yzw-.5)*1.5);
          float grain=(n1.x-.5)+.52*(n2.x-.5)+.26*(n3.x-.5);
          float m=thick+1.15*grain-abs(h)-1.3*(1.-smoothstep(eye*.62,eye*1.12,r+.5*grain))-1.2*gone;
          // Light stands in the hole itself.
          float well=exp(-r*r/(eye*eye)*2.4)*exp(-abs(h+.2)*.8)*glow*(1.-gone);
          vec3 light=(${skin==='eclipse'?'uEdge*.5':'uCore*.75+uEdge*.4'})*well*pace*1.5;
          if(m>0.){
            float body=min(1.,m*2.6),far=max(0.,r-eye),lamp=exp(-far*.62)*glow,burn=pow(1.-abs(2.*n2.z-1.),9.);
            float up1=clamp(.5+.9*h/max(.3,thick)+.8*(n2.y-.5),0.,1.),bit=clamp(.5+1.3*grain,0.,1.);
            float hit=bolt*exp(-3.2*length(p.xz-vec2(cos(turn1),sin(turn1))*(eye+2.1)))*2.2;
            vec3 cloud=mix(${n.dark},${n.pale},bit*(.2+.8*up1));
            cloud+=(uBody*lamp*1.1+uEdge*lamp*lamp*1.5+uCore*pow(lamp,4.)*1.1)*(.2+1.1*(1.-bit))*(1.2-body*.7);
            cloud+=mix(uBody,uEdge,burn)*burn*${n.seam.toFixed(2)}*(.1+lamp)*open;
            cloud+=(uEdge+uCore*.6)*hit*(.3+bit);
            float a=1.-exp(-body*pace*4.2);
            light+=cloud*a;
            sum+=(1.-cover)*light;cover+=(1.-cover)*a;
          }else sum+=(1.-cover)*light;
          at+=pace;
        }
        if(cover<.004&&dot(sum,vec3(1.))<.004)discard;
        float whole=smoothstep(0.,.16,open)*(1.-smoothstep(.55,1.,gone));
        gl_FragColor=vec4(sum,cover)*whole;
      }`}),3)
  // The light that falls through the eye before anything else does. It shows
  // the ground where it will be, and the one who stands there.
  const cone=layer(group,'Light from the eye',new T.CylinderGeometry(1,1,1,compact?20:40,1,true).translate(0,-.5,0),fxMaterial({...premultiplied,uniforms,side:T.DoubleSide,
    vertex:`
      uniform vec3 uEye;
      uniform vec4 uOpen;
      varying vec3 place1,out1;
      varying float down;
      void main(){
        down=-position.y;
        float r=mix(.25+.95*smoothstep(.25,1.,uOpen.x),1.25+.5*uOpen.x,down);
        vec3 world=vec3(uEye.x+position.x*r,mix(uEye.y-.7,.02,down),uEye.z+position.z*r);
        place1=world;out1=vec3(position.x,0.,position.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore,uEye;
      uniform vec4 uOpen;
      uniform float uClock;
      varying vec3 place1,out1;
      varying float down;
      ${grit}
      void main(){
        float a=atan(out1.z,out1.x),face=abs(dot(normalize(out1),normalize(cameraPosition-place1)*vec3(1.,.35,1.)));
        vec2 round1=vec2(cos(a),sin(a));
        float rays=grit(vec3(round1*2.7+uOpen.w,uClock*.23)).x*.65+grit(vec3(round1*6.1-uOpen.w,uClock*-.31)).y*.35;
        float dust=.55+.9*grit(vec3(place1.xz*1.9,place1.y*1.2+uClock*.6)).z;
        // It comes down with the opening of the eye, not all at once.
        float here=smoothstep(down-.25,down,1.25*smoothstep(.3,.8,uOpen.x));
        vec3 light=mix(uBody,uEdge,rays)*pow(rays,2.2)*2.2*face*face*dust*here*uOpen.y*(1.-uOpen.z)*(.35+.65*(1.-down));
        gl_FragColor=vec4(light*.5,0.);
      }`}),4)
  // open: how far the eye is, glow: the light in it, gone: 0..1 when it closes.
  function update(t,eye,open,glow,gone,seed){
    clouds.visible=cone.visible=open>.01&&gone<1
    if(!clouds.visible)return
    own.uEye.value.copy(eye)
    own.uOpen.value.set(open,glow,gone,seed%89*.17)
    own.uClock.value=t
  }
  return {update}
}
