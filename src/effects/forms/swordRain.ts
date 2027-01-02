import {accentOf,accentPlan,falls,strikes,SOFT} from '../../core/formKit/index.js'

// Flat circles light up in the sky one by
// one, a blade of light forms under each and shoots down, every hit flashes
// on its own, and the last and largest closes the rain.
export const plan=seed=>accentPlan(seed,{count:[17,25],debris:[620,840]})
export default function swordRain(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,{lead=0}=recipe.take??{},d=own.direction,open=.12/cycle
  // Layouts: over the whole field, a front that walks, a closing ring.
  const rows=Array.from({length:n},(_,i)=>{const last=i===n-1,t=i*2.4+own.pattern,r=.9+3.1*Math.sqrt((i+.5)/n),[x,z]=last?[0,.2]:[[Math.cos(t)*r*1.15,Math.sin(t)*r*.6],[d*((i+.5)/n*2-1)*4.4,roll.range(-1.3,1.5)],[Math.cos(i/n*6.283)*(4-2.4*i/n),Math.sin(i/n*6.283)*(2.4-1.4*i/n)]][own.layout],high=last?4.5:roll.range(3.3,4.3)
    return {from:[x-d*.8,high,z-.3],to:[x,.1,z],at:last?.82:.2+.5*i/n+roll.range(-.012,.012),span:last?.26:.2}})
  const fall=falls(rows,{more:[[0,.04,0],[0,4,-.3],...rows.map(r=>r.from)],ease:[.35,.65]}),a=accentOf(group,recipe,{...own,roll},{spots:fall.spots,style:SOFT}),{more}=fall,big=i=>i===n-1?2:1,form=rows.map((r,i)=>Math.max(.02,r.at-(i===n-1?.85:.62)/cycle)),hits=rows.map(r=>r.at)
  // Circles lie flat: three rings and a star of lines each.
  a.ribbons({name:'Circles in the sky',count:n*5,wide:.09,rows:[44,28,16],way:`
vec3 wayOf(float v){float k=seat.z,b=past(life,seat.y),o=1.-exp(-9.*max(0.,b)),r=trait.x*o*size,a=turn*(b*1.6*(k<1.5?1.:-1.));
  vec3 c=spot(seat.x,0.)+vec3(0.,.15,0.);
  if(k<2.5){float R=r*(k<.5?1.:k<1.5?.72:.4);a+=v*6.2832;return c+vec3(cos(a)*R,0.,sin(a)*R);}
  // A star drawn in one line.
  float q=v*(k<3.5?3.:5.),i=floor(q),step1=k<3.5?2.0944:2.5133;a+=(k<3.5?0.:1.);
  vec2 p=mix(vec2(cos(a+i*step1),sin(a+i*step1)),vec2(cos(a+(i+1.)*step1),sin(a+(i+1.)*step1)),q-i);
  return c+vec3(p.x,0.,p.y)*r*.72;}
float powerOf(vec4 seat,vec4 trait,float v){float b=past(life,seat.y);return b<0.||b>trait.y+.35?0.:smoothstep(0.,.1,b)*smoothstep(trait.y+.35,trait.y,b)*1.2;}
`,fill:i=>{const k=i%n;return [[more+2+k,form[k],Math.floor(i/n),0],[.82*big(k),(rows[k].at-form[k])*cycle,0,0]]}})
  // Blades: edges that meet in the point, a guard and a grip.
  a.ribbons({name:'Blades',count:n*5,wide:.1,rows:[14,10,7],way:`
vec3 wayOf(float v){
  float k=seat.x,s=seat.z,l=trait.x;vec3 p=spot(k+${n}.,life),axis1=normalize(topOf(k)-footOf(k)),x=normalize(cross(axis1,vec3(0.,0.,1.)));
  float grown=smoothstep(0.,.35,past(life,seat.y));p+=axis1*.35;
  if(s<2.5)return p+axis1*l*(1.8-2.2*v)*grown+x*(s-1.)*.13*l*smoothstep(0.,.3,1.-v);
  if(s<3.5)return p+axis1*l*1.62*grown+x*(v*2.-1.)*.38*l*grown;
  return p+axis1*l*(1.6+.42*v)*grown;}
float powerOf(vec4 seat,vec4 trait,float v){float b=past(life,seat.y),h=past(life,trait.y);return b<0.||b>trait.z?0.:smoothstep(0.,.3,b)*smoothstep(trait.z,trait.z-.4,b)*1.35;}
`,fill:i=>{const k=i%n;return [[k,form[k],Math.floor(i/n),0],[big(k),hits[k],(hits[k]-form[k])*cycle+.75,0]]}})
  strikes(a,rows.map((r,i)=>({at:r.at,spot:i,ground:i===n-1?2*n:i,radius:i===n-1?7.4:1.8,power:i===n-1?1.1:.55})),{gather:0,bells:[[1.35,1.7,.5]],span:.7,extra:[{kind:'gather',spot:more+1,at:.1,span:.7,radius:5,power:1.2},{kind:'gather',spot:more+1+n,at:hits[n-1]-.3/cycle,span:.6,radius:3.4,power:1.4},...form.map((at,i)=>({kind:'flash',spot:more+2+i,at,span:.45,radius:1.7*big(i)}))]})
  a.crown({name:'Last crown',spot:more,at:hits[n-1],span:1,bells:[[1.5,4.8,.3],[1,4.4,1.4],[.35,3.6,2.4]]})
  a.dome({spot:more,at:hits[n-1],span:.8,radius:4.6,tall:.8})
  fall.tails(a,{per:2,wide:.24,length:[.08,.2],loose:.08})
  // The thousand others: thin strokes of light that rain in the distance.
  a.ribbons({name:'Distant blades',count:80,wide:.08,rows:[6,5,4],way:`
vec3 wayOf(float v){float u=fract(life*cycle*(1.1+.5*trait.w)+trait.y);vec3 foot=vec3((trait.x*2.-1.)*7.,0.,-1.2-3.6*trait.z);return foot+vec3(-turn*.24,1.,-.06)*(max(0.,6.4*(1.-u)-.0)+1.7*v);}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*cycle*(1.1+.5*trait.w)+trait.y);return .8*smoothstep(.03,.12,life-.1*trait.y)*smoothstep(.84,.76,life+.05*trait.x)*smoothstep(0.,.12,u);}
`,fill:i=>[[0,0,0,i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})
  a.sparks([...rows.slice(0,-1).map((r,i)=>({mode:'burst',spot:i,at:r.at,count:own.debris*.55/n,span:1.2})),{mode:'burst',spot:n-1,at:hits[n-1],count:own.debris*.4,span:1.7}],{throwOf:[10.5,.8,9,.22],stretch:8,grain:[.013,.045]})
  return a.tick
}
