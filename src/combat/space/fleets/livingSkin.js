import * as T from 'three'
import {temper} from '../temper.js'
import {trailing,windup} from './poise.js'

// The Brood is one skin over shell, hide and organs. The light value of a
// piece decides: below zero a dry glossy shell, zero hide with veins, above
// zero an organ lit from inside.
const pose=`
  // Every limb beats with its place on the body, more towards the tip, and
  // stays behind when the ship turns. Jaws travel away from the long axis.
  float beat=time*1.86+position.x*.83+limb.z;
  vec2 lash=vec2(sin(beat)+.31*sin(beat*2.3+limb.z),.74*cos(beat*.87+1.1)+.27*sin(beat*1.9));
  vec3 transformed=position+normal*.011*sin(time*1.7-position.x*.6)*max(0.,1.+limb.y);
  transformed.yz+=limb.x*(lash*.34+lag*1.25);
  transformed.x-=limb.x*.16*dot(lash,lash);
  transformed.yz+=limb.w*bite*position.yz/(length(position.yz)+.08);
  facetPos=position;facetNormal=normal;tissue=vec4(limb.y,limb.z,grain);
`
const fields='attribute vec4 limb;\nattribute vec2 grain;\nuniform float time,bite;\nuniform vec2 lag;\n'
const shared='varying vec3 facetPos,facetNormal;\nvarying vec4 tissue;\n'
const hide=`
  vec3 plane=abs(facetNormal);
  float shell=clamp(-tissue.x,0.,1.),organ=max(0.,tissue.x);
  float bend=.31*sin(tissue.w*1.9+tissue.y)+.13*sin(tissue.w*4.7+tissue.y*2.3+6.2831853*tissue.z);
  float lane=tissue.z+bend;
  float off=fract(lane)-.5;
  float blur=clamp(fwidth(tissue.z)+.4*fwidth(tissue.w),.0001,1.);
  float level=1.-smoothstep(.07,.42,blur);
  float side=abs(fract(tissue.w*2.3+1.9*abs(off)+.37*sin(6.2831853*tissue.z+tissue.y))-.5);
  float seam=1.-smoothstep(.022,.05+blur,abs(off));
  float twig=(1.-smoothstep(.03,.1+blur*2.,side))*exp(-5.5*abs(off));
  float stamp=.5+.5*sin(tissue.w*17.+2.*sin(6.2831853*tissue.z));
  float vein=max(seam,.55*twig)*level*(1.-shell);
  // Growth rings on the shell, a mottled hide elsewhere.
  float ring=.5+.5*sin(tissue.w*23.+3.*bend);
  diffuseColor.rgb*=1.-.3*level*shell*ring*ring;
  // Violet where the shell faces up the course, teal where it turns away.
  float turn=clamp(.5+.5*facetNormal.x-.3*facetNormal.y,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(1.35,.66,1.5),vec3(.5,1.3,1.25),turn),.7*shell);
  diffuseColor.rgb*=1.-(1.-shell)*.34*(.5+.5*sin(tissue.w*5.3+2.*bend))*level;
`
const wet=`
  vec3 eye=normalize(vViewPosition);
  float facing=clamp(dot(normal,eye),0.,1.),edge=1.-facing;
  vec3 back=reflect(-eye,normal),star=mat3(viewMatrix)*sunVector;
  // A sky in the reflection: one cold band, a violet floor and the star.
  float band=exp(-9.*(back.y-.36)*(back.y-.36));
  vec3 sky=vec3(.028,.11,.17)*band+vec3(.1,.02,.15)*smoothstep(.3,-.7,back.y);
  float glare=max(0.,dot(back,star));
  float gloss=mix(.55,1.,shell)*(1.-.8*min(1.,organ));
  float schlick=.09+.91*edge*edge*edge*edge;
  outgoingLight+=sky*gloss*(.2+2.1*schlick);
  outgoingLight+=vec3(1.,.93,1.)*gloss*(1.3*exp(90.*(glare-1.))+.17*exp(11.*(glare-1.)));
  outgoingLight+=mix(vec3(.27,.05,.42),vec3(.03,.38,.41),clamp(.5+.8*normal.y,0.,1.))*edge*edge*edge*.72;
  // The pulse runs from the heart to both ends.
  float heart=.5+.5*sin(time*2.3-abs(facetPos.x)*.74+tissue.y*.2);
  heart*=heart;
  heart*=heart;
  outgoingLight+=mix(vec3(.02,.42,.27),vec3(.13,1.75,.92),heart)*vein*(.3+1.15*heart)*(.45+.55*facing);
  outgoingLight+=vColor.rgb*organ*(.24+1.5*facing*facing)*(.72+.62*heart);
  outgoingLight+=vColor.rgb*(1.-shell)*.12*max(0.,.35-dot(normal,star));
`

export function livingSkin(){
  const {bind,prepare:wounds}=temper()
  const time={value:0},bite={value:0},lag={value:new T.Vector2()}
  const material=new T.MeshStandardMaterial({vertexColors:true,fog:false,roughness:.37,metalness:.12})
  material.onBeforeCompile=program=>{
    Object.assign(program.uniforms,{time,bite,lag})
    program.vertexShader=fields+shared+program.vertexShader.replace('#include <begin_vertex>',pose)
    program.fragmentShader='uniform float time;\n'+shared+program.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+hide)
      .replace('#include <opaque_fragment>',wet+'\n#include <opaque_fragment>')
    bind(program)
  }
  material.customProgramCacheKey=()=>'fleet-living'
  return {material,tick:t=>{time.value=t},prepare(world,plan,unit,packets){
    const wear=wounds(world,plan,unit,packets),gape=windup(plan,unit),drift=trailing(plan,unit)
    return t=>{
      wear(t)
      bite.value=gape(t)
      drift(t,lag.value)
    }
  }}
}
