import {dice} from '../../core/formKit/index.js'
import {burning,countries,GOLD,isBlack} from '../../shared/flags/countries.js'
import {groundOf} from '../../shared/flags/formation.js'
import {CELLS} from '../../shared/flags/maps.data.js'
import {greetingOf,setText,writing} from '../../shared/writing/index.js'
import {names} from './list.js'
import {LONG,MIDDLE,SHOW,TALL} from './timing.js'

// Under its flag a country writes Happy New Year in its own language, in sparks
// that the first blow throws down, and the second blow tears the letters apart.
// All pens start with the blow, so that a flag that stands for one bar of music
// can be read. The letters flare up on the second beat of that bar.
// greeting 1: between the flag and the ground. greeting 2: for a flag high in
// the air, as wide as the flag, with the name of the country in gold.
export const INK={pen:SHOW.blow-.02,whole:SHOW.blow+.45,named:SHOW.blow+.55,flash:SHOW.blow+.60,free:SHOW.rip+.03}
// A bar of music has a beat at 0, 3 and 6 eighths, as the flag has it.
const BAR=1.6,barOf=bar=>[SHOW.blow,bar,.375*bar,.75*bar],LOW=[.15,2.2]
// Metres: the room under a high flag, the largest line, the line of the name.
const AIR={gap:.40,high:4.2,line:1.9,name:.85,between:.34}

// The letters wear the flag the way the flag does: stripes that lie colour line
// by line, stripes that stand from side to side. What has no stripes, or stands
// in one line, burns from side to side too.
const known=new Map(),sideways=['us','en']
const apart=(a,b)=>[1,3,5].reduce((d,i)=>d+Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16)),0)
export function coloursOf(code,lines=2){
  const own=worn(code)
  return lines<2?{...own,layout:0}:own
}
function worn(code){
  if(known.has(code))return known.get(code)
  const cells=groundOf(code),tones=burning(code),[wide,high]=CELLS,shares=tones.map((_,i)=>cells.filter(c=>c===i).length/cells.length)
  const list=tones.map((hex,i)=>({hex,i})).filter(({hex,i})=>!isBlack(hex)&&(shares[i]>.05||i===1)&&!tones.slice(0,i).some(o=>apart(o,hex)<60)).slice(0,3)
  // How much of a row or a column has one colour, and where a colour leads for the first time.
  const lanes=(count,length,at)=>{
    const first=tones.map(()=>9);let pure=0
    for(let a=0;a<count;a++){
      const sums=tones.map(()=>0)
      for(let b=0;b<length;b++){const tone=cells[at(a,b)];if(tone>=0)sums[tone]++}
      const most=Math.max(...sums),lead=sums.indexOf(most)
      pure+=most/length/count;first[lead]=Math.min(first[lead],a/count)
    }
    return {first,pure}
  }
  // The ground counts its rows from below.
  const rows=lanes(high,wide,(y,x)=>(high-1-y)*wide+x),columns=lanes(wide,high,(x,y)=>y*wide+x),layout=+(rows.pure>columns.pure+.05&&!sideways.includes(code)),{first}=layout?rows:columns
  list.sort((a,b)=>first[a.i]-first[b.i]||a.i-b.i)
  // One colour alone, or black beside it: gold lights it.
  const colors=list.map(c=>c.hex);if(colors.length<2)colors.push(GOLD)
  const own={colors,layout}
  known.set(code,own)
  return own
}

// The name of a country as it wants to be called.
const called={tr:'TÜRKİYE'}
export const nameOf=code=>called[code]??names[countries.indexOf(code)].toUpperCase()

// Metres of a line and where the middle of each text is.
export function placed(mode,size,text,name){
  if(mode<2){const line=Math.min(LONG/text.wide,AIR.line,(LOW[1]-LOW[0])/text.high);return {line,y:LOW[1]-text.high*line/2}}
  const under=Math.min(AIR.name,LONG/name.wide),room=AIR.high-AIR.between-name.high*under
  const line=Math.min(LONG/text.wide,AIR.line,room/text.high),top=MIDDLE-TALL*size/2-AIR.gap
  return {line,y:top-text.high*line/2,under,below:top-text.high*line-AIR.between-name.high*under/2}
}

export function greeting(w,mode,country,facing,seed,bar){
  if(!mode)return
  const code=countries[country],text=greetingOf(code),name=mode>1?setText(nameOf(code),{space:.12}):null
  const {line,y,under,below}=placed(mode,w.own.size,text,name),{colors,layout}=coloursOf(code,text.lines.length),roll=dice(seed,64),free=INK.free-SHOW.rip+w.show.rip
  const all={facing,roll,bar:barOf(bar||BAR),blast:{place:[0,MIDDLE,0],power:mode>1?9:7},low:mode>1?-60:.03}
  writing(w,text,{...all,middle:[0,y,.40],line,colors,layout,when:{start:INK.pen,written:INK.whole,flash:INK.flash,free},from:SHOW.blow})
  if(name)writing(w,name,{...all,middle:[0,below,.40],line:under,colors:[GOLD],when:{start:INK.pen,written:INK.named,flash:INK.flash,free:free+.08},share:.4,bold:1.12})
}
