import type {RenderNode} from '../../core/renderNode.js'
import * as T from 'three'
import {bindAngelWings} from '../../combat/angelWings.js'
import {sat,smooth} from '../../combat/math.js'
import {bodyAt,wingAt,wingFlight} from '../../shared/wings/index.js'

// The wings of the sword. The combat rig builds them and gives one still pose,
// wide open. From there every feather is carried by a flight in which the wings
// are masses that hang on the falling blade: they are pulled after it, slam
// down as it strikes, swing over and settle.
const spread={left:new T.Vector3(),right:new T.Vector3(),quaternion:new T.Quaternion()}
const lead=.97,trail=-.55,reach=5.7,joints=7
const rest={start:0,ready:.12,release:.82,end:2.08,angel:{lift:.37,hover:.63,launch:.82,contact:1,flight:.18}}

export function swordWings(rig,colors,options){
  const wings=bindAngelWings(rig,colors,true,options)
  const fans=wings.roots.map(root=>root.children[0])
  const {uniforms}=(fans[0] as RenderNode).material,feathers=[]
  const from=new T.Vector3(),to=new T.Vector3(),flat=new T.Vector3(),wide=new T.Vector3(),up=new T.Vector3(),deep=new T.Vector3(),matrix=new T.Matrix4()
  let flight,seed,size,body=[0,0,0,0]

  // The still pose, read back feather by feather whenever the span changes.
  function pose(){
    wings.update(rest.angel.hover,rest,spread,'ultimate')
    if(size===options.wingSpan)return
    size=options.wingSpan
    const {array}=(fans[0] as RenderNode).instanceMatrix,scale=size*1.27
    for(let i=0;i<fans[0].count;i++){
      const a=array.subarray(i*16,i*16+16)
      const ends=[[a[12],a[13],a[14]],[a[12]+a[4],a[13]+a[5],a[14]+a[6]]].map(([x,y,z])=>{
        const angle=Math.atan2(y,x)
        return {x,y,z,far:Math.hypot(x,y),s:sat(Math.hypot(x,y)/reach/scale*1.27),v:sat((lead-angle)/(lead-trail))}
      })
      feathers[i]={ends,s:(fans[0] as RenderNode).instanceColor.getX(i),own:(fans[0] as RenderNode).instanceColor.getZ(i),
        wide:Math.hypot(a[0],a[1],a[2]),thick:Math.hypot(a[8],a[9],a[10])/Math.hypot(a[4],a[5],a[6]),flat:new T.Vector3(a[0],a[1],a[2]).normalize()}
    }
  }

  // Both wings at one moment: turn, sweep, stretch and load at the joints of
  // the arm (v 0) and at the tips behind them (v 1).
  const tables=[0,1].map(()=>[0,1].map(()=>[]))
  function sample(late,t){
    for(let side=0;side<2;side++)for(let i=0;i<joints*2;i++)tables[late][side][i]=wingAt(flight,side?1:-1,(i%joints+1)/joints,i<joints?0:1,t)
  }
  const at=[0,0,0,0]
  function read(side,s,v,late){
    const x=Math.min(joints-1,Math.max(0,s*joints-1)),i=Math.min(joints-2,Math.floor(x)),u=x-i
    for(let k=0;k<4;k++){
      at[k]=0
      for(let l=0;l<2;l++){
        const row=tables[l][side],arm=row[i][k]*(1-u)+row[i+1][k]*u,tip=row[joints+i][k]*(1-u)+row[joints+i+1][k]*u
        at[k]+=(arm*(1-v)+tip*v)*(l?late:1-late)
      }
    }
    return at
  }
  function carry(out,p,side,late){
    const [turn,sweep,stretch,load]=read(side,p.s,p.v,late),c=Math.cos(turn)*(1+stretch),s=Math.sin(turn)*(1+stretch)
    out.set(p.x*c-p.y*s,p.x*s+p.y*c,p.z+sweep*p.far)
    return load
  }

  // The body it hangs on: height, lean and tilt of the blade, in the same time.
  function follow(cast){
    if(seed!==cast.seed){
      seed=cast.seed
      flight=wingFlight({name:'angel',seed,seconds:cast.duration,opens:.03,hits:[cast.impact],leaves:cast.impact+1,size:1.5,lead,trail,fold:-1.15,swing:.86,loose:.55,low:-.3,high:1.5})
    }
    return body=bodyAt(flight,cast.age)
  }

  function update(cast,fade){
    pose()
    const t=cast.age,open=t/.42
    const seen=open>0&&fade>.001
    sample(0,t);sample(1,t-.05)
    let bend=0
    for(let side=0;side<2;side++){
      wings.roots[side].visible=seen
      if(!seen)continue
      for(let i=0;i<feathers.length;i++){
        const f=feathers[i],grown=smooth((open-.5*f.s)/.5)*smooth(fade*1.4-.4*f.own),late=.25+.75*f.own
        carry(from,f.ends[0],side,late)
        const load=carry(to,f.ends[1],side,late)
        // Hard air makes the ends of the feathers tremble.
        to.z+=.09*load*Math.sin(t*24+f.own*40)*f.ends[1].s
        up.subVectors(to,from)
        const length=Math.max(.0002,up.length())
        // The vane stays square to its quill, turned as far as the quill is.
        flat.copy(f.flat).addScaledVector(up,-f.flat.dot(up)/length/length).normalize()
        deep.crossVectors(flat,up).normalize()
        matrix.makeBasis(wide.copy(flat).multiplyScalar(f.wide*Math.max(.0001,grown)),up.multiplyScalar(Math.max(.0001,grown)),deep.multiplyScalar(length*f.thick*Math.max(.0001,grown))).setPosition(from.multiplyScalar(.35+.65*grown))
        ;(fans[side] as RenderNode).setMatrixAt(i,matrix)
        bend+=load/feathers.length/2
      }
      ;(fans[side] as RenderNode).instanceMatrix.needsUpdate=true
    }
    uniforms.uT.value=t/cast.impact
    uniforms.uBend.value=.1+.5*bend
    uniforms.uFlash.value=.5*Math.max(0,body[2])+.3*Math.sin(Math.PI*smooth((t-cast.impact)/.35))
  }
  return {roots:wings.roots,follow,update}
}
