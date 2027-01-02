import {accentOf,accentPlan,falls,strikes,SOFT} from '../../core/formKit/index.js'

// A blade of light as tall as a tower forms
// in the sky, hangs for a breath and drops like a guillotine. The ground is
// cut open in a line of light.
export const plan=seed=>accentPlan(seed,{count:[5,9],debris:[460,640]})
export default function swordOfHeaven(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,{lead=0,tail=0}=recipe.take??{},cycle=recipe.duration,span0=cycle-lead-tail,hit=(lead+.41*span0)/cycle,cut=own.direction*[.12,.4,-.2][own.layout]
  const fall=falls([{from:[0,1.5,0],to:[0,-.5,0],at:hit,span:.2}],{more:[[0,.04,0],[0,3.6,0],...Array.from({length:n},(_,i)=>{const x=(i/(n-1)*2-1)*4.6;return [x,.06,x*cut]})],ease:[-.35,1.35]}),a=accentOf(group,recipe,{...own,roll},{spots:fall.spots,style:SOFT}),{more}=fall,rip=Array.from({length:n},(_,i)=>hit+.2*Math.abs(i/(n-1)*2-1)/cycle)
  // The blade: two edges and a ridge that meet in the point, a guard, a grip.
  a.ribbons({name:'Blade',count:11,wide:.44,rows:[30,18,10],extra:{hit:{value:hit}},way:`
uniform float hit;
vec3 wayOf(float v){vec3 p=spot(1.,life);float k=seat.x;
  if(k<6.5){float x=(k/6.*2.-1.)*.36,h=mod(k,2.)<.5?v:1.-v;return p+vec3(x*smoothstep(0.,.22,h),3.3*h,0.);}
  if(k<8.5){float s=v*2.-1.;return p+vec3(s*.95,3.35+.2*s*s,.04*(k-7.5));}
  return p+vec3((k-9.5)*.1,3.35+.85*v,0.);}
float powerOf(vec4 seat,vec4 trait,float v){float b=past(life,hit),form=smoothstep(${a.when(0,-.42).toFixed(4)},${a.when(.1).toFixed(4)},life-.05*v);return form*1.05*smoothstep(1.05,.35,b+.4*v)*(seat.x<6.5?1.-.25*v:1.);}
`,fill:(i)=>[[i,0,0,i+1],[roll.next(),roll.next(),roll.next(),0]]})
  strikes(a,[{at:hit,ground:2,radius:7,power:1.3},{at:hit+.18/cycle,ground:2,radius:8.6,power:.7}],{gather:0,bells:[[.3,5.2,3.4],[1.5,4.2,.3]],span:1,shell:.6,extra:[{kind:'gather',spot:3,at:a.when(.06),span:.75,radius:4,power:1.4},{kind:'wheel',spot:3,at:a.when(.06),span:.8,radius:3.4},...rip.flatMap((at,i)=>[{kind:'flash',spot:more+2+i,at,span:.6,radius:2,power:1.1},{kind:'glow',spot:more+2+i,at,span:1.6,radius:1.9,power:1.6}])]})
  a.risers({name:'Light out of the cut',spot:rip.map((_,i)=>more+2+i),count:n*6,wide:.42,radius:.4,height:2.8,twist:.05,length:.5,speed:[1.2,2],during:[hit,.93],power:1.1})
  fall.tails(a,{per:8,wide:.6,length:[.1,.24],loose:.25})
  // The shaft of light it comes down in.
  a.ribbons({name:'Shaft',count:16,wide:.5,wire:.2,rows:[14,9,6],way:`
vec3 wayOf(float v){float a=trait.x*6.2832+turn*life*4.,r=(.35+.75*trait.y)*(.7+.5*v);return vec3(cos(a)*r,8.-7.95*v,sin(a)*r);}
float powerOf(vec4 seat,vec4 trait,float v){float b=past(life,${hit.toFixed(4)});return smoothstep(0.,.2,life)*(b<0.?.35:1.1*exp(-2.2*b))*(.6+.5*sin(v*9.-life*cycle*9.+trait.z*9.));}
`,fill:(i,m)=>[[0,0,0,i+1],[(i+roll.next())/m,roll.next(),roll.next(),0]]})
  a.sparks([{mode:'gather',spot:3,at:a.when(.06),count:own.debris*.14,span:.75},{mode:'burst',spot:0,at:hit,count:own.debris*.5,span:1.6},...rip.map((at,i)=>({mode:'burst',spot:more+2+i,at,count:own.debris*.36/n,span:1.4}))],{throwOf:[12,.9,6,.2],pullOf:[3.4,.7,.4,0],stretch:8})
  return a.tick
}
