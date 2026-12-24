import {Color,Vector2,Vector3,Vector4} from 'three'
import {common,lamp,wonder} from '../kit.js'
import {ascent} from './rocketClimb.js'
import {dust} from './rocketDust.js'
import {flag,LOWER,ROOM} from './rocketFlag.js'
import {ink} from './rocketInk.js'
import {flagOf,LINE,SPAN} from './rocketPage.js'
import {writingOf} from './rocketPen.js'
import {smoke} from './rocketSmoke.js'
import {shellFor,stars} from './rocketStars.js'
import {HIGH,WISH} from './timing.js'
import {languageIn,wishOf} from './words.js'

// A rocket climbs, breaks, and its stars run together and write Happy New
// Year. The strokes burn, drip and lick, then they let go and come down as
// glitter. Every country has a shell of its own. layout: how the colours of
// the flag lie over the letters. count: stars of the ball and what drips.
// ball: as the country breaks it, with a heart, or torn. lit, free: the order
// in which the letters are written and let go.
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(20,30),tongue:roll.int(0,15),ball:roll.int(0,2),lit:roll.int(0,2),free:roll.int(0,2)}))
// Where the colour of a place comes from, the same sum as in the shader.
const hueOf=(layout,x,y)=>Math.min(1,Math.max(0,layout===0?.5+.5*x:layout===1?.5-.5*y:.5+.36*x-.20*y))

export function render(group,recipe){
  const own=plan(recipe.seed),{roll,layout,direction}=own,wish=wishOf(languageIn(recipe.language??0,own.tongue)),flagged=recipe.flag??1,aloft=!!recipe.aloft
  const line=Math.min(SPAN/wish.wide,LINE,flagged?ROOM/wish.high:LINE),half=[wish.wide*line/2,wish.high*line/2],tones=flagOf(wish)
  group.scale.setScalar(recipe.spellReach??1)
  const [coal,brass,straw]=recipe.colors.map(c=>new Color(c))
  const foot=new Vector2(-direction*roll.range(.9,1.9),roll.range(-.9,.5))
  const w=wonder(group,recipe,own,{spots:[[0,HIGH+.3,0]],uniforms:{...tones,coal:{value:coal},brass:{value:brass},straw:{value:straw},drop:{value:flagged?LOWER:0},low:{value:aloft?-8:.03},base:{value:aloft?HIGH-1.9:.12},
    sheet:{value:new Vector4(...half,line,wish.colors.length)},order:{value:new Vector3(layout,own.lit,own.free)},...shellFor(wish.code,own,flagged),
    stand:{value:new Vector4(foot.x,foot.y,roll.range(7,12)*direction,roll.range(.16,.30))},stand1:{value:foot}}})
  const all={...w,own},writing=writingOf(wish,line,own.lit),places=wish.places.map(([x,y])=>[x*line,y*line,hueOf(layout,x*line/half[0],y*line/half[1])])
  smoke(all,aloft)
  ascent(all)
  stars(all,{code:wish.code,places,writing,flagged:!!flagged,hue:(x,y)=>layout>1?roll.next():hueOf(layout,x,y)})
  ink(all,writing.strokes)
  dust(all,places,writing)
  if(flagged)flag(all,wish.code,half[1],recipe.seed)
  const launch=[{at:0,rise:.04,hold:.06,fall:.35,power:16,place:[foot.x,.6,foot.y+.4]},{at:.12,rise:.1,hold:.4,fall:.2,power:6,place:t=>[foot.x*(1-t/WISH.blow),1+t*4.6,.6]}]
  return lamp(w,[...aloft?[]:launch,
    {at:WISH.blow,rise:.03,hold:.08,fall:.9,power:30,place:[0,HIGH,1.2]},{at:WISH.blow+.2,rise:.2,hold:1.3,fall:1.1,power:9,place:[0,HIGH-.6,1.6]}])
}
// [phase, eye, aim, lens]: it looks up after the rocket, the blow pushes it
// back, and it comes closer while one reads.
const at=t=>+(t/WISH.last).toFixed(4)
export const camera=[[0,[0,1.8,10.4],[0,2.6,0],39.5],[at(WISH.blow-.06),[0,2.3,12.4],[0,4.15,0],39.5],[at(WISH.blow+.07),[0,2.5,13.3],[0,4.12,0],39.5],
  [at(WISH.fall),[0,2.5,12.7],[0,4.05,0],39.5],[1,[0,2.4,13],[0,3.8,0],39.5]]
export const fit=1
