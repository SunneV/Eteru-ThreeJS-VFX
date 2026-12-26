import {maps} from './maps.data.js'

// The countries in the order of the library: first the eighteen that have a
// greeting, by its code, then the rest of Europe and at last thirteen from the
// other continents, by the code of the country.
// What is no field, stripe or disc is a spark of its own: a star.
export const countries=['pl','us','de','en','ja','ko','zh','es','pt','br','fr','tr','th','uk','it','cs','hu','ru',
  'nl','be','se','no','dk','fi','ie','is','ch','at','gr','hr','sk','si','rs','ba','me',
  'mk','al','xk','bg','ro','md','lt','lv','ee','by','lu','mt','cy','ge','am','az',
  'ca','in','au','ph','mx','ar','id','pk','bd','vn','za','eg','ng']
export const WHITE='#ebecf3',GOLD='#ffb43a'

// A star: [across, up, radius, turn in radians, points if they are not five]. Across and up run from 0 to 1
// from the lower corner at the staff, the radius is a share of the height.
// The United States: fifty in nine rows of six and five, on a union of two
// fifths of the length and seven of thirteen stripes.
const union=()=>Array.from({length:9},(_,row)=>Array.from({length:row%2?5:6},(_,k)=>
  [.4*(2*k+1+row%2)/12,1-7/13*(row+1)/10,.0308,0])).flat()
// China: the great star is a figure of many sparks, the four small ones are
// single stars, and each turns one point to the middle of the great one. The
// numbers are squares of the official drawing, thirty by twenty.
const small=()=>[[10,2],[12,4],[12,7],[10,9]].map(([x,y])=>[x/30,1-y/20,.052,Math.atan2(5-x,y-5)])
// Brazil: the sky over Rio as the law draws it, 210 units to a module and
// fourteen modules to the height, measured from the middle of the disc. The
// last number is the order of size. The first star is Spica, over the band.
const sky=[[228,-228,1],[-600,-132,1],[-535,177,1],[-625,243,2],[-463,132,4],[-382,250,2],[-404,323,3],[515,258,1],[617,265,3],[545,323,2],[368,477,2],
  [367,551,3],[441,419,3],[500,382,2],[365,405,3],[-280,30,2],[200,-37,3],[0,330,1],[85,184,2],[0,118,2],[-74,184,3],[-37,235,4],[220,495,2],
  [283,430,3],[162,412,3],[-295,390,1],[0,575,5]]
const globe=()=>sky.map(([x,y,order])=>[.5+x/210/21,.5-y/210/14,[.0158,.0140,.0122,.0104,.0092][order-1],0])
// Bosnia and Herzegovina: seven whole stars along the triangle, the two half
// ones at its ends are in the map. Kosovo: six in an arc over the country.
// Slovenia: three of gold over the mountain. Numbers in cells of the map.
const row=()=>Array.from({length:7},(_,k)=>[(27.4+12*k)/144,1-(k+1)/8,.062,0])
const arc=()=>[-1,1].flatMap(side=>[[8.6,15.2],[25.4,17.2],[41,21.4]].map(([x,y])=>[.5+side*x/144,1-y/96,.046,0]))
const three=()=>[[-5.6,20.4],[5.6,20.4],[0,26]].map(([x,y])=>[(38+x)/144,1-y/96,.026,0])
// Australia: the Southern Cross in the free half. The law counts from its middle
// in shares of its length and height. Four stars have seven points, the smallest
// one five. Its great star is a figure of many sparks (signs.js).
const cross=()=>[[0,1/3,1/14,7],[-1/4,1/16,1/14,7],[0,-1/3,1/14,7],[2/9,31/240,1/14,7],[1/10,-1/24,1/24,5]].map(([x,y,r,points])=>[.75+x/2,.5+y,r,0,points])
// The Philippines: a star in each corner of the triangle, and each points to it.
const corners=()=>[[-1/2,Math.sqrt(3)/2],[-1/2,-Math.sqrt(3)/2],[1,0]].map(([x,y])=>[(27.7+x*40.6)/144,.5+y*40.6/96,.050,Math.atan2(x,y)])
const drawn={us:union,zh:small,br:globe,ba:row,xk:arc,si:three,au:cross,ph:corners},dyes={zh:1,si:3,ph:3}
export const starsOf=code=>drawn[code]?.()??[]
// The number of the colour a star burns in.
export const starTone=code=>dyes[code]??burning(code).indexOf(WHITE)

export const mapOf=code=>maps.find(m=>m[0]===code)??maps[0]
export const burning=code=>mapOf(code)[2]
export const isBlack=hex=>[1,3,5].every(i=>parseInt(hex.slice(i,i+2),16)<80)
// Three colours for light and smoke, never black: gold lights a dark flag.
export function lightsOf(code){
  const list=burning(code).filter(hex=>!isBlack(hex)).slice(0,3)
  return [0,1,2].map(i=>list[i]??(i===2&&burning(code).some(isBlack)?GOLD:list.at(-1)))
}
