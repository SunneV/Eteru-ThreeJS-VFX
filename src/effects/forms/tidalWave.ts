import {accentOf,accentPlan,strikes,SOFT} from '../../core/formKit/index.js'

// An accent of the original wave: water is drawn in from all sides, the crest
// tears off as spray, and when it comes down the whole ground answers with
// splashes, foam and mist.
export const plan=seed=>accentPlan(seed,{count:[5,8],debris:[620,860]})
export default function tidalWave(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,feet=Array.from({length:n},(_,i)=>[(i/(n-1)*2-1)*3.6,.06,2+.5*Math.sin(i*2.4+own.pattern)]),crest=Array.from({length:n},(_,i)=>[(i/(n-1)*2-1)*2.4,3.1+.5*Math.sin(i*1.9+own.pattern),.2]),a=accentOf(group,recipe,{...own,roll},{spots:[[0,1.6,1],[0,.05,1.6],...feet,...crest],style:SOFT}),order=i=>[own.direction>0?i/n:1-i/n,Math.abs(i/(n-1)*2-1),(i*3%n)/n][own.layout]
  const top=a.when(.46),fallen=feet.map((_,i)=>a.when(.6+.12*order(i))),around=feet.map((_,i)=>i+2),above=crest.map((_,i)=>i+2+n)
  strikes(a,fallen.map((at,i)=>({at,spot:i+2,ground:i+2,radius:3.2})),{gather:0,bells:[[.85,3,1.9],[1.3,2.8,.7]],span:1,extra:[{kind:'ring',spot:1,at:a.when(.68),span:1.6,radius:8.4},{kind:'glow',spot:1,at:a.when(.6),span:2.2,radius:7,power:1.4},{kind:'flash',spot:0,at:top,span:.9,radius:4.4,power:.8}]})
  // Water that runs over the ground into the foot of the wave.
  a.ribbons({name:'Rush of water',count:30,wide:.5,wire:.45,rows:[34,20,12],way:`
vec3 wayOf(float v){float u=fract(life*seat.y+trait.x)*1.4-v*.4,a=trait.y*6.2832,r=mix(5.6,1.,clamp(u,0.,1.));vec3 p=vec3(cos(a)*r*1.15,.08+.1*trait.z,sin(a)*r*.8+.6);return p+vec3(-sin(a),0.,cos(a))*sin(u*5.+trait.z*9.)*.5*wild;}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*seat.y+trait.x)*1.4-v*.4;return smoothstep(0.,.15,u)*smoothstep(1.,.8,u)*smoothstep(${(-.4/cycle).toFixed(4)},.05,life)*smoothstep(${a.when(.58).toFixed(4)},${a.when(.46).toFixed(4)},life);}
`,fill:i=>[[1,roll.int(3,5),0,i+1],[roll.next(),roll.next(),roll.next(),0]]})
  // The crest that breaks: long tongues thrown over from the top.
  a.ribbons({name:'Torn crest',count:n*6,wide:.55,wire:.5,rows:[26,16,10],way:`
float went(vec4 seat,vec4 trait,float v){return past(life,seat.y)/seat.z-v*(.3+.3*trait.w);}
vec3 wayOf(float v){float u=max(0.,went(seat,trait,v));vec3 p=spot(seat.x,0.);return vec3(p.x+(trait.x-.5)*(1.6+1.8*u),max(.05,p.y+1.5*u*(.6+trait.z)-4.4*u*u),p.z+(1.2+2.6*trait.y)*u)+wander(u*2.+trait.x*20.,seat.w*7.)*wild*.25*u;}
float powerOf(vec4 seat,vec4 trait,float v){float u=went(seat,trait,v);return smoothstep(0.,.08,u)*smoothstep(1.1,.8,u);}
`,fill:i=>[[above[i%n],a.when(.2+.42*roll.next()),roll.range(.9,1.4),i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})
  a.puffs({name:'Spray',spot:above,at:[a.when(.25),a.when(.35),top,a.when(.55)],span:1.8,count:24,push:[1,.9,1.3],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.32})
  a.puffs({name:'Foam and mist',spot:around,at:fallen,span:2.4,count:n*4,push:[2.6,1.1,1.6],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.42})
  a.sparks([{mode:'burst',spot:above,at:[a.when(.15),a.when(.6)],count:own.debris*.4,span:1.4},...fallen.map((at,i)=>({mode:'burst',spot:i+2,at,count:own.debris*.6/n,span:1.4}))],{throwOf:[7.5,.8,11,.2],stretch:3.5,grain:[.018,.07]})
  return a.tick
}
tidalWave.accent=true
