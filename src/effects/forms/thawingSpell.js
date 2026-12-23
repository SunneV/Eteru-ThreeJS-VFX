import {Color} from 'three'
import {accentOf,accentPlan,onRing,strikes,SOFT} from '../../core/formKit/index.js'

// An accent of the original fall of melt water: warmth glows up behind it,
// drops run down in streaks and ring on the pool, steam rises in long veils.
export const plan=seed=>accentPlan(seed,{count:[9,16],debris:[360,520]})
const warm=c=>({value:new Color(c)})
export default function thawingSpell(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,rings=Array.from({length:n},(_,i)=>onRing(i*2.4+own.pattern,[.5,1,1.5][own.layout]+1.6*Math.sqrt((i+.5)/n),.05)),at=rings.map((_,i)=>.14+.66*i/n),a=accentOf(group,recipe,{...own,roll},{spots:[[0,1.7,0],[0,.04,0],...rings],style:SOFT}),many=Array.from({length:9},(_,i)=>.1+i*.075)
  // The warm heart that melts it.
  const heart=accentOf(group,recipe,{...own,roll},{spots:[[0,1.7,0],[0,.04,0]],style:SOFT,colors:{deep:warm('#8a3a10'),body:warm('#ffab58'),glow:warm('#fff2d4')}})
  heart.lights([{kind:'bead',at:.02,span:cycle*.9,radius:4,power:1.5},{kind:'flash',at:.03,span:.7,radius:5},{kind:'flash',at:.45,span:.7,radius:3.6},{kind:'ring',spot:1,at:.04,span:1.2,radius:4.4,power:.7},{kind:'glow',spot:1,at:.04,span:cycle*.8,radius:3.4}])
  strikes(a,rings.map((_,i)=>({at:at[i],spot:i+2,ground:i+2,radius:1.4})),{gather:0,bells:[[.7,.9,1.3]],span:.5})
  a.ribbons({name:'Melt water',count:n*3,wide:.12,rows:[12,8,5],way:`
vec3 wayOf(float v){float s=(life-seat.y)*cycle+.42,y=5.*max(0.,.42-s+v*.1);vec3 p=spot(seat.x,0.);return vec3(p.x+(trait.x-.5)*.35,.05+y*(1.6-y*.16),p.z+(trait.y-.5)*.35);}
float powerOf(vec4 seat,vec4 trait,float v){float s=(life-seat.y)*cycle+.42;return smoothstep(0.,.08,s)*smoothstep(.47,.4,s)*1.5;}
`,fill:i=>[[i%n+2,at[i%n]+roll.range(-.02,.02),0,i+1],[roll.next(),roll.next(),roll.next(),0]]})
  a.risers({name:'Steam',spot:1,count:38,wide:1,wire:.45,radius:2.1,height:4.6,twist:.35,length:.6,bend:.6,speed:[.5,.8],during:[.04,.98],power:1.15})
  a.puffs({spot:1,at:many,span:2,count:40,push:[2.2,4.2,1.7],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.55})
  a.sparks([...rings.map((_,i)=>({mode:'burst',spot:i+2,at:at[i],count:own.debris*.7/n,span:.8})),{mode:'rise',spot:1,at:.1,count:own.debris*.3,span:2}],{throwOf:[4.2,.6,9,.1],airOf:[2,3.6,1,.6],stretch:6})
  return Object.assign((...now)=>{a.tick(...now);heart.tick(...now)},{dispose(){a.tick.dispose();heart.tick.dispose()}})
}
thawingSpell.accent=true
