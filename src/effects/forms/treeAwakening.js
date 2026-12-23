import {accentOf,accentPlan,strikes,SOFT} from '../../core/formKit/index.js'

// An accent of the original growth: a heart begins to beat in the wood, roots
// of light run out from it, two eyes open and the bark flies off in a storm
// of leaves.
export const plan=seed=>accentPlan(seed,{count:[5,9],debris:[480,680]})
export default function treeAwakening(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,a=accentOf(group,recipe,{...own,roll},{spots:[[0,1.35,.1],[0,.05,0],[-.24,1.95,.5],[.24,1.95,.5],[0,2.6,0]],style:SOFT})
  const beats=[.05,.17,.28,.38,.46].map(v=>a.when(v)),wake=a.when(.54)
  strikes(a,[{at:wake,radius:7,power:1.2},{at:wake+.18/cycle,spot:4,radius:6.4,power:.8}],{gather:1.2,bells:[[1.45,4.4,.3],[.35,4.2,2.6]],span:1,shell:.62,extra:[...beats.flatMap((at,i)=>[{kind:'flash',at,span:.8,radius:1.8+.35*i,power:1.1},{kind:'ring',spot:1,at,span:1.1,radius:2.2+.5*i}]),{kind:'bead',at:beats[0],span:(a.when(.9)-beats[0])*cycle,radius:1.5,power:1.5},
    ...[2,3].flatMap(spot=>[{kind:'bead',spot,at:wake-.35/cycle,span:(a.when(.86)-wake)*cycle,radius:.55,power:2.4},{kind:'flash',spot,at:wake-.35/cycle,span:.5,radius:1.3}])]})
  a.ribbons({name:'Roots of light',count:n*3,wide:.3,rows:[44,26,14],way:`
vec3 wayOf(float v){float a=(floor(trait.x*${n}.)+.5)/${n}.*6.2832+(trait.y-.5)*(.5+1.1*v),r=(.15+(2.2+2.2*trait.z)*v)*size;vec3 k=wander(v*2.6+trait.x*30.,seat.w*7.)*wild*.7*v;return vec3(cos(a)*r+k.x,.08+.4*exp(-6.*v)+.12*abs(k.y),sin(a)*r*.85+k.z);}
float powerOf(vec4 seat,vec4 trait,float v){float b=past(life,${beats[0].toFixed(4)}),on=smoothstep(v*1.6,v*1.6+.2,b),run=exp(-pow((fract(life*seat.y+trait.w)*1.5-v)/.14,2.));return on*(.45+1.1*run)*(1.-.6*v)*smoothstep(${a.when(.95).toFixed(4)},${a.when(.8).toFixed(4)},life);}
`,fill:(i,m)=>[[1,roll.int(4,7),0,i+1],[(i+.5)/m,roll.next(),roll.next(),roll.next()]]})
  a.risers({name:'Rising sap',spot:1,count:22,wide:.3,radius:.6,height:3.8,twist:1.2,length:.4,during:[.03,.9],power:.9})
  // Leaves that whirl up around it once it is awake.
  a.wind({name:'Whirl of leaves',count:14,wide:.3,far:4.6,tall:[.3,4],depth:2,sway:.8,during:[.52,.95],power:.6})
  a.puffs({spot:1,at:[wake,wake+.01],span:2.2,count:18,push:[3.8,1,1.4],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.42})
  a.sparks([...beats.map(at=>({mode:'burst',at,count:own.debris*.04,span:1.2})),{mode:'gather',at:wake,count:own.debris*.14,span:1.2},{mode:'burst',at:wake,count:own.debris*.44,span:2.2},{mode:'burst',spot:4,at:wake+.18/cycle,count:own.debris*.2,span:2.4}],{throwOf:[9.5,.95,2.6,.1],pullOf:[3.6,.9,.6,0],stretch:1.6,grain:[.02,.085]})
  return a.tick
}
treeAwakening.accent=true
