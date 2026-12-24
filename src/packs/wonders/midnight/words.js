import {written} from './words.data.js'

export const languages=written.map(([code])=>code)
// Two countries greet in letters that are there already, under a flag of their own.
const letters={us:'en',br:'pt'}
export const greetings=[...languages,...Object.keys(letters)]
// Two or three colours of a flag, never black: a star cannot burn black.
const flags={en:['#3f6dff','#ffffff','#ff3348'],pl:['#ffffff','#ff2a45'],de:['#ff9a1f','#ff3324','#ffd23c'],ja:['#ffffff','#ff2438'],ko:['#ff3a4c','#ffffff','#3b78ff'],zh:['#ff2a1c','#ffd23a'],
  es:['#ff3322','#ffcf2e'],pt:['#2fdc6a','#ff3b2c'],fr:['#4677ff','#ffffff','#ff3a48'],tr:['#ff2b36','#ffffff'],th:['#ff3a4a','#ffffff','#4a62ff'],uk:['#3f8bff','#ffd92e'],
  it:['#34dd70','#ffffff','#ff3c42'],cs:['#3f74ff','#ffffff','#ff3340'],hu:['#ff3d44','#ffffff','#39d873'],ru:['#ffffff','#3f6bff','#ff3444'],
  us:['#ff3348','#ffffff','#3f6dff'],br:['#2fdc6a','#ffd92e','#4a6cff']}
export const colorsOf=code=>flags[code]??flags.en
const number=(bytes,i)=>{const v=bytes[i]|bytes[i+1]<<8;return (v>32767?v-65536:v)/200}
const known=new Map()
// A greeting in lines: one line of text is one high, its middle is the origin.
// places: [x, y, way of the stroke in radians] on the middle line of the pen.
export function wishOf(code){
  if(known.has(code))return known.get(code)
  const [,count,text]=written.find(w=>w[0]===(letters[code]??code))??written[0],bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0))
  const places=Array.from({length:count},(_,i)=>[number(bytes,i*2),number(bytes,(count+i)*2),bytes[count*4+i]/255*Math.PI])
  const reach=j=>places.reduce((m,p)=>Math.max(m,Math.abs(p[j])),0),wish={code,colors:colorsOf(code),places,wide:2*reach(0),high:2*reach(1)}
  known.set(code,wish)
  return wish
}
// `chosen` 0 leaves the choice of the language to the seed, 1 is the first greeting.
export const languageIn=(chosen,own)=>chosen>0?greetings[Math.min(greetings.length,chosen)-1]:languages[own%languages.length]
