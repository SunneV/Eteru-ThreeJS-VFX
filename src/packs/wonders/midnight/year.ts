import {common,gl,lamp,wonder} from '../kit.js'
import {HIGH} from './timing.js'
import {languages} from './words.js'
import {figures} from './yearBody.js'
import {waterfall} from './yearFall.js'
import {figuresOf} from './yearFigures.js'
import {SHELLS,shellsOf,smallShells} from './yearShells.js'
import {smoke} from './yearSmoke.js'
import {fuse,looseSparks} from './yearSparks.js'
import {BLOW,columns,LIGHT,SHUT,SWAP} from './yearTime.js'
import {willow} from './yearWillow.js'
import {wishes} from './yearWishes.js'

// The new year burns in the night. The old one still glimmers there. A fuse
// runs in from both sides, the figures catch fire with one blow, the last one
// falls to pieces and the new one takes its place. They pour fire on the
// ground, wishes are written over them, and the last blow opens them into a
// willow of gold.
const mixed=(roll,count)=>{
  const all=Array.from({length:count},(_,i)=>i)
  for(let i=count-1;i>0;i--){const j=roll.int(0,i);[all[i],all[j]]=[all[j],all[i]]}
  return all
}
// layout: how the willow opens. order: which wish comes when. The shells of
// the sky draw their places from the same dice.
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(20,30),stars:roll.int(270,320),order:mixed(roll,languages.length)}))

// Spots of the lights: the middle, both fuses, the shells, the four figures,
// and the ground under them.
const FIGURE=3+ +SHELLS,GROUND=FIGURE+4
const spots=columns+fuse+gl`
uniform vec4 shells[${SHELLS}];
vec3 spot(float k,float t){
  if(k<.5)return vec3(0.,${HIGH},.2);
  if(k<2.5)return fuseAt(k<1.5?-1.:1.,t*cycle);
  if(k<${FIGURE-.5})return shells[int(k-2.5)].xyz;
  if(k<${GROUND-.5})return vec3(-wide+.94+2.109*(k-${FIGURE}),${HIGH},.35);
  return vec3(0.,.03,.3);
}
`
export function render(group,recipe){
  const own=plan(recipe.seed),drawn=figuresOf(recipe.year??2027),greeted=recipe.wishes??1,shells=shellsOf(own,greeted)
  const w={...wonder(group,recipe,own,{spots,uniforms:{wide:{value:drawn.wide},fresh:{value:drawn.fresh},shells:{value:shells.flatMap(s=>[...s.place,s.at])}}}),own},{s}=w
  group.scale.setScalar(recipe.spellReach??1)
  smoke(w,drawn,shells)
  smallShells(w,shells)
  waterfall(w,drawn)
  looseSparks(w,drawn)
  figures(w,drawn)
  willow(w,drawn)
  const turnWheel=greeted?wishes(w):undefined,count=Math.round((drawn.wide*2+.23)/2.109)
  w.lights([...[1,2].map(spot=>({kind:'bead',spot,at:s(-.12),span:.74,radius:1,power:1})),
    ...shells.map((b,i)=>({kind:'flash',spot:3+i,at:s(b.at),span:.40,radius:(b.big?1.9:1.3)*b.size,power:.8*b.light})),
    ...drawn.fresh.flatMap((on,i)=>on?[{kind:'flash',spot:FIGURE+i,at:s(SWAP),span:.5,radius:3.4,power:.9}]:[]),
    // The last blow: every figure breaks on its own, a little from the middle outwards.
    ...Array.from({length:count},(_,i)=>({kind:'flash',spot:FIGURE+i,at:s(BLOW+.03*Math.abs(i-(count-1)/2)),span:.55,radius:4.2,power:.54})),
    {kind:'flash',spot:0,at:s(BLOW),span:.7,radius:7.5,power:.28},{kind:'ring',spot:GROUND,at:s(BLOW),span:1.1,radius:10,power:1.2}])
  return lamp(w,[{at:0,rise:.25,hold:.25,fall:.2,power:5,place:[0,1.4,1.5]},{at:LIGHT,rise:.06,hold:5.6,fall:.7,power:22,place:[0,1.7,1.4]},
    {at:1.5,rise:SHUT-1.6,hold:.05,fall:.6,power:36,place:[0,1.7,1.5]},{at:BLOW-.02,rise:.04,hold:.05,fall:.55,power:130,place:[0,4.6,2.2]},
    {at:BLOW,rise:.05,hold:.3,fall:3.6,power:46,place:[0,4.4,1.6]}],turnWheel)
}
// [phase, eye, aim, lens]: close when the year is lit, a step back when the
// wishes fly out, slowly in again, and thrown back by the last blow.
export const camera=[[0,[-1.5,2.3,9.7],[0,4.15,0],50],[.10,[-1.3,2.4,9.8],[0,4.3,0],51],[.155,[-1.1,2.5,10.0],[0,4.45,0],52],[.23,[-.8,2.6,11.2],[0,5.3,0],58],
  [.60,[.6,2.6,11.1],[0,5.3,0],58],[.633,[.7,2.6,10.8],[0,5.2,0],57],[.665,[1.0,2.6,12.4],[0,6.1,0],68],[.78,[1.2,2.7,12.6],[0,6.2,0],69],[1,[1.6,2.8,12.0],[0,5.2,0],64]]
export const fit=1
