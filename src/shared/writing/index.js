import {Vector3,Vector4} from 'three'
import {letters} from './ink.js'
import {page,standing} from './page.js'
import {penned} from './pen.js'
import {shadeOf} from './shade.js'
import {sparksOf} from './sparks.js'
import {hueOf,lens,tonesOf} from './tones.js'

export {canWrite,greetingOf,greetings,setText} from './strokes.js'
export {penned} from './pen.js'
export {upright} from './page.js'

// Fire that can be read: the pen keeps its width, the core of a stroke burns
// evenly, and the flames stay low. The gleam runs the way one reads.
const legible=right=>({side:.125,top:.52,tall:'.95',swell:'(.84+.34*slow)*(1.+.24*flashAt(s))',torn:'(heave-.5)*.72+(fine-.5)*.42',first:'(exp(-9.*born)+1.15*flashAt(s)+.22*exp(-8.*beatAt(t)))',
  heart:'float pearl=0.,clot=.22+.78*smoothstep(.30,.66,.55*heave+.45*slow),core=smoothstep(.98,.22,k)*(.42+.58*clot);',
  gleam:`float run=(q.x*${right?'-1.':'1.'}+.45*q.y-sheet.x*(8.*beatAt(t)-1.35))/(.14*sheet.x+.12*sheet.z),gleam=exp(-run*run);`})
// Dense scripts are written with a finer pen.
const nibOf=full=>.036*Math.min(1,Math.max(.74,1.22-1.15*full))

// Writes a text of strokes.js in fire and sparks on a page in the world: three
// draws. It takes the group, clock and levels of a `wonder`.
//   middle   the middle of the page in metres, `sway` 0 holds it still
//   facing   GLSL, how the page stands
//   line     metres of a line of text
//   colors   one to three colours, `layout` 0 lays them along the lines, 1 down the page, 2 across
//   when     {start, written, flash, free}: seconds of the effect at which the pen is set down, all is written, all flares up (with the last stroke if it is left out), and the letters let go
//   from     the moment of a blow whose sparks run into the letters
//   blast    {place, power}: what throws the letters apart
//   bar      [a moment of the beat, length of a bar, two more beats in it]
//   low      height of the ground, `shade` how dark the smoke behind the letters is, `share` how many sparks
export function writing(w,text,{middle,sway=1,facing,line,colors,layout=0,when:{start,written,flash=written,free},from=null,blast,bar=[start,1.6,.6,1.2],low=.03,shade=.9,share=1,bold=1,ends=2,roll}){
  const own=penned(text),half=[text.wide*line/2,text.high*line/2],list=colors.length<2?[colors[0],colors[0]]:colors.slice(0,3),place=blast?.place??middle
  const uniforms={...w.uniforms,...tonesOf(list,'#ffb4a0'),sheet:{value:new Vector4(...half,line,list.length)},order:{value:new Vector3(layout,1,ends)},middle:{value:new Vector4(...middle,sway)},
    span:{value:written-start},when:{value:new Vector4(start,flash-start,free-start,from===null?0:start-from)},bar:{value:new Vector4(...bar)},blast:{value:new Vector4(...place,blast?.power??5)},nib:{value:nibOf(own.full)*bold},low:{value:low},shade:{value:shade}}
  const all={...w,uniforms},kit={page:standing(facing),light:page+lens},metres=([x,y,turn])=>[x*line,y*line,turn,hueOf(layout,x*line/half[0],y*line/half[1])]
  const strokes=own.pieces.map(([ends1,first,last,fuel])=>[ends1.map(v=>v*line),first,last,fuel]),spots=own.spots.map(metres)
  if(shade>0)shadeOf(all,strokes,{...kit,order:9})
  letters(all,strokes,{...kit,...legible(text.right),name:'Letters',sides:1,start:'when.x',nib:'nib',order:10})
  sparksOf(all,{...kit,spots,lows:own.lows.map(i=>spots[i]),roll,share,came:from!==null,order:11})
  return {wide:text.wide*line,high:text.high*line,pieces:strokes.length}
}
