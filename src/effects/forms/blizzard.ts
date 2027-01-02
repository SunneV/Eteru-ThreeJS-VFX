import {accentOf,accentPlan,FROST} from '../../core/formKit/index.js'

// A storm. Bent sheets of wind tear
// through it, snow flies sideways, drifts smoke over the ground and gusts hit
// with a flash of cold.
export const plan=seed=>accentPlan(seed,{count:[2,4],debris:[620,860]})
export default function blizzard(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,gusts=Array.from({length:n},(_,i)=>(i+roll.range(0,.5))/n),a=accentOf(group,recipe,{...own,roll},{spots:[[0,1.4,0],[0,.04,0],[-own.direction*4.6,1.4,0],[-own.direction*2,.9,-.8],[own.direction*1.4,1.2,.4]],style:FROST})
  a.wind({count:[34,44,38][own.layout],wide:.34,far:6.6,tall:[.1,4],depth:2.8,sway:[.35,.75,.5][own.layout],length:.32,speed:[.7,1.5],power:.75})
  // Snow in the air: short bright dashes that go with the wind.
  a.wind({name:'Flying snow',count:own.debris/3,wide:.055,far:6.4,tall:[.1,4.4],depth:3,sway:.45,length:.035,speed:[.8,1.9],power:1.4,rows:[5,4,3]})
  a.puffs({spot:[2,3,4],at:Array.from({length:12},(_,i)=>i/12),span:2.6,count:46,push:[2.6,1.4,2.1],flow:[own.direction*6,.4,0],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.34})
  a.rime([{spot:1,at:0,span:recipe.duration,radius:5.4,grow:1.4},{spot:1,at:.5,span:recipe.duration,radius:5.4,grow:1.4}],{cover:.8})
  a.lights(gusts.flatMap(at=>[{kind:'flash',spot:0,at,span:.8,radius:4.6,power:.7},{kind:'ring',spot:1,at,span:1.3,radius:5.4,power:.8},{kind:'glow',spot:1,at,span:1.5,radius:4.6,power:1.1}]))
  a.sparks([...gusts.map(at=>({mode:'burst',spot:2,at,count:own.debris*.3/n,span:1.7})),{mode:'drift',spot:1,count:own.debris*.6,span:3}],{throwOf:[11,1,2,.1],airOf:[5,4,-1,.9],stretch:4,grain:[.014,.04]})
  return a.tick
}
