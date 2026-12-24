import {Color,Group,NoBlending,Vector4} from 'three'
import {common,lamp,wonder} from '../kit.js'
import evergreen from '../forms/evergreen.js'
import {forms} from '../forms/index.js'
import {plan as treePlan} from '../forms/evergreen.js'
import {land,mound} from '../evergreen/snowfield.js'
import {burst} from './burst.js'
import {box} from './chest.js'
import {ASH,inside,LAND,OPEN,wayInto,wonderIn} from './timing.js'

// A gift in the snow. Something in it wants out, the lid flies, the walls fall
// open, and one of the living wonders grows out of the light and plays its
// whole story over the open box. A lit Christmas tree stands behind it.
export const plan=seed=>common(seed,roll=>({inside:roll.int(0,inside.length-1),layout:roll.int(0,2),wrap:roll.int(0,4),count:roll.int(8,13),yaw:roll.range(.18,.62)*roll.sign(),
  lid:[roll.range(1.7,4.5),roll.range(2.3,3.1),roll.int(1,2)+roll.range(.03,.09)]}))
export const wonderOf=s=>wonderIn(s.inside??0,plan(s.seed).inside)

// The snow of the land lies on whatever the scene drew before it. The bodies
// of this take come after it, so they keep their colours.
function afterSnow(group,order,lift=0){
  group.traverse(o=>{
    if(!o.isMesh)return
    if(o.material.transparent){o.renderOrder+=lift;return}
    o.material.transparent=true;o.material.blending=NoBlending;o.renderOrder=order
  })
}

// The tree waits in a calm second of its story, only wind and lamps go on. The
// snow round the gift takes one before the lamps: cold, so that the light of
// the gift is warm. In a scene that has its tree the gift brings the snow alone.
export const TREE=[-2.7,0,-7.4]
const CALM=16.2,cold=t=>7.8+t*.09
function scenery(group,recipe,own){
  const place=new Group(),near=Math.min(2,(recipe.lod??0)+1),tree={...recipe,seed:recipe.seed*7+3,duration:20,colors:['#d0521a','#ffb03e','#fff2cf'],loop:false}
  const field=wonder(group,tree,treePlan(tree.seed)),kit={...field,base:{uniforms:field.uniforms,detail:field.detail}}
  mound(group,kit)
  if(recipe.scenery===0){
    const snow=(t,...wind)=>field.tick(cold(t),...wind)
    snow.dispose=()=>field.tick.dispose()
    return snow
  }
  land(group,{...kit,bare:-1})
  place.position.set(TREE[0]*own.direction,TREE[1],TREE[2])
  group.add(place)
  const update=evergreen(place,{...tree,lod:near},{alone:false})
  afterSnow(place,1.3)
  const tick=(t,...wind)=>{field.tick(cold(t),...wind);update.beyond(t);update(CALM,...wind)}
  tick.dispose=()=>{field.tick.dispose();update.dispose()}
  return tick
}

// The wonder comes out as a spark over the box and stands on the ground when
// it has its full size.
const grown=s=>s<=0?0:1-Math.exp(-2.3*s)*(1+2.3*s)
function released(group,recipe,within){
  const place=new Group(),way=wayInto(within)
  group.add(place)
  const update=forms[within.form](place,{...recipe,colors:[...within.colors],duration:within.duration,loop:false})
  afterSnow(place,1.5,8)
  const tick=(t,...wind)=>{
    const g=grown(t-OPEN),scale=.03+.97*g
    place.visible=t>OPEN
    place.scale.setScalar(scale)
    place.position.y=.62-.53*g
    update(way(t),...wind)
    const own=place.userData.light
    tick.light=place.visible&&own?{...own,position:own.position.map((x,i)=>x*scale+(i===1?place.position.y:0)),intensity:own.intensity*g}:null
  }
  tick.light=null
  tick.dispose=()=>update.dispose()
  return tick
}

export function render(group,recipe){
  const own=plan(recipe.seed),{roll,direction,layout,wrap,count,yaw,lid}=own,within=wonderOf(recipe),s=t=>t/recipe.duration
  group.scale.setScalar(recipe.spellReach??1)
  const far=lid[0]*direction
  const w=wonder(group,recipe,own,{spots:[[0,.62,0],[0,.05,0],[Math.sin(far)*lid[1],.08,Math.cos(far)*lid[1]]],
    uniforms:{yaw:{value:yaw},falls:{value:layout},lidWay:{value:new Vector4(Math.sin(far),Math.cos(far),lid[1],lid[2])}}})
  const base={uniforms:w.uniforms,detail:w.detail},dye=(hex,to,k)=>({value:new Color(hex).lerp(new Color(to),k)})
  const colors={cloth:dye(within.colors[0],within.colors[1],.10),trim:dye(within.colors[1],within.colors[2],.18),silk:dye(recipe.colors[2],recipe.colors[1],.34)}
  const kit={...w,base,colors,motif:wrap,count},snow={shade:{value:new Color('#22314e')},lit:{value:new Color('#a9bfe2')}}
  const layers=[scenery(group,recipe,own),released(group,recipe,within)]
  const gift=new Group()
  group.add(gift)
  box(gift,kit)
  burst(gift,kit)
  afterSnow(gift,1.4)
  w.puffs({name:'Snow dust',spot:[1,1,1,1,2],at:[s(LAND),s(LAND),s(OPEN+.30),s(OPEN+.32),s(OPEN+1.62)],span:1.3,count:26,push:[1.9,.45,.42],...snow,dense:.34,order:3})
  w.sparks([{mode:'gather',spot:0,at:s(OPEN-.05),count:120,span:1.0},{mode:'burst',spot:0,at:s(OPEN),count:260,span:1.8},{mode:'burst',spot:1,at:s(LAND),count:60,span:.7},{mode:'rise',spot:0,at:s(OPEN+.2),count:70,span:2.6}],
    {pullOf:[1.9,.8,.6,.35],throwOf:[7.4,.62,4.2,.18],airOf:[.42,2.6,1,.35],grain:[.007,.024],stretch:6})
  w.lights([{kind:'flash',spot:0,at:s(OPEN),span:.42,radius:2.1,power:1.1},{kind:'gather',spot:0,at:s(OPEN-.04),span:.8,radius:1.2,power:.5},{kind:'ring',spot:1,at:s(OPEN),span:.8,radius:3.4,power:.6}])
  const cues=lamp(w,[{at:.55,rise:.95,fall:.1,power:7,place:[0,.9,1.1]},{at:OPEN,rise:.05,hold:.15,fall:1.6,power:30,place:[0,1.3,.9]},{at:OPEN+1.2,rise:.8,hold:ASH-OPEN-2,fall:1,power:4,place:[0,.8,1.0]}])
  const tick=(t,...wind)=>{
    cues(t,...wind)
    for(const layer of layers)layer(t,...wind)
    const mine=group.userData.light,other=layers[1].light
    if(other&&other.intensity>(mine?.intensity??0))group.userData.light=other
  }
  tick.dispose=()=>{cues.dispose();for(const layer of layers)layer.dispose()}
  return tick
}
