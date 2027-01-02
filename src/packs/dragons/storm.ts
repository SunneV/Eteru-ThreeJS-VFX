import {AdditiveBlending,Vector3,Vector4} from 'three'
import {copiesOf,kinks,surface} from '../../core/formKit/index.js'
import {STORM,TARGET,eased,held} from './timing.js'

// Lightning: up to so many bolts at once, each with its forks. The script puts
// their ends and their age into the slots.
export const BOLTS=16
const FORKS=4,shape=(many,girth)=>kinks+`
uniform vec4 uFrom[${many}],uTo[${many}];
varying float vPower;
vec3 trunk(float v,int k){
  float span=distance(uFrom[k].xyz,uTo[k].xyz);
  return mix(uFrom[k].xyz,uTo[k].xyz,v)+kinked(v,uTo[k].w,.12*span+.3);
}
vec3 at(float v,int k){
  if(seat.y<.5)return trunk(v,k);
  // A fork leaves the trunk and dies out on its own way.
  float from=.12+.62*trait.x,id=uTo[k].w+seat.y*7.;
  vec3 a=trunk(from,k),go=uTo[k].xyz-uFrom[k].xyz;
  float l=length(go);
  vec3 b=a+(go/l+1.3*(cellular3(vec3(id,seat.y,4.))-.5))*l*(.16+.24*trait.y);
  return mix(a,b,v)+kinked(v,id,.07*l+.2);
}
vec3 surface(vec2 u){
  int k=int(seat.x);
  float age=uFrom[k].w;
  vPower=0.;
  if(age<0.)return vec3(0.,-99.,0.);
  // It grows down in a blink, stands, flickers and is gone.
  float shown=min(1.,age/.045),beat=cellular(vec3(floor(age*34.),k,3.)),lost=exp(-age*6.5);
  float v=u.y*shown;
  vPower=lost*(.7+.9*beat)*(seat.y<.5?1.:.6*(1.-u.y))*(age<.05?1.7:1.)*1.15;
  vec3 p=at(v,k),q=at(min(1.,v+.012),k),o=at(max(0.,v-.012),k),side=normalize(cross(q-o,eyePoint()-p)+1e-5);
  float wide=(seat.y<.5?1.25:.62*(1.-.6*u.y))*(.7+.3*distance(uFrom[k].xyz,uTo[k].xyz)/20.)${girth===1?'':'*'+girth.toFixed(2)};
  // Its ends are points, and what glows out gets thin: a pale broad one is a bar.
  // Never thinner than the picture can show: it would fall apart into dots.
  float thin=(.38+.62*exp(-age*8.))*(seat.y<.5?smoothstep(-.02,.05,u.y)*(1.-.70*smoothstep(.80,1.,u.y)):1.),least=min(1.,.0135*distance(eyePoint(),p)/wide);
  vPower*=min(1.,.35+.65*thin/max(thin,least));wide*=max(thin,least);
  // One that comes down on the lens would be a white wall: it fades as a whole,
  // or a piece of it would hang in the air.
  vec3 eye=eyePoint(),whole=uTo[k].xyz-uFrom[k].xyz;
  vPower*=smoothstep(${girth===1?'8.,19.':'14.,25.'},distance(eye,uFrom[k].xyz+whole*clamp(dot(eye-uFrom[k].xyz,whole)/max(.01,dot(whole,whole)),0.,1.)))*smoothstep(${girth===1?'4.,9.':'9.,16.'},distance(eye,p));
  return p+side*(u.x-.5)*wide;
}
`
const paint=`
varying float vPower;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  if(vPower<=.004)discard;
  float x=abs(h.uv.x*2.-1.),core=smoothstep(.11,.03,x),sheath=pow(max(0.,1.-x),3.4),halo=pow(max(0.,1.-x),1.6);
  vec3 col=mix(body,glow,.85)*core*2.6+body*sheath*.85+deep*halo*.32;
  return vec4(col*vPower,min(1.,(core+sheath+halo*.3)*vPower));
}
`
export function stormBolts(group,{roll,uniforms,detail,many=BOLTS,girth=1}){
  const ends={uFrom:{value:Array.from({length:many},()=>new Vector4(0,0,0,-1))},uTo:{value:Array.from({length:many},()=>new Vector4())}}
  surface(group,{name:'Lightning',columns:2,rows:detail.pick(70,44,26),flat:true,transparent:true,blending:AdditiveBlending,order:7,uniforms:{...uniforms,...ends},detail,shape:shape(many,girth),paint,
    copies:copiesOf(many*FORKS,i=>[[i%many,Math.floor(i/many),0,0],[roll.next(),roll.next(),roll.next(),0]])})
  return ends
}

// Every flash of the take: second, place of its light, strength, and the
// bolts it throws: pairs of ends, each a point or a joint of a wing.
// It strikes once and glows out with a second, weaker pulse: a hard flicker
// over the whole picture would hurt the eyes.
const flicker=age=>age<0?0:held(age/.03)*(.72*Math.exp(-age*7)+.28*Math.exp(-age*2.1)+.30*Math.exp(-(((age-.17)/.06)**2)))
export function flashes({roll,side,flight}){
  const {seen,leaves,opens,brakes,charges,spits,spent,lands,slams,roars,crouches,leaps,gone}=STORM,list=[],v=new Vector3()
  const tip=(w,j)=>t=>flight.joint(w,j,t,new Vector3()),ground=(x,z)=>()=>new Vector3(x,.05,z),near=(t,dx,dy,dz)=>flight.place(t,v).clone().add(new Vector3(dx,dy,dz))
  const add=(t,at,power,bolts=[],hold=1)=>list.push({t,at:at.toArray(),power,bolts:bolts.map(([a,b])=>({a,b,id:roll.range(0,90)})),hold})
  // The deck is never quite dark: far away it glimmers all the time.
  // No light without its bolt: from cloud to cloud, or down to the hills behind it.
  const above=(x,z)=>{const p=new Vector3(x,roll.range(40,50),z);return ()=>p},away=(x,z)=>{const p=new Vector3(x+roll.range(-9,9),roll.next()<.62?.05:roll.range(24,34),z+roll.range(-6,6));return ()=>p}
  for(let t=roll.range(0,.3);t<STORM.take;t+=roll.range(.30,.62)){const x=roll.range(-62,62),z=-roll.range(38,96);add(t,new Vector3(x,44,z),roll.range(.7,1.3),[[above(x+roll.range(-12,12),z),away(x,z)]])}
  // In the clouds they stand behind it.
  seen.forEach((t,i)=>add(t,near(t+.06,side*roll.range(-6,8),roll.range(1,5),-roll.range(14,20)),[2.2,2.8,3.6][i]))
  add(leaves+.18,near(leaves+.18,0,7,-12),3.2)
  // Every great pose stands before a light: the wings torn open, the roll, the
  // moment it hangs over the valley, the brake before the ground.
  for(const [t,dx,dy,dz,power] of [[2.62,-7,9,-18,2.6],[3.05,4,8,-20,2.2],[3.62,8,12,-20,1.7],[4.16,2,7,-18,2.3],[4.7,6,14,-26,1.6],[5.95,-3,6,-18,2.3],[6.6,-8,9,-20,1.9],[7.75,1,14,-16,2.8],[8.35,-5,16,-20,1.7],[opens+.16,2,15,-22,3.4],[brakes-.35,-2,12,-26,2.4],[charges+.1,7,12,-24,2.2]]){
    // It stands before the strike: one bolt behind it, one that branches off beside it.
    const p=near(t,dx*side,dy,dz),x=p.x+(roll.next()<.5?-1:1)*roll.range(3,9),z=p.z-roll.range(2,12)
    add(t,p,power,[[above(x+roll.range(-7,7),z-4),away(x,z)],[above(x+side*roll.range(14,26),z-12),away(x+side*roll.range(12,30),z-14)]])
  }
  // A strong stroke throws off what the wings have gathered.
  for(const t of [5.0,opens+.55])add(t,near(t,0,2,0),1.1,[0,1].flatMap(w=>[7,9].map(j=>{const end=tip(w,j)(t+.1).add(new Vector3(roll.range(-3,3),-roll.range(5,10),roll.range(-4,4)));return [tip(w,j),()=>end]})))
  const spot=(a,r)=>ground(Math.sin(a)*r,Math.cos(a)*r)
  // It breaks through the smoke of its own fire.
  add(lands-.32,new Vector3(3*side,13,-24),3.0)
  add(slams-.02,new Vector3(0,13,-5),3.4,[0,1].flatMap(w=>[7,8,9].map(j=>[tip(w,j),spot((w?1:-1)*roll.range(.5,2.3),roll.range(9,16))])))
  // While it charges the storm feeds it: strikes go into its wings.
  for(const [i,t] of [charges+.35,charges+.85,charges+1.25,charges+1.6].entries()){const w=i%2,up=new Vector3((w?1:-1)*roll.range(6,16),46,-roll.range(20,34));add(t,up.clone().setY(36),2.3+.35*i,[[()=>up.clone(),tip(w,7+roll.int(0,2))],...(i>1?[[()=>up.clone(),tip(1-w,8)]]:[])])}
  // The needle strikes: all that stands round it is hit too.
  add(spits+.066,new Vector3(TARGET[0],2.4,TARGET[2]),4.6,Array.from({length:4},(_,i)=>[()=>new Vector3(TARGET[0],.3,TARGET[2]),spot(i*1.5708+roll.range(-.5,.5),roll.range(6,12))]))
  // While it breathes the sky strikes all round the valley.
  for(let t=spits+.22,i=0;t<spent;t+=.23,i++){const x=(i%2?1:-1)*roll.range(16,46),z=-roll.range(14,60);add(t,new Vector3(x,30,z),roll.range(1.4,2.2),[[above(x+roll.range(-10,10),z-6),ground(x,z)]])}
  // The ball that goes off is full of it: it climbs out of the cloud, over it and
  // down to the ground, and up into the sky.
  for(let k=0,t=spent+.03;t<Math.min(spent+1.9,lands-.55);t+=.07+.045*k/6,k++){
    const a=roll.range(0,6.2832),e=t-spent,r=2.6+4.6*(1-Math.exp(-e*2.2)),h=2+6*(1-Math.exp(-e*1.4)),from=new Vector3(TARGET[0]+Math.cos(a)*r*.8,h+roll.range(-1,2.5),TARGET[2]+Math.sin(a)*r*.8),b=a+roll.range(.5,1.5)*(roll.next()<.5?-1:1),down=ground(TARGET[0]+Math.cos(b)*r*roll.range(1.2,2.1),TARGET[2]+Math.sin(b)*r*roll.range(1.2,2.1))
    add(t,from.clone(),2.6*Math.exp(-e*1.1),[[()=>from,k%4===3?()=>new Vector3(from.x*2.2,40,from.z*2-14):down]])
  }
  for(const [t,x] of [[spent+.5,-1],[17.35,1]])add(t,new Vector3(x*side*roll.range(18,34),46,-roll.range(50,70)),2.4,[[()=>new Vector3(x*side*26,40,-58),ground(x*side*roll.range(20,32),-52)]])
  // It roars and the storm answers: the wings draw the lightning down.
  for(let i=0;i<6;i++){
    const t=roars+.06+i*.24+roll.range(-.04,.04),w=i%2,j=7+roll.int(0,2),up=new Vector3((w?1:-1)*roll.range(8,20),44,-roll.range(6,22))
    add(t,up.clone().setY(38),3.1-.2*i,[[()=>up.clone(),tip(w,j)],[tip(w,j),spot((w?1:-1)*roll.range(.4,2.4),roll.range(11,19))],[tip(1-w,8),spot((w?-1:1)*roll.range(.4,2.4),roll.range(10,17))]])
  }
  // It gathers itself before a last light.
  add(crouches+.1,new Vector3(-6*side,15,-24),2.6)
  add(leaps+.2,new Vector3(0,6,0),1.6,[0,1].flatMap(w=>[7,9].map(j=>[tip(w,j),spot((w?1:-1)*roll.range(.6,2.2),roll.range(7,12))])))
  add(gone,near(gone,0,4,-14),3.4);add(gone+.55,near(gone+.5,6*side,6,-10),2.4)
  // All of them are one light that slides from one to the next and always dies
  // away, the youngest take the slots.
  return (T,flash,ends)=>{
    let best=0,sum=0
    flash.fill(0)
    const live=[]
    for(const f of list){
      const age=T-f.t
      if(age<-.001||age>1.6)continue
      const p=f.power*flicker(age)*(1-eased(.9,1.6,age)),w=p*p
      best=Math.max(best,p);sum+=w;f.at.forEach((v,i)=>{flash[i]+=v*w})
      if(age<.5)f.bolts.forEach(b=>live.push([age,b]))
    }
    if(sum>0)for(let i=0;i<3;i++)flash[i]/=sum
    flash[3]=best
    live.sort((a,b)=>a[0]-b[0])
    for(let i=0;i<BOLTS;i++){
      const from=ends.uFrom.value[i],to=ends.uTo.value[i],b=live[i]
      if(!b){from.set(0,0,0,-1);to.set(0,0,0,0);continue}
      const a=b[1].a(T),c=b[1].b(T)
      from.set(a.x,a.y,a.z,b[0]);to.set(c.x,c.y,c.z,b[1].id)
    }
    return best
  }
}
