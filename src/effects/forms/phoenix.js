import {accentOf,accentPlan,strikes,FIRE} from '../formKit/index.js'

// An accent of the original bird: ash and embers are drawn together, it is
// born in an explosion, beats its wings of fire and sheds burning feathers.
export const plan=seed=>accentPlan(seed,{count:[3,5],debris:[460,640]})
export default function phoenix(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,a=accentOf(group,recipe,{...own,roll},{spots:[[0,1.2,0],[0,.04,0],[-1.7,2.6,0],[1.7,2.6,0],[0,2.4,0]],style:FIRE}),born=a.when(.02),beats=Array.from({length:n},(_,i)=>a.when(.14+.72*[i/n,(i/n)**.7,(i/n)**1.4][own.layout]))
  strikes(a,[{at:born,radius:6.2,power:1.2},{at:a.when(.82),spot:4,radius:5}],{gather:.75,bells:[[1.3,4,.5],[.7,4.2,1.8]],shell:.7,extra:beats.flatMap(at=>[{kind:'ring',spot:1,at,span:1,radius:4.8},{kind:'flash',spot:4,at,span:.5,radius:3.4,power:.8},{kind:'glow',spot:1,at,span:1,radius:4,power:1.2}])})
  a.ribbons({name:'Ash drawn in',at:born,span:.75,spread:.04,count:20,wide:.34,coil:[4.4,.8,.5,.05]})
  // Every beat throws curved sheets of fire off both wings.
  a.ribbons({name:'Wing beats',count:n*12,wide:.55,way:`
float went(vec4 seat){return past(life,seat.y)/seat.z;}
vec3 wayOf(float v){
  float b=clamp(went(seat),0.,1.),side=seat.x<2.5?-1.:1.,q=b*1.35-v*.4,s=trait.x;
  vec3 wing=vec3(side*(.4+2.4*s),1.5+2.1*s-.7*s*s,.05);
  return wing+vec3(side*(.4+1.3*trait.y)*q,(.5-1.7*q)*q*(1.+trait.z),(trait.w-.3)*1.8*q)*size+wander(q*1.5+trait.x*9.,seat.w*7.)*wild*.25*q;
}
float powerOf(vec4 seat,vec4 trait,float v){float b=went(seat);return b>1.?0.:smoothstep(0.,.08,b)*smoothstep(1.,.4,b);}
`,fill:i=>[[i%2?2:3,beats[Math.floor(i/2)%n]+roll.range(0,.01),roll.range(.7,1.1),i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})
  a.risers({spot:1,count:20,wide:.5,radius:1.1,height:4,twist:.8,during:[born,.98],power:.7})
  a.sparks([{mode:'gather',at:born,count:own.debris*.2,span:.7},{mode:'burst',at:born,count:own.debris*.3,span:1.6},...beats.flatMap(at=>[2,3].map(spot=>({mode:'burst',spot,at,count:own.debris*.4/n/2,span:1.6}))),{mode:'burst',spot:4,at:a.when(.82),count:own.debris*.1,span:1.2}],{throwOf:[9,1,3.4,.14],pullOf:[4,.7,.5,0],stretch:6})
  return a.tick
}
phoenix.accent=true
