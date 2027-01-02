import {Color} from 'three'
import {smooth,sat} from '../../combat/math.js'
import {TAU} from '../arena.js'
import {WEAPONS} from '../data.js'
import {eclipseFade} from './crown.js'

const {sin,cos,PI}=Math
const ruby=new Color(0xf181ff),ink=new Color(0x230b39),rim=new Color(0xffde91)
const purple=new Color(WEAPONS.moon_crown.accent)

function eclipse(f,c,lod){
  const {age,end,x,z,p}=c
  const t=sat((age-end)/eclipseFade)
  const flash=1-smooth(t)
  const r=p.radius*(1-(1-t)**3)
  f.ring(x,.085,z,r,.038+.029*flash,rim,flash)
  f.ring(x,.15,z,r*.89,.028,purple,flash*.82)
  const n=6+3*lod
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    const h=(i%2?.63:1.55)*sin(t*PI)
    const X=x+cos(a)*r,Z=z+sin(a)*r
    f.gem(X,h+.16,Z,.062,.27*flash,.078,i%2?purple:rim,flash,cos(a)*t,a,sin(a)*t)
    f.line(x,.22,z,X,.17+h*.73,Z,.016,ruby,flash*.77)
  }
  f.fog(x,.46,z,.89+r,1.58*flash,.89+r,purple,flash)
  f.line(x,.06,z,x,3.8*flash,z,.145*flash,rim,flash)
}

function diadem(f,x,y,z,radius,spin,strength,n,spent,scale,lod,pull=0,t=0){
  f.ring(x,y,z,radius,.024,rim,strength)
  f.ring(x,y-.112,z,radius*.987,.012,purple,strength)
  for(let i=0;i<n;i++){
    const a=spin+TAU*i/n
    const dx=cos(a),dz=sin(a)
    const outer=radius*1.12
    const h=(i%2?.4:.64)*scale
    const X=x+outer*dx,Z=z+outer*dz
    const live=i>=spent
    const value=live?strength:.19
    const color=i%2?purple:ruby
    for(let s=-1;s<=1;s+=2){
      const b=a+s*PI/n
      f.line(x+radius*cos(b),y,z+radius*sin(b),X,y+h,Z,.023,rim,value)
    }
    if(!live)continue
    f.gem(X,y+h,Z,.106*scale,.227*scale,.098*scale,color,strength,.27,a,.13)
    if(lod)f.fog(X,y+h,Z,.39*scale,.61*scale,.39*scale,color,.52*strength)
    if(pull&&(lod||i%2===0)){
      const d=pull*(1-((3*t+i*.38)%1)*.86)
      f.line(x+d*dx,.09,z+d*dz,x+d*.79*dx,.16,z+d*.79*dz,.022,purple,.59*strength)
    }
  }
}

// This arc belongs to the actual relay. The next carrier waits for the
// jewel to land, then charges down the lane marked during that handoff.
function procession(f,c,lod){
  const u=smooth(c.time/c.wind)
  const {p,dx,dz,time,distance}=c
  const trail=sat((time-c.wind)*p.rush/1.53)
  const air=sin(u*PI)
  const x=c.x+((c.fromX??c.x)-c.x)*(1-u)
  const z=c.z+((c.fromZ??c.z)-c.z)*(1-u)
  const y=1.94+.28*(1-u)+.98*air+.082*sin(c.age*8)
  const glow=.72+.28*air
  const span=c.target.radius+p.sweep
  const n=Math.max(4,p.orders*2)
  diadem(f,x,y,z,.47+.162*air,c.age*3.1,glow,n,(c.leg-1)*2,.66,lod)
  f.fog(x,y,z,.65,.82,.65,purple,.51)
  f.line(c.x,.11,c.z,x,y,z,.026,rim,.48)
  f.ring(c.x,.085,c.z,span,.022,purple,.51)
  f.ring(c.x,.09,c.z,span,.029,rim,.79,0,0,0,-.8,TAU*(1-time/c.duration))
  if(time<c.wind){
    for(let i=0;i*.57<distance;i++){
      const s=i*.57,d=Math.min(distance,s+.32)
      f.line(c.x+dx*s,.095,c.z+dz*s,c.x+dx*d,.095,c.z+dz*d,.025,i%2?rim:ruby,.82)
    }
    const bx=c.x+dx*distance,bz=c.z+dz*distance
    for(const side of [-.32,.32]){
      f.line(bx-dx*.38+dz*side,.092,bz-dz*.38-dx*side,bx,.092,bz,.04,rim,.91)
    }
  }else{
    for(let i=0;i<2+lod*2;i++){
      const sign=i%2?1:-1
      const w=sign*span*(.57+.181*(i%3))
      const ax=c.x+dz*w,az=c.z-dx*w
      const h=.29+i*.173
      const length=(1.61+.62*sin(i*7+time*11))*trail
      f.line(ax,h,az,ax-dx*length,h*.57,az-dz*length,.041,i<2?rim:ruby,.85)
    }
  }
}

// The number of lit points counts down to the collapse. A separate
// floor circumference stays at the true pull and impact radius.
export function crownFx(f,c,lod){
  if(c.marching)return procession(f,c,lod)
  const {x,z,age,end,p,spent}=c
  if(spent===p.count)return eclipse(f,c,lod)
  const t=sat(age/end),rise=smooth(age/.23),drop=smooth((t-.76)/.24)
  const y=1.97+.39*rise+.16*sin(PI*t)-1.51*drop+(c.target?.isBoss?.73:0)
  const radius=(.57+.56*rise+.42*sin(t*PI))*(1-.79*drop)
  const spin=t*(1.81+1.4*t)
  const strength=.48+.45*rise
  f.ring(x,.071,z,p.radius,.012,purple,.51*rise)
  f.ring(x,.081,z,p.radius,.025,rim,.83*rise,0,0,0,-.8,TAU*t)
  diadem(f,x,y,z,radius,spin,strength,p.count,spent,1-drop,lod,p.radius,t)
  const r=.41*rise*(1-.68*drop)
  f.gem(x,y+.28,z,r,r,r,ink,.98,0,age,0,'orb')
  f.ring(x,y+.28,z,r*1.09,.028,rim,strength,.84,-.31,-.57)
  f.ring(x,y+.28,z,r*1.26,.012,ruby,.78*rise,-.67,spin,.57)
  f.fog(x,y,z,.85,1.06,.85,purple,.62*rise)
}
