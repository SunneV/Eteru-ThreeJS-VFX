import {portal,orb,shield,beam,ritual,icon,wings,shock} from './magicCircles.js'
import {fractures,lightning,cuts,projectiles,trail} from './magicTrails.js'
import {growth} from './magicGrowth.js'
import {fabric,web} from './magicForms.js'

const orbShape=ctx=>ctx.recipe.heartOrb?icon(ctx,'heart'):orb(ctx)
const rite=ctx=>!ctx.mod&&ctx.recipe.wingStyle?wings(ctx):ritual(ctx)
const streak=ctx=>ctx.recipe.wingStyle==='boots'?wings(ctx):trail(ctx)
const standard={style:3,count:360},heavy={style:2,count:360}
const strike=(x,y,z,size)=>({recipe},pressure)=>{
  if(recipe.strikeAt!=null)pressure(recipe.strikeAt,x,y,z,size)
}
function slashContact({recipe},pressure){
  if(recipe.noSlashPressure)return
  pressure(.096,.05,2.21,2.11,2.78,.26)
  if(recipe.crossSlash)pressure(.26,0,2.17,2.11,2.5,.24)
  if(recipe.flurrySlash){
    pressure(.424,0,2.45,2.11,3.17,.23)
    pressure(.752,0,2.24,2.11,3.81,.26)
  }
}
function projectileContact({recipe,hash},pressure){
  if(recipe.earlyContact)pressure(.42,2.7*(recipe.take?.reach??1),1.31+Math.sin(Math.PI*.89)*(1.12+.55*hash(7)),-.26,3.43)
  if(recipe.reboundPath){
    pressure(2/3-.47,1.15,.41,-.35,2.54,.29)
    pressure(1+1/3-.47,-1.15,.41,.35,2.18,.24)
  }
}
function meteorContact({recipe,cinematic,hash,fract},pressure){
  if(recipe.ringMeteor)pressure(.326,0,.37,0,5.72,.49)
  else if(recipe.tripleMeteor){
    for(let i=0;i<3;i++)pressure(fract(.41-i*.61803),recipe.heavyTripleMeteor?hash(i)*3.9-1.95:0,.51,0,2.85,.29)
  }else if(!cinematic)pressure(.41,0,.42,0,4.51)
}
function fractureContact({recipe,shape},pressure){
  if(shape.quake||!recipe.quietCrack)pressure(.803,0,recipe.verticalCrack?2.36:.16,0,shape.quake?4.35:2.86)
}

// Bind a renderer and its authored timing and geometry once per layer.
// Contact offsets also drive the public arcane camera events.
const shapes=new Map(Object.entries({
  orb:{build:orbShape,contact:strike(0,2.35,.31,4.76)},
  eclipse:{build:orbShape,eclipse:true},
  shield:{build:shield},
  portal:{build:portal,contact:strike(0,2.26,0,4.21)},
  runes:{build:rite,runes:true},
  aura:{build:rite,cinders:standard,wingOnly:true},
  heal:{build:rite,heal:true},
  beam:{build:beam,contact:strike(0,.25,0,4.53)},
  laser:{build:beam,laser:true,contact:strike(2.8,2.5,0,3.39)},
  nova:{build:shock,shock:true,cinders:heavy},
  implosion:{build:shock,shock:true,inward:true,cinders:standard},
  bolt:{build:lightning,fixedKnots:true},
  slash:{build:cuts,contact:slashContact,slashPressure:true,cinders:standard},
  projectile:{build:projectiles,flightAnchor:true,contact:projectileContact,cinders:standard},
  meteor:{build:projectiles,fall:true,contact:meteorContact,cinders:heavy},
  trail:{build:streak,cinders:{style:3,count:165}},
  vines:{build:growth,vines:true},
  crystals:{build:growth},
  wall:{build:growth,wall:true},
  quake:{build:fractures,quake:true,fixedKnots:true,contact:fractureContact,groundCrack:true},
  crack:{build:fractures,fixedKnots:true,contact:fractureContact,groundCrack:true},
  rainbow:{build:fabric,rainbow:true},
  aurora:{build:fabric,sheets:3},
  flag:{build:fabric,flag:true},
  web:{build:web}
}))

export const magicShape=kind=>shapes.get(kind)
