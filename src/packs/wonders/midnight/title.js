import {setText,upright,writing} from '../../../shared/writing/index.js'
import {common,lamp,wonder} from '../kit.js'
import {TITLE} from './timing.js'

// Any words, written in fire on a page that stands in the world and faces +z.
// The pen writes alone and is done with a hot flash at `lit`, the letters burn
// in the beat of the music, and at `free` a blow from behind tears them apart.
// ending: the letters go from the middle outwards, along the lines, down them.
export const plan=seed=>common(seed,roll=>({ending:roll.int(0,2)}))

const read=new Map()
function textOf(text){
  if(!read.has(text)){if(read.size>64)read.clear();read.set(text,setText(text,{space:.07}))}
  return read.get(text)
}
// Metres of a line, and the middle of the page: 2.6 m over the ground, or as
// high as a tall page needs. `written` and `free` in seconds.
export function pageOf(s){
  const text=textOf(String(s.text??TITLE.text)),line=s.line??TITLE.line,wide=text.wide*line,high=text.high*line,written=s.lit??TITLE.lit
  return {text,line,wide,high,middle:Math.max(2.6,high/2+.3),written,free:Math.max(written+.2,s.free??TITLE.free)}
}

export function render(group,recipe){
  const own=plan(recipe.seed),w=wonder(group,recipe,own),{text,line,middle,written,free}=pageOf(recipe),beat=recipe.beat??TITLE.beat
  group.scale.setScalar(recipe.spellReach??1)
  if(!text.lines.length)return lamp(w,[])
  // Without a beat no gleam comes a second time.
  const bar=beat>0?[written,beat,.375*beat,.75*beat]:[written,1e5,2e5,3e5]
  writing(w,text,{middle:[0,middle,0],facing:upright,line,colors:[recipe.colors[1]],when:{start:Math.min(.1,written*.2),written,free},
    blast:{place:[0,middle-.4,-1.4],power:8},bar,ends:own.ending,roll:own.roll})
  return lamp(w,[{at:0,rise:written,hold:.05,fall:.5,power:16,place:[0,middle,1.6]},{at:written,rise:.03,hold:.08,fall:.7,power:30,place:[0,middle,1.8]},
    {at:written+.2,rise:.4,hold:Math.max(0,free-written-.7),fall:.6,power:13,place:[0,middle,2]},{at:free,rise:.03,hold:.1,fall:1.1,power:26,place:[0,middle,1.8]}])
}
// [phase, eye, aim, lens]: all of the page is seen, however long it is.
export function camera(s){
  const {wide,high,middle}=pageOf(s),far=Math.max(6.5,wide*1.55,high*2.1),eye=Math.max(1.3,middle-.5)
  return [[0,[-far*.13,eye,far],[0,middle,0],46],[.5,[0,eye+.1,far*.95],[0,middle,0],46],[1,[far*.13,eye+.3,far],[0,middle-.2,0],47]]
}
