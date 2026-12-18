import * as math from './math.js'
import * as hash from './hash.js'
import * as noise from './noise.js'
import * as envelope from './envelope.js'
import * as style from './style.js'

export * from './math.js'
export * from './hash.js'
export * from './noise.js'
export * from './envelope.js'
export * from './style.js'

export const GLSL_CHUNKS={
  sat:math.sat,
  rot:math.rot,
  rotFast:math.rotFast,
  turn:math.turn,
  spin:math.spin,
  rotateBy:math.rotateBy,
  tau:math.tau,
  pi:math.pi,
  hash21_a:hash.hash21_a,
  hash21_b:hash.hash21_b,
  hash21_c:hash.hash21_c,
  hash21_d:hash.hash21_d,
  hash21_e:hash.hash21_e,
  hash21_f:hash.hash21_f,
  hash21_g:hash.hash21_g,
  hash21_h:hash.hash21_h,
  hash21_i:hash.hash21_i,
  hash21_sin:hash.hash21_sin,
  hash11_empower:hash.hash11_empower,
  hash11_duel:hash.hash11_duel,
  hash11_psyche:hash.hash11_psyche,
  hash11_vault:hash.hash11_vault,
  hash11_volley:hash.hash11_volley,
  hash11_electric:hash.hash11_electric,
  hash11_siege:hash.hash11_siege,
  noise2d:noise.noise2d,
  n2:noise.n2,
  fog:noise.fog,
  noiseGrid1d:noise.noiseGrid1d,
  fbm3:noise.fbm3,
  fbmVortex:noise.fbmVortex,
  envelopeGate:envelope.envelopeGate,
  envelopeBell:envelope.envelopeBell,
  styleHelpers:style.styleHelpers
}

export function resolveChunks(chunks=[]){
  const seen=new Set(),out=[]
  for(const item of [].concat(chunks)){
    if(!item)continue
    const code=GLSL_CHUNKS[item]??item
    if(seen.has(code))continue
    seen.add(code)
    out.push(code)
  }
  return out.join('\n')
}
