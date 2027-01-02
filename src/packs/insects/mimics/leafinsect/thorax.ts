import {model} from '../../model.js'
import {foil} from './veins.js'

export function thorax(d){
  const m=model(d)
  m.hull(0,[[-.081,0,.151,.093,.083],[.062,0,.217,.119,.133],[.234,.01,.217,.109,.106],
    [.425,.026,.186,.126,.115],[.524,.027,.132,.109,.097],[.596,.011,.147,.122,.106],
    [.728,0,.141,.129,.124],[.818,0,.104,.082,.084]])
  m.hull(.2,[[.472,.093,.164,.061,.038],[.559,.112,.129,.073,.052],
    [.668,.119,.13,.062,.047],[.744,.119,.16,.069,.061],[.763,.123,.094,.069,.023]])
  m.line(.21,[[.116,.123,0],[.395,.176,0],[.594,.181,0],[.776,.16,0]],t=>.019-.013*t)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const x=.081+.282*i
      m.oval(.3,[x,-.049,s*(.151-.018*i)],[.086,.078,.073],.03,-.21*s)
    }
    for(let i=0;i<7;i++){
      const x=.216+.046*i,z=(.215-.009*i)*s
      m.line(.43,[[x,.044,z*.549],[x,.071,z*.825],[x-.025,.083,z*1.074]],t=>.033-.03*t,6)
    }
    m.line(.53,[[.725,.147,.128*s],[.613,.159,.124*s],[.466,.13,.158*s],
      [.309,.127,.164*s],[.139,.105,.17*s]],()=>.017)
  }
  m.hull(1,[[.716,.013,.081,.082,.074],[.816,.033,.162,.109,.124],[.903,.016,.192,.133,.131],
    [.963,0,.172,.122,.136],[1.019,-.041,.121,.121,.103],[1.049,-.079,.066,.074,.042]])
  m.oval(1.1,[.984,-.081,0],[.083,.07,.124],.194)
  m.oval(1.18,[.833,.128,0],[.066,.037,.103],.241)
  for(const s of [-1,1]){
    m.oval(1.2,[.934,.041,s*.148],[.087,.092,.063],-.138,.018*s)
    m.oval(1.3,[.94,.04,s*.181],[.069,.072,.054],-.13,.041*s,d.pick(29,18,9))
    m.line(1.4,[[.966,-.081,.099*s],[1.017,-.142,.064*s],
      [1.046,-.186,.028*s]],t=>.041-.032*t)
    m.line(1.5,[[.979,-.104,.126*s],[.981,-.168,.116*s],
      [1.068,-.202,.147*s],[1.086,-.191,.139*s]],t=>.011+.004*Math.cos(t*18))
    m.oval(1.6,[1.007,.036,.091*s],[.049,.039,.037])
    m.line(1.71,[[1.015,.046,.09*s],[1.093,.079,.127*s],[1.157,.102,.136*s],
      [1.22,.114,.118*s]],t=>.023-.011*t+.004*Math.cos(t*42),d.pick(43,21,9))
  }
  return m.finish()
}

export const peer=`
void pose(inout vec3 p,inout vec3 n){
  if(part>.976){
    float side=sign(p.z);
    if(part>1.64){
      float feel=smoothstep(.991,1.227,p.x);
      p.y+=.087*sin(7.*uJoints.w+2.*side+feel)*feel;
      p.z+=.061*sin(4.*uJoints.w+feel+side)*feel;
    }else if(part>1.37&&part<1.53){
      p.z+=side*.016*sin(uT*21.+side)*smoothstep(.096,.19,-p.y);
    }
    p.x-=.754;
    p.xy=spun(-uTools.z)*p.xy;
    n.xy=spun(-uTools.z)*n.xy;
    p.xz=spun(uTools.y)*p.xz;
    n.xz=spun(uTools.y)*n.xz;
    p.x+=.754;
  }
  carry(p,n);
}
`

// A flattened expansion on both sides of the femur and a small inward
// expansion on the tibia. The centre of each shaft stays on the solved bone.
export function legs(d){
  const m=model(d)
  for(let k=0;k<2;k++){
    const width=k===0?.194:.109
    const wing=foil(d.pick(53,31,16),d.pick(18,12,8),(u,v,t)=>{
      const a=Math.sin(Math.PI*u),edge=.929+.071*Math.sin(u*48+v*1.24)
      const w=width*Math.pow(a,.61)*edge
      const x=w*(v+(k===0?.227:.558)*v*v)
      const y=.046+.919*u+.124*x
      return [x,y,t*.032*a+.433*x*x+.016*v*a]
    })
    m.add(k+.14,wing)
    m.line(k,[[0,0,0],[.009,.357,0],[.002,.718,.006],[0,1,0]],
      q=>(k?.026:.038)+.019*Math.sin(q*2.99))
    m.oval(k+.08,[0,.034,0],[.071,.094,.064],.091,0,d.pick(13,9,6))
    for(const s of [-1,1]){
      for(let j=0;j<4;j++){
        if(k===1&&s<0)continue
        const a=.127+j*.173
        m.line(k+.23,[[0,a,0],[s*width*.388,a+.041,.031],[s*width*(s>0?.777:.569),a+.17,.026]],t=>.011-.009*t,6,4)
        if(k===0&&s>0)m.line(.32,[[.011,a,0],[.039,a+.046,-.032],
          [.054,a+.084,-.057]],t=>.011-.009*t,4,4)
      }
    }
  }
  for(const k of [2,3]){
    m.line(k,[[0,0,0],[.008,.546,-.004],[0,1,0]],q=>(k===2?.021:.014)+.005*Math.sin(q*15.3),
      d.pick(19,11,6))
    m.oval(k+.1,[0,.097,0],[.039,.137,.031],.004,0,d.pick(11,7,5))
  }
  for(const s of [-1,1]){
    m.line(3.2,[[0,.481,0],[s*.022,.784,.01],[s*.02,1.027,-.004]],
      t=>.012-.01*t,6,4)
  }
  return m.finish()
}

export const walk=`
uniform vec3 uBones[30];
uniform float uRuffle;
void pose(inout vec3 p,inout vec3 n){
  int i=int(seat.x)*5+int(part);
  vec3 start=uBones[i],arm=uBones[i+1]-start;
  vec3 y=normalize(arm);
  vec3 x=normalize(cross(y,vec3(.023,1.,.017)));
  vec3 z=cross(x,y);
  float cant=seat.y*(.15+.12*seat.w+.32*uTools.w-.17*p.y);
  float w=seat.y*seat.z*uRuffle;
  if(part<1.95){
    p.x*=w;
    n.x/=w;
    p.xz=spun(cant)*p.xz;
    n.xz=spun(cant)*n.xz;
  }
  p=start+x*p.x+arm*p.y+z*p.z;
  n=normalize(mat3(x,y/max(.037,length(arm)),z)*n);
  carry(p,n);
}
`
