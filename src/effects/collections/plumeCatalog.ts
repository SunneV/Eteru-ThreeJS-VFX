import {scaleOffsetHsl} from '../../core/color.js'

const smallPlumes=new Set([1,4,22])
const largePlumes=new Set([6,7,10,12,13,14,16,17,18,20,24])
export function plumesCatalog(){
  const groups:[string,string,string,string,number,number][]=[
    ['Foundry stack','Metal','An industrial chimney releases hot smoke and heavy flakes of soot','181a1d 5a5a58 b7b6ac',0,7],
    ['Fireplace','Fire','Wood smoke drifts above glowing embers','4c3a32 a49d97 fff1cf',0,5],
    ['Forge','Metal','Bellows stir the coals, sending sparks and brown smoke above the forge','231e1a 93633b ffce7a',0,4],
    ['Steam locomotive','Water','Steam billows from the stack in time with the pistons','38414e 939da5 eff8ff',0,6],
    ['Incense','Air','A thin trail of incense curls into translucent ribbons','535977 b3b1ce eeeaff',0,6],
    ['Smoldering ruins','Fire','The remains of a burned building give off embers and dark smoke','211b17 66574a ffc580',0,9],
    ['Forest fire','Fire','A moving fire front lifts glowing bark and acrid smoke into the air','241c18 574538 ffbd6c',0,8],
    ['Volcano','Earth','A column of volcanic dust swells over the crater and carries ash aloft','201f21 625656 c99b73',0,10],
    ['Lava fountain','Fire','A volcano spits streams of magma, cooling slag and sparks','571408 ff4c0d ffc959',1,5],
    ['Magma field','Fire','A dark crust cracks over molten lava, releasing hot droplets and smoke','36120b e03a0d ffac39',1,7],
    ['Ashfall','Air','Burned flakes swirl and settle through layers of smoky air','383436 8a8380 d3c8b7',2,9],
    ['Fumarole','Poison','Sulfurous gas creeps out of a volcanic fissure and rises over the rocks','766a36 b9ad68 e9ebb3',0,6],
    ['Valley fog','Water','Low fog flows into a hollow in layers moving at different speeds','516778 b1c4cb e9f1ef',2,10],
    ['Urban smog','Air','Coal dust hangs in the air and drifts across the street','302920 817560 d1be9f',2,8],
    ['Sandstorm','Earth','Desert sand sweeps into tongues of dust and streaks of sharp grit','8b5229 d19a60 ffe4ab',2,7],
    ['Dust devil','Air','A narrow vortex draws dry soil, loose gravel and dust up its funnel','4b3529 b98d64 efc996',0,6],
    ['Blizzard','Ice','Wind tears powder from a snow cornice and mixes it with ice crystals','7191aa c1dceb f6feff',2,8],
    ['Wall collapse','Earth','A ruined building disappears in a cloud of lime dust and falling rubble','40362e b5a48c dbcdb4',3,4.8],
    ['Volcanic eruption','Fire','A crater erupts, ejecting lava bombs, ash and hot gas','251918 d75425 ffda84',3,5.6],
    ['Ground impact','Earth','A shock wave drives dust outward and blasts rock fragments from the ground','342a21 96755a e3bf97',3,2.4],
    ['Avalanche','Ice','The leading edge of an avalanche breaks into snow, ice and frozen powder','5b728c 9db6cc f3fcff',3,4.3],
    ['Boiler rupture','Metal','A ruptured boiler ejects steam, sparks and iron filings under pressure','373937 8e9b9f e8e8d5',3,3.8],
    ['Footfall','Earth','A footstep kicks up loose grains and breaks the surface of the soil','73543b b48668 e8cba2',4,1.56],
    ['Steam jet','Water','A geyser blasts steam and water droplets above a fissure','628697 b1d1d9 f6fffa',3,3.25],
    ['Landslide','Earth','A collapsing slope sheds stones and gravel along a growing cloud of dust','352e27 8c7053 d1ba98',3,4.64]
  ]
  const profiles=[
    ['thin wisp','spiral','pulsing','twin sources','dense smoke','draft','strong updraft','squall'],
    ['small jet','spiraling jet','rhythmic spray','twin fissures','dense slag','wind drift','high jet','rolling boil'],
    ['light veil','turbulence','repeating waves','two layers','thick curtain','strong drift','updraft','gale'],
    ['low force','spin','second shock','twin origins','heavy residue','crosswind','vertical blast','full force'],
    ['dry earth','loess','clay','frozen ground','gravel','ash','dune sand','coal']
  ]
  const details=[
    'The plume moves gently and disperses quickly.',
    'The flow winds into a tight spiral.',
    'Distinct pulses separate the waves of particles.',
    'Two adjacent sources feed the cloud.',
    'A dense, slow layer lingers close to the ground.',
    'A strong crosswind carries the material sideways.',
    'A fast updraft pulls the material skyward.',
    'Strong turbulence scatters the particles over a wide area.'
  ]
  const soils=['875a32 c0986a f6daaf','a07947 d9ae75 ffe1b2','743416 bb5731 e99563','596879 95a3ad dce6ed','423a33 94897b cfc7b8','39312e 8b7970 d7c4a8','a76836 e1b170 ffe4b0','17181b 35363b 8b8b8f']
  const result=[]
  for(const [family,[label,element,desc,pal,profile,span]] of groups.entries()){
    for(let i=0;i<8;i++){
      const tag=profiles[profile][i],variant=family*8+i
      const palette=profile===4?soils[i]:pal
      const shift=[.92,.98,1.08,1.04,.81,.94,1.08,1.03][i]
      const colors=palette.split(' ').map((hex,j)=>scaleOffsetHsl('#'+hex,shift,(i-3.5)*.002*(1-j),j===1?.036:0,0))
      const mini=smallPlumes.has(family),large=largePlumes.has(family)
      const loop=family<17
      const duration=+(span*[.86,1.12,1.36,1.04,1.31,1,1.09,1.28][i]).toFixed(2)
      const name=profile===4?desc+' ('+tag+').':desc+'. '+details[i]
      result.push({id:1301+variant,cat:'smoke-eruptions',kind:'plumes',short:label+' · '+tag,name,colors,mods:[],size:1,energy:1,duration,loop,variant,element,scaleTag:mini?'small':large?'epic':'medium',inspiration:'Environment'})
    }
  }
  return result
}
