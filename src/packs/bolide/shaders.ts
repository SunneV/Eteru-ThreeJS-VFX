import {corona} from './corona.js'
import {skyPass} from './atmosphere.js'
import {stone,plasma} from './rock.js'
import {crater,shock,smoke} from './impact.js'
import {sparks,glow} from './debris.js'

const common=`
  uniform vec3 ink,gold,white;
  uniform vec4 heads[9],roots[9],tails[9];
  uniform vec2 wind;
  uniform float clock,phase,launch,seed,heat,kind,look,detail,swirl;
  const float TAU=6.28318530718,PI=3.14159265359;
  float noise2(vec2 p){
    vec2 i=floor(p),u=fract(p);u*=u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
  }
  float cloud(vec2 p){
    mat2 w=mat2(1.58,1.31,-1.31,1.58);
    float v=.56*noise2(p);p=w*p+.71;
    v+=.26*noise2(p);p=w*p-1.11;
    v+=.124*noise2(p);
    if(detail>.5)v+=.056*noise2(w*p);
    return v;
  }
  vec3 grade(vec3 col){
    if(look==1.)return .85*mix(col,vec3(dot(col,vec3(.26,.64,.1))),.16);
    if(look==2.)return col*1.12;
    if(look==3.)return floor(col*7.+.44)/7.;
    return col;
  }
`

function pass(label,pair,order,add=false,write=false){
  const vertex=common+pair[0],fragment=common+pair[1].replace('FINAL','')
  return {label,vertex,fragment,order,add,write}
}

export const sky=pass('Orbital horizon',skyPass,-1)
export const mantle=pass('Ablating mantle',stone,6,false,true)
export const trail=pass('Mach sheath',plasma,3,true)
export const disc=pass('Impact glass',crater,1)
export const pressure=pass('Pressure front',shock,5,true)
export const field=pass('Elemental corona',corona,6,true)
export const cloud=pass('Turbulent cloud',smoke,4)
export const ejecta=pass('Ejecta',sparks,6)
export const flash=pass('Air glow',glow,7,true)
