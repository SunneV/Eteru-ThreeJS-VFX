import {copiesOf,motes} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {colors} from './escapement.js'

// Each train starts where its vein turns to dust. The inner rows leave
// later, giving all twelve flights enough time to reach their detents.
function source(track,rank,count){
  const s=.955-.491*rank/11,bend=.44*Math.sin(Math.PI*s)
  return [track.lower,track.side,s,(track.rib-bend)/(count-2*bend)]
}

export function fallingStars(tracks,count){
  return tracks.map((track,i)=>source(track,i,count))
}

// A scale inherits the velocity of its own wing. The outer path swings
// clear of the body before gravity takes over and carries it to the rim.
export const course=`
vec3 returnAt(float v,float slot,vec3 start,vec3 impulse,float gust){
  float arc=v*(1.-v)*4.;
  vec3 end=jewel(slot);
  float curl=uDirection*(.54+.41*gust)*arc;
  vec3 free=start+impulse*grow(v,5.);
  vec3 p=mix(free,end,v*(1.21-.21*v));
  p.xz=spun(curl)*p.xz+arc*(.069*breeze+.46*atHour(slot));
  p.y=mix(free.y,end.y,v*v)+arc*(.33+.46*gust);
  return p;
}
vec3 momentum(vec2 uv,float k,float side,float t,vec3 p){
  vec3 impulse=(p-wingAt(uv,k,side,t-.056))*2.07;
  return impulse/max(1.,length(impulse)*.81);
}
`

const flecks=`
vec4 mote(float q){
  float t=q*uDuration;
  float k=seat.x,side=seat.y;
  vec2 uv=seat.zw;
  float birth=trait.w<.38?5.4+.22*uv.x+.14*trait.z:shedAt(uv,k,side);
  float age=t-birth;
  if(age<0.||age>2.7)return vec4(0.);
  vec3 p=wingAt(uv,k,side,birth);
  vec3 impulse=momentum(uv,k,side,birth,p);
  if(trait.w>=2.){
    float slot=trait.w-2.;
    float arrive=landAt(slot)+.096*(trait.z-.31);
    float v=clamp(age/max(.26,arrive-birth),0.,1.);
    float curl=4.*v*(1.-v);
    p=returnAt(v,slot,p,impulse,trait.z);
    p+=wander(q*.81,trait.x)*curl*.24;
    float touch=t-arrive;
    p.y+=max(0.,touch*(1.83*trait.z-4.9*touch));
    p.xz+=grow(touch,13.)*unitAt(trait.z*turn)*(.19+.11*trait.x);
    float size=trait.y*(.69+.38*curl+.39*bell(touch*17.));
    return vec4(p,size*outAt(.0,.32,touch)*outAt(8.93,9.24,t));
  }
  p+=impulse*grow(age,4.2);
  vec3 wind=wander(age*.23+trait.z,trait.w*7.);
  p.xz+=wind.xz*.52*age+.19*breeze*age;
  p.x+=side*grow(age,2.5)*(.24+.78*trait.x);
  float y=p.y+age*(1.42*trait.z-2.14*age);
  if(y<.052)y=.052+.19*abs(sin(y*2.7))*exp(y*.78);
  p.y=y;
  float live=outAt(.86,2.36,age)*outAt(7.21+.53*trait.z,8.35+.73*trait.x,t);
  return vec4(p,trait.y*live*(.7+.3*sin(age*14.+trait.z*turn)));
}
`

export const stars=colors+`
vec4 speck(vec2 f,float speed){
  float r=length(f);
  float core=bell(r*3.1);
  float tines=bell(min(abs(f.y),abs(f.x))*18.)*outAt(.16,1.,r);
  vec3 c=mix(spectral(vTrait.x),uGlow,.053+core*.54);
  return vec4(c*(.89+core),outAt(.0,.91,r)+tines*.47);
}
`

export function stardust(scene,base,moving,tracks,sources){
  const {group,detail,loose,recipe}=scene
  const flakes=loose(3890,417),marks=dice(recipe.seed,521),roll=dice(recipe.seed,524)
  const thickness=detail.pick(1,1.36,1.78)
  return motes(group,{...base,name:'Stars from the wings',copies:copiesOf(flakes+loose(1170,240),i=>{
    if(i>=flakes){
      const j=(i-flakes)%12,{slot}=tracks[j]
      const [k,side,s,v]=sources[j]
      return [[k,side,s+marks.range(-.12,.036),v+marks.range(-.041,.041)],
        [slot/12,marks.range(.011,.042)*thickness,marks.next(),2+slot]]
    }
    return [[i%4>>1,i%2?1:-1,Math.sqrt(roll.next()),roll.range(.09,.92)],
      [roll.next(),roll.range(.011,.051)*thickness,roll.next(),roll.next()]]
  }),mote:moving+course+flecks,speck:stars,fit:true,stretch:1.75})
}
