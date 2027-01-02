import {signs} from './alphabet.data.js'
import {written} from './greetings.data.js'

// Texts as strokes. A line of text is about one high, the middle of the whole
// text is its origin. A text is {lines, wide, high, right}: `lines` holds the
// strokes of every line, a stroke is a list of [x, y] on the middle line of the
// pen, and one point alone is a dot. `right`: it is read from the right.
const UNIT=500
function unpacked(text){
  const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0)),out=[],whole=i=>(bytes[i]|bytes[i+1]<<8)<<16>>16,step=i=>bytes[i]<<24>>24
  for(let i=0;i<bytes.length;){
    const count=bytes[i];let x=whole(i+1),y=whole(i+3)
    const stroke=[[x/UNIT,y/UNIT]]
    i+=5
    for(let k=1;k<count;k++,i+=2){x+=step(i);y+=step(i+1);stroke.push([x/UNIT,y/UNIT])}
    out.push(stroke)
  }
  return out
}
const boxOf=lines=>{
  const all=lines.flat(2),ends=k=>[Math.min(...all.map(p=>p[k])),Math.max(...all.map(p=>p[k]))]
  return [ends(0),ends(1)]
}

export const greetings=new Map(written.flatMap(([codes,text])=>codes.split(' ').map(code=>[code,text])))
const fromRight=['pk','eg'],known=new Map()
// Happy New Year as the country says it, or nothing.
export function greetingOf(code){
  const row=written.find(([codes])=>codes.split(' ').includes(code))
  if(!row)return null
  if(!known.has(row)){
    const lines=row[2].split(' ').map(unpacked),[[a,b],[c,d]]=boxOf(lines)
    known.set(row,{lines,wide:b-a,high:d-c,right:fromRight.includes(row[0])})
  }
  return known.get(row)
}

const alphabet=new Map(signs.map(([sign,wide,strokes])=>[sign,{wide,strokes}])),drawn=new Map()
const signOf=sign=>{
  if(!drawn.has(sign)){const {wide,strokes}=alphabet.get(sign);drawn.set(sign,{wide,strokes:unpacked(strokes)})}
  return drawn.get(sign)
}
const BLANK=.30
// The sign that is written for a letter: an accent the alphabet does not know
// is left out, a letter it does not know at all is a gap.
const spelled=sign=>alphabet.has(sign)?sign:[...sign.normalize('NFD')].find(c=>alphabet.has(c))??' '
export const canWrite=text=>[...text].every(c=>/\s/.test(c)||alphabet.has(c))
// Any text in the small alphabet, its lines centred. `space`: room between two
// letters, `pitch`: from one line to the next.
export function setText(text,{space=.055,pitch=1.12}={}){
  const lines=String(text).split('\n').map(line=>[...line.trim()].map(spelled)).filter(line=>line.length).map((line,row)=>{
    const strokes=[];let at=0
    for(const sign of line){
      if(sign===' '){at+=BLANK+space;continue}
      const {wide,strokes:own}=signOf(sign)
      for(const stroke of own)strokes.push(stroke.map(([x,y])=>[x+at,y-row*pitch]))
      at+=wide+space
    }
    if(!strokes.length)return strokes
    const [[a,b]]=boxOf([strokes])
    return strokes.map(stroke=>stroke.map(([x,y])=>[x-(a+b)/2,y]))
  }).filter(line=>line.length)
  if(!lines.length)return {lines:[],wide:0,high:0,right:false}
  const [[a,b],[c,d]]=boxOf(lines),middle=(c+d)/2
  return {lines:lines.map(line=>line.map(stroke=>stroke.map(([x,y])=>[x,y-middle]))),wide:b-a,high:d-c,right:false}
}
