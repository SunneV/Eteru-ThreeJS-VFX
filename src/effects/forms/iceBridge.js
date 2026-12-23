import {accentOf,accentPlan,FROST} from '../../core/formKit/index.js'

// An accent of the original steps: every stretch freezes with a flash, frost
// shoots out to both sides and threads of cold draw the next one.
export const plan=seed=>accentPlan(seed,{count:[8,13],debris:[320,480]})
export default function iceBridge(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,far=3.6,side=k=>own.direction*[0,.7*Math.sin(Math.PI*k),.5*Math.sin(Math.PI*2*k)][own.layout]
  // The way of the original lies across the view, from the back to the front.
  const steps=Array.from({length:n},(_,i)=>{const k=i/(n-1);return [side(k)+(k-.5)*1.2,.08,-far+2*far*k]}),at=steps.map((_,i)=>.04+.72*i/n),spots=steps.map((_,i)=>i)
  const a=accentOf(group,recipe,{...own,roll},{spots:steps,style:FROST})
  a.lights(steps.flatMap((_,i)=>[{kind:'flash',spot:i,at:at[i],span:.5,radius:2.4,power:1.2},{kind:'ring',spot:i,at:at[i],span:.8,radius:2},{kind:'glow',spot:i,at:at[i],span:1.6,radius:2,power:1.3}]))
  a.rime(steps.map((_,i)=>({spot:i,at:at[i],span:Math.min(1.9,cycle*(1.02-at[i]+.02)),radius:1.9,grow:.4})),{cover:1.5})
  a.crown({spot:spots,at,span:.6,bells:[[1.1,1.7,.9]]})
  a.ribbons({name:'Threads',count:14,wide:.3,way:`
float went(vec4 trait,float v){return life/.8*1.1-v*(.16+.18*trait.z);}
vec3 wayOf(float v){float u=clamp(went(trait,v),0.,1.),k=u*${n-1}.,i=floor(k);vec3 p=mix(spot(i,0.),spot(min(i+1.,${n-1}.),0.),k-i);float a=trait.x*6.2832+u*14.*turn;return p+vec3(cos(a)*.7,.25+.35*sin(a)+.3*trait.w,0.)*(.4+.6*v)*size;}
float powerOf(vec4 seat,vec4 trait,float v){return smoothstep(0.,.04,went(trait,v))*smoothstep(.86,.76,life)*1.2;}
`,fill:(i,m)=>[[0,0,0,i+1],[i/m,roll.next(),roll.next(),roll.next()]]})
  a.puffs({spot:spots,at,span:1.3,count:n*2,push:[1.2,.6,.7],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.3})
  a.sparks(steps.map((_,i)=>({mode:'burst',spot:i,at:at[i],count:own.debris/n,span:1})),{throwOf:[7,.9,8,.15],stretch:6,grain:[.014,.05]})
  return a.tick
}
iceBridge.accent=true
