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
  // Thin lines keep their energy when they shrink below a pixel.
  float seam=(1.-smoothstep(.008,.03+blur*.8,abs(off)))*.05/(.05+blur);
  float twig=(1.-smoothstep(.012,.05+blur*1.6,side))*exp(-6.5*abs(off))*.09/(.09+blur);
  float stamp=.5+.5*sin(tissue.w*17.+2.*sin(6.2831853*tissue.z));
  float vein=max(seam,.55*twig)*level*(1.-shell);
  // Growth rings on the shell, a mottled hide elsewhere.
  float ring=.5+.5*sin(tissue.w*23.+3.*bend);
  diffuseColor.rgb*=1.-.24*level*shell*ring*ring;
  // Violet where the shell faces up the course, teal where it turns away.
  float turn=clamp(.5+.5*facetNormal.x-.3*facetNormal.y,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(1.35,.66,1.5),vec3(.5,1.3,1.25),turn),.7*shell);
  diffuseColor.rgb*=1.-(1.-shell)*.34*(.5+.5*sin(tissue.w*5.3+2.*bend))*level;
`
const wet=`
  // The body stays close to black. Its colour comes from film and gloss.
  // Fins are skin and swallow the sun, only the shell throws it back.
  outgoingLight*=mix(.09,.42,shell);
  outgoingLight+=vColor.rgb*vec3(1.1,.5,1.5)*(1.-shell)*.16;
  vec3 eye=normalize(vViewPosition);
  float facing=clamp(dot(normal,eye),0.,1.),edge=min(.9,1.-facing);
  vec3 back=reflect(-eye,normal),star=mat3(viewMatrix)*sunVector;
  // A sky in the reflection: one cold band, a violet floor and the star.
  float band=exp(-9.*(back.y-.36)*(back.y-.36));
  vec3 sky=vec3(.0,.095,.14)*band+vec3(.13,.015,.2)*smoothstep(.3,-.7,back.y);
  float glare=max(0.,dot(back,star));
  float gloss=mix(.24,1.,shell)*(1.-.8*min(1.,organ));
  float schlick=.09+(.3+.61*shell)*edge*edge*edge*edge;
  outgoingLight+=sky*gloss*(.2+2.1*schlick);
  // A film on the shell: violet when it faces the eye, teal on the turn.
  float slide=smoothstep(.3,.86,edge+.16*sin(facetPos.x*1.3+tissue.y)-.1*normal.y);
  vec3 film=mix(vec3(.1,.006,.21),vec3(.0,.105,.115),slide);
  float lit=.25+.75*max(0.,dot(normal,star)*.6+.4);
  outgoingLight+=film*lit*lit*shell*(.72+.2*ring*level);
  outgoingLight+=(vec3(1.,.9,1.)*1.2*exp(120.*(glare-1.))+film*7.*shell*exp(15.*(glare-1.)))*gloss*(.3+.7*shell);
  // A fin seen along its plane would be one pale sheet, so the rim follows
  // how fast the surface turns away and not the angle alone.
  float turning=clamp(length(fwidth(normal))*9.,0.,1.);
  outgoingLight+=mix(vec3(.27,.05,.42),vec3(.03,.38,.41),clamp(.5+.8*normal.y,0.,1.))*edge*edge*edge*edge*(.16+.74*turning);
  // The pulse runs from the heart to both ends.
  float heart=.5+.5*sin(time*2.3-abs(facetPos.x)*.74+tissue.y*.2);
  heart*=heart;
  heart*=heart;
  outgoingLight+=mix(vec3(.01,.3,.2),vec3(.16,2.3,1.15),heart)*vein*(.5+1.5*heart)*(.62+.38*facing);
  // A sac is a dark bag of light with something curled up in it. A lamp,
  // with more light than one, burns through.
  float sac=clamp((1.-organ)*3.,0.,1.)*step(.01,organ);
  vec3 curl=facetPos*2.6+normal*.5;
  float grown=.5+.5*sin(curl.x+2.1*sin(curl.y*1.3+tissue.y)+1.4*sin(curl.z*1.7-time*.31));
  float glowing=mix(.26+1.6*facing*facing,.05+facing*facing*(.1+1.15*grown*grown*grown),sac);
  glowing*=1.-.55*sac*(1.-smoothstep(.02,.12,abs(off)))*level;
  outgoingLight+=vColor.rgb*organ*glowing*(.68+.75*heart);
  outgoingLight+=vec3(1.,.5,.35)*sac*grown*grown*grown*facing*facing*facing*heart*.5;
  outgoingLight+=vColor.rgb*(1.-shell)*.12*max(0.,.35-dot(normal,star));
`

export function livingSkin(){
  const {bind,prepare:wounds}=temper()
  const time={value:0},bite={value:0},lag={value:new T.Vector2()}
  const material=new T.MeshStandardMaterial({vertexColors:true,fog:false,roughness:.74,metalness:0})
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
