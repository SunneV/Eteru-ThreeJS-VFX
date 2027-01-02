import {NormalBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,motes,surface} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../habitat.js'

// The first attribute identifies a landing site. Each population has a
// separate stream so reducing the spray never moves the next bank of drops.
export function droplets(s,count,salt){
  const r=dice(s.recipe.seed,salt)
  return copiesOf(count,i=>[
    [i%s.own.count,r.next(),r.next(),r.next()],
    [r.next(),r.next(),r.next(),r.next()]])
}

export function sheet(s,name,columns,rows,shape,paint,options={}){
  const {group,detail,uniforms}=s
  const mesh=surface(group,{name,detail,uniforms,columns:detail.pick(...columns),rows:detail.pick(...rows),
    shape,paint,transparent:true,...options})
  mesh.material.forceSinglePass=true
  return mesh
}

// Sharp upper highlight and a coloured return below the shadow of each bead.
export const pearl=frame+`
vec4 paint(Hit h){
  float rim=fresnel(h.normal,h.view,2.4);
  float caustic=bell((h.normal.y+.59)*7.)*(.54+.46*h.normal.x);
  float light=gloss(h.normal,h.view,64.);
  vec3 c=mix(uDeep*.77,uBody,.14+.32*keyed(h.normal)+.4*rim);
  c+=mix(uBody,uGlow,.7)*(rim+caustic)*1.12+vec3(2.6)*light;
  return vec4(c,.71+.29*rim);
}
`

export function beads(s,name,copies,pose,paint=pearl){
  const {group,detail,uniforms}=s
  const geometry=new SphereGeometry(1,detail.pick(11,8,6),detail.pick(8,6,4))
  return bodies(group,{name,detail,uniforms,geometry,copies,pose,paint,transparent:true,order:5})
}

const fleck=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),light=bell(length(f-vec2(-.3,.28))*3.);
  vec3 c=mix(uBody,uGlow,.32+.43*vTrait.w+.17*f.y)+vec3(1.7)*light;
  return vec4(c,outAt(.48,1.,r)*(.78+.18*vSeat.z));
}
`

export function spray(s,name,count,salt,mote,stretch=1.6,speck=fleck){
  const {group,detail,uniforms,loose}=s
  return motes(group,{name,detail,uniforms,fit:true,blending:NormalBlending,
    copies:droplets(s,loose(count),salt),mote,speck,stretch})
}

// The same mesh can be dormant between two reactions. Each row gives
// [mesh, from, until, resume, stop], with open ends at the take limits.
export function intervals(s,...windows){
  return t=>{
    const visible=t>0&&t<s.duration-.035
    for(let i=0;i<windows.length;i++){
      const row=windows[i]
      const first=t>=(row[1]??0)&&t<(row[2]??s.duration)
      const second=row.length>3&&t>=row[3]&&t<(row[4]??s.duration)
      row[0].visible=visible&&(first||second)
    }
  }
}
