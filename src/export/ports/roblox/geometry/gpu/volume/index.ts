import {scales} from './scales.js'
import {seal} from './seal.js'
import {wings} from './wings.js'
import {giftSurface} from './gift/index.js'
import {accent} from './accent.js'
import {air} from './air.js'
import {blaze,emberBed} from './blaze.js'
import {billow} from './billow.js'
import {gas} from './gas.js'
import {funnel} from './funnel.js'
import {medium} from './medium.js'
import {thermal} from './thermal.js'

// Match the contracts of the authored materials, never preset IDs.
// Unsupported shaders retain their original conversion path.
export function volumeSource({geometry:g},shader,count){
  const {uniforms:u,fragmentShader:fs}=shader
  if(!u||!fs||!shader.vertexShader)return null
  let field=null
  if(g.attributes.medium&&g.attributes.pigment&&u.clock&&u.grain&&fs.includes('float eddy(vec3 p)'))
    field=medium(g,fs)
  else if(g.attributes.aFinish&&g.attributes.aStart&&g.attributes.aParam&&u.vitalX&&
    fs.includes('float d=r-.825;')&&fs.includes('float count=10.+2.*mod(affinityX,4.);'))field=seal(g,shader)
  else if(u.flowTex&&u.funnel&&u.breeze&&g.type==='BoxGeometry'&&fs.includes('float scatterExt='))
    field=funnel(g,fs)
  else if(u.kilnField&&u.extent&&u.velocity&&fs.includes('float distanceToGas='))
    field=gas(g,fs)
  else if(g.attributes.jitter&&g.attributes.params&&u.lattice&&fs.includes('float pillar=abs(lean)'))
    field=thermal(g,shader,count)
  else if(g.attributes.strand&&u.reaction&&u.lattice&&fs.includes('float halfChord=sqrt(1.-d2);'))
    field=air(g,shader)
  else if(g.attributes.jitter&&g.attributes.params&&u.lattice&&fs.includes('vec3 ash=mix(shade*.79+tint*.36,'))
    field=billow(g,shader)
  else if(u.blazeOf&&u.blazeAt&&u.blazeLook&&u.strength)
    field=blaze(g,shader)
  else if((u.flames||u.hearths)&&g.type==='CircleGeometry')
    field=emberBed(g,shader)
  else if(g.attributes.seat&&g.attributes.trait&&u.cycle&&fs.includes('vec4 gather(float r,float a,float k,'))
    field=accent(g,shader)
  else if(g.attributes.seat&&g.attributes.trait&&u.uMargin&&u.uRoute&&u.uCount&&count===4)
    field=wings(g,shader)
  else if(g.attributes.seat&&g.attributes.trait&&u.uAir&&u.uMargin&&u.uRoute&&
    g.attributes.position.count===4&&g.index?.count===6)field=scales(g,shader)
  field??=giftSurface(g,shader,count)
  if(!field)return null
  if(!field.fragment){
    const envelope=!!u.uPlayEnvelope
    field.fragment=`
      varying vec4 rbFlux;
      ${envelope?'uniform float uPlayEnvelope;':''}
      void main(){
        gl_FragColor=rbFlux;
        ${envelope?'gl_FragColor.a*=uPlayEnvelope;':''}
      }`
  }
  return field
}
