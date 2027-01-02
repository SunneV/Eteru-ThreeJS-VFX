import {accentOf,accentPlan,FROST} from '../../core/formKit/index.js'

// An accent of the original cloud: powder snow boils up in waves, long veils
// are drawn through it and everything behind it disappears.
export const plan=seed=>accentPlan(seed,{count:[3,5],debris:[520,740]})
export default function snowVeil(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,waves=Array.from({length:n},(_,i)=>(i+roll.range(0,.4))/n),a=accentOf(group,recipe,{...own,roll},{spots:[[0,.2,0],[-own.direction*3.4,.2,.3],[0,1.3,0]],style:FROST})
  // Layouts: it rises from the middle, rolls in from the side, does both.
  const many=Array.from({length:14},(_,i)=>i/14)
  if(own.layout!==1)a.puffs({spot:0,at:many,span:3,count:40,push:[4.2,2.6,1.9],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.62})
  if(own.layout!==0)a.puffs({name:'Rolling snow',spot:1,at:many,span:3,count:36,push:[1.6,1.9,1.8],flow:[own.direction*7,.3,0],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.62})
  a.wind({name:'Veils',count:30,wide:.6,far:5.6,tall:[.2,3.1],depth:1.9,sway:.6,length:.4,speed:[.4,.9],power:.6})
  a.crown({spot:0,at:waves,span:1.5,bells:[[1.25,4.2,.9],[.7,3.2,1.7]]})
  a.lights(waves.flatMap(at=>[{kind:'flash',spot:2,at,span:.9,radius:4,power:.6},{kind:'ring',spot:0,at,span:1.4,radius:5,power:.8},{kind:'glow',spot:0,at,span:1.6,radius:4.4,power:1.1}]))
  a.rime([{at:0,span:cycle,radius:5,grow:1.4},{at:.5,span:cycle,radius:5,grow:1.4}],{cover:.8})
  a.sparks([...waves.map(at=>({mode:'burst',spot:0,at,count:own.debris*.5/n,span:2.4})),{mode:'drift',count:own.debris*.5,span:4}],{throwOf:[8,1,1.6,.08],airOf:[4.4,3.4,-1,1],stretch:3,grain:[.012,.036]})
  return a.tick
}
snowVeil.accent=true
