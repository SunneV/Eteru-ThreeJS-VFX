import {accentOf,accentPlan,falls,strikes,FIRE} from '../../core/formKit/index.js'

// An accent of the original ring of blades: the circle lights up in the sky,
// fire is drawn into it, the swords come down one by one and burst, and the
// last one sets the whole ring alight.
export const plan=seed=>accentPlan(seed,{count:[8,14],debris:[420,600]})
export default function fireSwords(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=recipe.density?Math.max(3,Math.round(9*recipe.density)):9,first=recipe.duration-(recipe.take?.lead??0)-(recipe.take?.tail??0),lead=recipe.take?.lead??0
  // The blades of the original: a step of .021 turns between two of them.
  const fall=falls(Array.from({length:n},(_,i)=>{const t=i*6.28318531/n,at=.41-i*.021;return {from:[1.75*Math.cos(t),3.4-.13*i,1.75*Math.sin(t)],to:[1.75*Math.cos(t),.5,1.75*Math.sin(t)],at:(lead+at*first)/recipe.duration,span:at*first}}),{more:[[0,.04,0],[0,3.9,0],[0,.5,0]],ease:[1,0]}),{more}=fall
  const a=accentOf(group,recipe,{...own,roll},{spots:fall.spots,style:FIRE}),end=a.when(.44),start=a.when(0)
  strikes(a,fall.hits(2.2),{gather:0,bells:[[.8,1.7,1.2]],span:.6,extra:[{kind:'gather',spot:more+1,at:start,span:.55,radius:3.2,power:1.2},{kind:'wheel',spot:more+1,at:start,span:.7,radius:3.6},{kind:'flash',spot:more+1,at:start,span:.6,radius:3.8},
    ...fall.beads(a,{radius:.9,power:1}),{kind:'flash',spot:more+2,at:end,span:.7,radius:4.6,power:1.3},{kind:'ring',spot:more,at:end,span:1,radius:6},{kind:'ring',spot:more,at:a.when(.55),span:1,radius:4.4,power:.8},{kind:'glow',spot:more,at:end,span:1.7,radius:5,power:1.4}]})
  a.ribbons({name:'Drawn fire',spot:more+1,at:start,span:.55,spread:.03,count:14,wide:.3,coil:[3.4,.8,.2,.1]})
  a.risers({name:'Ring of fire',spot:Array.from({length:n},(_,i)=>i),count:n*own.count/2,wide:.5,radius:.35,height:2.6,twist:.2,during:[end-.02,1],power:1.1})
  a.sparks([{mode:'gather',spot:more+1,at:start,count:own.debris*.15,span:.5},...fall.bursts(own.debris*.5,1),{mode:'burst',spot:more+2,at:end,count:own.debris*.35,span:1.4}],{throwOf:[9.5,.8,8,.22],pullOf:[3.2,.6,.3,0],stretch:7})
  return a.tick
}
fireSwords.accent=true
