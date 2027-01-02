import {AdditiveBlending,Color,CustomBlending,Mesh,OneFactor,OneMinusSrcAlphaFactor,PlaneGeometry,Vector2,Vector3,Vector4} from 'three'
import {noise3,wander} from '../../core/formKit/glsl.js'
import {instancedFromOwned} from '../../core/geometry/index.js'
import {fxMaterial} from '../../core/material.js'
import {cloth} from './cloth.js'
import {burning,GOLD,isBlack,starsOf,starTone} from './countries.js'
import {strikeOf} from './arrivals.js'
import {flight} from './flight.js'
import {formationOf,toneAt} from './formation.js'
import {DYES,headPaint,headShape,pointedPaint,trailPaint,trailShape} from './glow.js'
import {orderOf,smouldering} from './signs.js'

// Leaf, wheel, suns, eagles and stars that are finer than their sparks float.
const steady=['ca','in','au','ph','mx','ar','pk','vn','eg']

// A flag of burning sparks: its fields, its stars, the frayed edge, the jet of
// the staff and the smoke of a black field in one draw, and the bending tails
// of a part of them in a second one.
const SEAM=8,GROUND=0,STAR=1,FRINGE=2,JET=3,TORN=4,SOOT=5,HEAD=6
const start=`
attribute vec4 seat;
attribute vec4 trait;
attribute vec4 own;
vec3 eyePoint(){return (inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;}
`
// The light of a colour, and how hot its heart is. Below nought: it is black.
function strong(hex){
  if(isBlack(hex))return [.060,.052,.054,-.1]
  const c=new Color(hex)
  if(Math.min(c.r,c.g,c.b)>.6)return [c.r*.98,c.g*.98,c.b*1.02,.75]
  // Blue light looks darker than yellow light of the same power.
  const power=.2126*c.r+.7152*c.g+.0722*c.b,gain=Math.min(1.7,Math.max(1.12,(.34/power)**.42))
  return [c.r*gain,c.g*gain,c.b*gain,.62]
}
// The hot heart of a colour: red burns to gold, green to lime, blue to ice.
function heartOf(hex){
  const {r,g,b}=new Color(hex),mixed=(to,k)=>new Color(hex).lerp(new Color(to),k)
  if(isBlack(hex))return new Color('#ffb060')
  if(Math.min(r,g,b)>.6)return new Color('#f6f3ff')
  return b>r&&b>g?mixed('#b8e4ff',.62):g>r?mixed('#eeffa8',.60):g>.3?mixed('#fff6c8',.70):b>.4?mixed('#ffd8f4',.5):mixed('#ffb468',.52)
}
function mesh(group,{name,geometry,rows,vertex,fragment,uniforms,order,...how}){
  const material=fxMaterial({vertex,fragment,uniforms,transparent:true,depthWrite:false,defines:{OCTAVES:2},...how}),size=new Vector2()
  // The size of a pixel at one metre from the eye, for sparks far away.
  material.onBeforeRender=(renderer,scene,camera)=>{
    const target=renderer.getRenderTarget(),height=target?target.height:renderer.getDrawingBufferSize(size).y
    uniforms.pixel.value=2/(camera.projectionMatrix.elements[5]*Math.max(1,height))
  }
  const laid=k=>[Float32Array.from(rows.flatMap(row=>row[k])),4],part=new Mesh(instancedFromOwned(geometry,rows.length,{seat:laid(0),trait:laid(1),own:laid(2)}),material)
  part.name=name
  part.frustumCulled=false
  part.renderOrder=order
  group.add(part)
}
const plane=rows=>{const g=new PlaneGeometry(rows?1:2,rows?1:2,1,rows||1);g.deleteAttribute('normal');g.deleteAttribute('uv');return g}
// Round signs keep their shape: their flags wave in long, upright folds.
const round=['ja','ko','br','tr','zh','ca','in','au','ph','mx','ar','pk','bd','vn','eg'],calmed=(code,[many,short,lean,shiver]:readonly number[])=>round.includes(code)?[many*(code==='ko'?.72:.88),short*(code==='ko'?.2:.45),lean,shiver]:[many,short,lean,shiver]

// `facing`: GLSL, how the plane of the flag stands. `many`: sparks of the
// field, `trails`: how many of them draw a bending tail. The rest are the
// numbers of the uniforms in cloth.js and flight.js. `staff`: foot and top in
// metres over the middle of the flag.
export function flagOfSparks(w,{code,facing,many,trails,rows=9,steps=8,long,tall,tempo=1,turn=.13,pole,wind=[0,-9,-9,1.4],folds=[2.55,1,1,0],when,ways,staff,heart,torn=90,beat=[0,0,0],order=6}){
  const {group,H,detail,roll}=w,room=Math.sqrt(1.5/many),wide=long/tall,tones=burning(code),plan=[],[foot,top]=staff
  const put=(kind,x,y,tone,size,{turn=roll.next(),order=0,reach=0,life=.55+.65*roll.next(),scale=1}={})=>plan.push([[x,y,tone+16*kind,size],[roll.next(),roll.next(),roll.next(),turn],[order,reach,life,scale]])
  // Many fine ones and a few large ones, one to four.
  const scale=()=>.50+1.25*roll.next()**2.6
  // Smoke first: whatever burns lies over it.
  if(smouldering(code))for(let i=0;i<detail.pick(80,46,22);i++){
    const u=roll.next(),v=roll.next();if(isBlack(tones[toneAt(code,u,v)]??'#ffffff'))put(SOOT,u,v,0,.135,{order:u,reach:.10,life:2+roll.next()*1.4,scale:.8+.6*roll.next()});else i--
  }
  const struck=ways[0]===3,field=plan.length,calm=steady.includes(code)?.003:.012
  for(const [u,v,tone,size,reach,sign] of formationOf(code,many)){
    const black=isBlack(tones[tone])
    // A dark field needs few sparks, and a sign needs even ones.
    if(black&&(!smouldering(code)||roll.next()>.42))continue
    const [at,middle]=struck?strikeOf(code,u,v):[orderOf(code,u,v,tone)]
    put(GROUND,u,v,tone,sign?size*1.22:size,{turn:struck?middle:roll.next(),order:at,reach:sign?calm:Math.min(reach,.080+.075*roll.next()),scale:sign?.80+.45*roll.next():scale()})
  }
  const last=plan.length
  const stars=starsOf(code),pointed=stars.some(s=>s[4])
  stars.forEach(([u,v,r,a,points=0],i,all)=>put(STAR,u,v,starTone(code),r,{turn:a+points*Math.PI*2,order:i/all.length}))
  // The free edges fray: fine sparks of the flag's own colours stream off.
  const rim=Math.round((2*wide+1.6)/room*.8)
  for(let i=0;i<rim;i++){
    const at=(i+roll.next())/rim*(2*wide+1.6),[u,v]=at<wide?[at/wide,1]:at<2*wide?[at/wide-1,0]:[1,(at-2*wide)/1.6],tone=Math.max(0,toneAt(code,u,v)),gold=roll.next()<.16||isBlack(tones[tone])
    put(FRINGE,u,v===1?1.004:v===0?-.004:v,gold?SEAM:tone,room*.8,{order:u,reach:(u===1?.16:.10)*(.5+roll.next()),life:.35+.45*roll.next(),scale:(gold?.45:.6)+.55*roll.next()**2})
  }
  const jet=Math.round((top-foot)/tall*detail.pick(120,70,34))
  for(let i=0;i<jet;i++)put(JET,0,0,SEAM,room*.8,{turn:i/jet,scale:.55+1.1*roll.next()**2})
  // What the wind tears off: most of it when a gust runs through the folds.
  const gusts=wind.slice(1,3).filter(t=>t>0)
  for(let i=0;i<torn;i++){
    const [u,v,tone]=plan[field+Math.floor(roll.next()*(last-field))][0],gust=gusts[i%(gusts.length||1)],late=.10*roll.next()
    const at=i%4&&gust?gust+(u*1.15+.10)/tempo+late:when[0]+when[1]*1.2+(when[2]-when[0]-when[1]*1.5)*(i+roll.next())/torn
    if(at<when[2]-.05)put(TORN,i%4?u:1-.12*(1-u)*(1-u),v,tone,room*1.1,{order:at,scale:.6+1.1*roll.next()**2})
  }
  // Two comets sew, one head draws the staff. They shower sparks behind them.
  const leading=ways[0]===2?[0,1,2]:[2]
  for(const which of leading)for(let i=0;i<=detail.pick(54,30,14)*(which<2?1:.5);i++)put(HEAD,which,0,SEAM,room,{turn:i?0:1})
  const dyes=[...Array(DYES)].map((_,i)=>i===SEAM?GOLD:tones[Math.min(i,tones.length-1)]),value=v=>({value:v}),v4=list=>value(new Vector4(...list))
  const uniforms={...w.uniforms,cloth:v4([long,tall,tempo,turn]),pole:v4([...pole,round.includes(code)?.16:.34]),wind:v4(wind),folds:v4(calmed(code,folds)),when:v4(when),ways:v4(ways),
    staff:v4([foot,top,room*tall,0]),heart:value(new Vector3(...heart)),beat:value(new Vector3(...beat)),dyes:value(dyes.map(hex=>new Vector4(...strong(hex)))),hearts:value(dyes.map(heartOf)),pixel:value(.0007)}
  const head=start+noise3+wander+H+facing+cloth(steps)+flight(ways,steady.includes(code))
  mesh(group,{name:'Sparks of the flag',geometry:plane(0),rows:plan,vertex:head+headShape,fragment:noise3+(pointed?pointedPaint:headPaint),uniforms,order:order+1,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor})
  // The largest ones draw the tails, and everything that is torn off.
  const drawn=plan.slice(field).filter(([seat])=>{const k=Math.floor(seat[2]/16);return k!==STAR&&k!==JET&&k!==HEAD}),bold=row=>row[2][3]+(row[0][2]>=16*TORN?.6:0)
  const tails=drawn.map((row,i)=>[row,bold(row)+i*1e-7]).sort((a,b)=>b[1]-a[1]).slice(0,trails).map(([row])=>row)
  for(const which of leading)for(let i=0;i<detail.pick(9,6,3);i++)
    tails.push([[which,0,SEAM+16*HEAD,room],[roll.next(),roll.next(),i?.26+.34*roll.next():.9,0],[which<2?.10+.12*roll.next():.10,i?.006+.020*roll.next():0,0,1]])
  mesh(group,{name:'Trails of the flag',geometry:plane(rows),rows:tails,vertex:head+trailShape(rows),fragment:noise3+trailPaint,uniforms,order,blending:AdditiveBlending})
  return {field:last-field,stars:stars.length}
}
