import * as T from 'three'
import {temper} from '../temper.js'
import {trailing,windup} from './poise.js'

// The Brood is one skin over shell, hide and organs. The light value of a
// piece decides: below zero a dry glossy shell, zero hide with veins, above
// zero an organ lit from inside.
const pose=`
  // Every limb beats with its place on the body, more towards the tip, and
  // stays behind when the ship turns. Jaws travel away from the long axis.
  float beat=time*1.36+position.x*.83+limb.z;
  vec2 lash=vec2(sin(beat)+.31*sin(beat*2.3+limb.z),.74*cos(beat*.87+1.1)+.27*sin(beat*1.9));
  vec3 transformed=position+normal*.011*sin(time*1.7-position.x*.6)*max(0.,1.+limb.y);
  if(limb.y< -1.5){
    // Breathing travels from the throat down the rib cage. The free ends
    // of the dorsal plates open a moment later, exposing the hot seam.
    float wave=sin(time*2.07-position.x*.97+limb.z*.17);
    float side=clamp(position.z*3.,-1.,1.);
    if(limb.y< -2.5){
      transformed.z+=side*limb.x*(.72*wave+.66*bite);
      transformed.y+=limb.x*(.42+.47*wave);
      transformed.x+=limb.x*.23*wave;
    }else{
      transformed.y+=limb.x*(.53+.46*wave+.42*bite);
      transformed.x-=limb.x*(.29+.48*wave);
      transformed.z+=side*limb.x*(.21+.31*wave);
    }
  }else{
    transformed.yz+=limb.x*(lash*.34+lag*1.25);
    transformed.x-=limb.x*.16*dot(lash,lash);
  }
  // A tooth rides the jaw at its attachment, along its entire length.
  float jaw=limb.y< -3.5?limb.z:limb.w;
  transformed.yz+=jaw*bite*position.yz/(length(position.yz)+.08);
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
  // Cooler oxide on the exterior, warm marrow in the recesses.
  float turn=clamp(.5+.5*facetNormal.x-.3*facetNormal.y,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(1.14,.91,.73),vec3(.62,.95,1.08),turn),.7*shell);
  diffuseColor.rgb*=1.-(1.-shell)*.34*(.5+.5*sin(tissue.w*5.3+2.*bend))*level;
`
const wet=`
  // Horn is mineralised from the tip back. Fins pass amber light only
  // through the thin tissue between veins. Large scutes interrupt it.
  vec3 eye=normalize(vViewPosition),star=mat3(viewMatrix)*sunVector;
  float facing=clamp(dot(normal,eye),0.,1.),edge=1.-facing;
  float lit=clamp(dot(star,normal)*.74+.28,0.,1.);
  float ivory=smoothstep(.12,.29,vColor.r)*shell;
  float worn=patina(vec2(tissue.z*2.7+tissue.y,tissue.w*7.+bend));
  float pits=patina(facetPos.xy*13.+facetPos.z*vec2(4.,8.)+worn*2.);
  float scaleLine=abs(fract(tissue.w*4.4+.12*sin(tissue.z*9.)+.36*worn)-.5);
  float growth=(1.-smoothstep(.014,.093+blur,scaleLine))*.096/(.096+blur);
  float resin=.29+.35*worn+.24*pits+.12*ring;
  outgoingLight*=mix(.48,.84,shell)*resin*(1.-growth*.53);
  outgoingLight+=mix(vec3(.021,.014,.017),vec3(.034,.053,.058),shell)*(.4+.56*lit)*resin;
  vec3 back=reflect(-eye,normal);
  float glare=max(0.,dot(back,star));
  float gloss=(.36+.55*shell)*(1.-.86*min(1.,organ))*(.21+.79*pits);
  float fresnel=edge*edge*edge*edge;
  vec3 shellSheen=mix(vec3(.054,.078,.091),vec3(.18,.21,.23),lit);
  outgoingLight+=shellSheen*(.13+.87*fresnel)*gloss;
  outgoingLight+=vec3(.82,.76,.61)*gloss*(.53*exp(88.*(glare-1.))+.11*exp(17.*(glare-1.)));
  outgoingLight+=vec3(.31,.22,.115)*ivory*growth*resin*lit;
  float turning=clamp(length(fwidth(normal))*8.,0.,1.);
  outgoingLight+=mix(vec3(.22,.094,.035),vec3(.13,.21,.26),clamp(.54+.83*normal.y,0.,1.))*fresnel*(.14+.7*turning);
  float heart=.5+.5*sin(time*1.79-abs(facetPos.x)*.83+tissue.y*.19);
  heart*=heart;
  heart*=heart;
  outgoingLight+=mix(vec3(.114,.032,.011),vec3(.88,.31,.06),heart)*vein*(.39+.65*heart)*(.54+.46*facing);
  // A beating embryo inside a dull, translucent sac.
  float sac=clamp((1.-organ)*3.,0.,1.)*step(.01,organ);
  vec3 curl=facetPos*3.1+normal*.57;
  float grown=.5+.5*sin(curl.x+2.1*sin(curl.y*1.3+tissue.y)+1.4*sin(curl.z*1.7-time*.31));
  float glowing=mix(.19+1.23*facing*facing,.034+facing*facing*(.06+.83*grown*grown*grown),sac);
  glowing*=1.-.65*sac*(1.-smoothstep(.02,.12,abs(off)))*level;
  outgoingLight+=vColor.rgb*organ*glowing*(.54+.81*heart);
  outgoingLight+=vec3(1.,.28,.054)*sac*grown*grown*grown*facing*facing*facing*heart*.38;
  // A hot iris deep in the throat, a pulse through the gill slits and
  // a narrow amber line where the dry scales part from the living skin.
  float iris=step(1.5,organ)*pow(facing,2.);
  float slit=exp(-19.*abs(abs(facetNormal.x)-.72));
  outgoingLight+=vec3(1.,.55,.14)*iris*(.29+.73*heart+slit);
  float tissueLight=step(.02,organ)*(1.-shell);
  outgoingLight+=vec3(.69,.17,.03)*tissueLight*sac*(.17+.24*heart)*(.4+.56*grown);
  float seamHeat=step(tissue.x,-1.5)*(1.-step(tissue.x,-2.5));
  outgoingLight+=vec3(.57,.16,.03)*seamHeat*growth*(.08+.32*heart)*abs(facetNormal.x);
  outgoingLight+=vColor.rgb*(1.-shell)*.13*max(0.,.39-dot(normal,star));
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
