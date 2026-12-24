import {Color} from 'three'
import {gl} from '../kit.js'
import {colorsOf,greetings} from './words.js'

// The sky over the year belongs to the countries that are greeted. Every shell
// and every part of the last crown burns in the colours of one flag, and they
// lie the way they lie on that flag.
export const COUNTRIES=greetings.length
// rows: from the top down. columns: from the staff to the free end. heart: the
// middle and the rim of a flag with a sign on one plain ground. corner: what
// stands in the upper corner at the staff.
const lies={
  pl:{rows:[0,1]},de:{rows:[0,1,2]},es:{rows:[0,1,1,0]},th:{rows:[0,1,2,2,1,0]},uk:{rows:[0,1]},hu:{rows:[0,1,2]},ru:{rows:[0,1,2]},
  en:{columns:[0,1,2]},fr:{columns:[0,1,2]},it:{columns:[0,1,2]},pt:{columns:[0,1,1]},cs:{columns:[0,1,2]},
  ja:{heart:[1],rim:0},tr:{heart:[1],rim:0},zh:{heart:[1],rim:0},ko:{heart:[0,2],rim:1},
  us:{rows:[0,1,0,1,0],corner:2},br:{heart:[1,2,1],rim:0}
}
export const hearted=country=>!!lies[greetings[country]].heart
const part=(list,u)=>list[Math.min(list.length-1,Math.max(0,Math.floor(u*list.length)))]
// The number of a star in `nations`. x and y from 0 to 1, from the staff and
// from the top; inner is true in the heart of a shell.
export function starColour(country,x,y,inner=false){
  const {rows,columns,heart,rim,corner}=lies[greetings[country]]
  if(corner!==undefined&&x<.46&&y<.54)return country*3+corner
  return country*3+(heart?inner?part(heart,y):rim:rows?part(rows,y):part(columns,x))
}
// White is pearl, and no blue stays dark: these stars only add light.
const lit=hex=>{const c=new Color(hex);return Math.min(c.r,c.g,c.b)>.8?[.74,.80,.94]:[c.r,c.g+.03,c.b+.02]}
export const nationColours=()=>greetings.flatMap(code=>{const c=colorsOf(code);return [0,1,2].flatMap(i=>lit(c[Math.min(i,c.length-1)]))})
export const nation=gl`
uniform vec3 nations[${String(COUNTRIES*3)}];
// The head of a star is almost white, its trail keeps the colour to the end.
vec3 nationFire(float number,float hot){
  vec3 c=nations[int(number+.01)];
  return mix(c*(.22+1.35*hot),mix(c,vec3(1.),.62)*(.35+1.35*hot),smoothstep(.78,1.12,hot));
}
`
