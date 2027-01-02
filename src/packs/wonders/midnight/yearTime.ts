import {gl,TONES} from '../kit.js'
import {HIGH,YEAR} from './timing.js'

// What all parts of the burning year share: its rhythm and its colours.
export const {light:LIGHT,blow:BLOW,last:LAST}=YEAR,BEAT=.4
// Two beats after the first blow the figure that is new takes the place of the
// old one.
export const SWAP=LIGHT+2*BEAT
// By then nothing is left of the old one, and the wire of the new one glimmers.
export const GONE=SWAP-.16
// The valve closes before the last blow, so that the year draws breath.
export const SHUT=6.35
// wide: half the width of the year. fresh: 1 for every figure that was another
// one last year.
export const columns=gl`
uniform float wide;
uniform vec4 fresh;
`
// How the columns of the figures lie, see yearFigures.js.
const PLACE=2.109
export const rhythm=gl`
// One push a beat, from the blow that lights the year to its last one.
float beatOf(float t){
  float b=(t-${LIGHT})/${BEAT};
  if(b<0.||t>${BLOW-.1})return 0.;
  b=fract(b);
  return 1.25*smoothstep(0.,.14,b)*exp(-3.6*b);
}
// The night builds up: every beat feeds the fire a little more.
float grown(float t){return smoothstep(1.2,6.3,t);}
bool isFresh(float x){return fresh[int(clamp((x+wide+.114)/${PLACE},0.,3.99))]>.5;}
// Seconds since the fire has reached a place. It runs from the middle to the
// sides, and through a new figure when its moment has come.
float litFor(float x,float t){
  return t-(isFresh(x)?${SWAP}+.10*abs(fract((x+wide+.114)/${PLACE})-.45):${LIGHT}+.075*abs(x));
}
float litAt(float x,float t){return smoothstep(0.,.10,litFor(x,t));}
float breath(float t){return smoothstep(${SHUT-.1},${BLOW-.08},t);}
`
export const heat=TONES+gl`
// White gold, gold, orange, ember, night.
vec3 cooling(float h){
  vec3 c=mix(deep*.30,mix(deep,body,.45),smoothstep(.02,.28,h));
  c=mix(c,body,smoothstep(.24,.55,h));
  return mix(c,mix(glow,vec3(1.),.35),smoothstep(.60,1.25,h))*(.30+1.45*h);
}
`
export const MIDDLE=`vec3(0.,${HIGH},0.)`
