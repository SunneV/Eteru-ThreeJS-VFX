// Seeded procedural VFX grammars across effect, composition, and scene levels.
import {ELEMENTS,pickPalette} from './palettes.js'
import {BLOCK_BY_ID} from '../../src/blocks/catalog.js'

export function mulberry32(seed){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6d2b79f5)|0
    let t=Math.imul(a^(a>>>15),1|a)
    t=(t+Math.imul(t^(t>>>7),61|t))^t
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)]
const numRange=(lo,hi,rng,dec=2)=>+(lo+(hi-lo)*rng()).toFixed(dec)

// Combinator grammar families: each generates coherent, multi-block documents.
export const GRAMMARS=[
  {
    id:'gram-blade-slash',
    level:'scene',
    type:'slash',role:'attack',archetype:'slash-blade',
    elements:['Fire','Ice','Arcane','Nature','Air','Shadow'],
    nouns:['Tempest Cleave','Edge Breaker','Ember Draw','Horizon Sever','Crescent Fang'],
    build({seed,element,palette,rng,idx}){
      const weapon=pick(['sword','katana','greatsword','axe','spear'],rng)
      const clip=pick(['sword_horizontal_slash','sword_overhead_cleave','sword_rising_cut','sword_combo_3hit','sword_thrust'],rng)
      const style=pick(['knight','silhouette','mannequin'],rng)
      const radius=numRange(1.2,2.6,rng)
      const dur=numRange(2.8,4.0,rng)
      const pos={[0]:[0,0,-1.8],[1]:[-0.5,0,-1.5]}[idx%2]
      return {
        format:'eteru-vfx/1',level:'scene',
        name:'',description:'',
        palette,duration:dur,loop:false,seed,
        stage:{preset:rng()<0.65?'training-arena':'none',params:{radius:6.0}},
        actors:[
          {as:'duelist',rig:{type:style,weapon,cloak:rng()<0.75,colors:[palette[0],'#74849e',palette[1]],
            motions:[{clip:'dash_forward',at:[0,0.28],from:pos,to:[0,0,0.1]},{clip,at:[0.28,0.92],from:[0,0,0.1],to:[0,0,0.5]}]},
            position:pos,scale:1,at:[0,1]},
          {as:'slash_arc',effect:{level:'effect',palette,duration:dur*0.75,loop:false,seed:seed+11,
            render:{kind:'blk-ribbon-slash',params:{from:'duelist.weapon_base',to:'duelist.weapon_tip',trailSpan:0.18,radius,width:numRange(0.35,0.85,rng),intensity:numRange(1.2,2.2,rng)}}},
            anchor:'duelist.weapon_base..duelist.weapon_tip',position:[0,1.2,0],at:[0.28,0.92]},
          {as:'wave',effect:{level:'effect',palette,duration:1.4,loop:false,seed:seed+19,
            render:{kind:'blk-crescent-wave',params:{radius:numRange(1.2,2.4,rng),travel:numRange(4.0,8.0,rng),speed:numRange(1.4,2.8,rng),tilt:numRange(-35,35,rng)}}},
            position:[0,1.2,0.5],at:[0.44,0.86]},
          {as:'crack',effect:{level:'effect',palette,duration:1.6,loop:false,seed:seed+29,
            render:rng()<0.5?{kind:'blk-ground-crack',params:{radius:numRange(1.8,3.6,rng),branches:5+Math.floor(rng()*5)}}:{kind:'blk-ground-wave',params:{maxRadius:numRange(2.4,5.0,rng),bandWidth:0.65}}},
            position:[0,0.03,1.1],at:[0.58,0.98]}
        ],
        shots:[{as:'hero',at:[0,1],eye:[3.2,2.2,4.4],aim:[0,1.1,0.4],fov:40}]
      }
    }
  },
  {
    id:'gram-arc-beam',
    level:'composition',
    type:'beam',role:'attack',archetype:'beam-ray',
    elements:['Light','Arcane','Fire','Storm','Ice'],
    nouns:['Solar Lance','Astral Ray','Pierce Stream','Zenith Cannon','Void Piercer'],
    build({seed,palette,rng}){
      const dur=numRange(2.4,3.8,rng)
      const rad=numRange(0.16,0.55,rng)
      const helices=1+Math.floor(rng()*4)
      const len=numRange(6.5,14.0,rng)
      return {
        format:'eteru-vfx/1',level:'composition',name:'',description:'',
        palette,duration:dur,loop:false,seed,
        layers:[
          {as:'charge',at:[0,0.34],effect:{level:'effect',palette,duration:1.4,loop:false,seed:seed+3,
            render:{kind:'blk-charge-orb',params:{radius:numRange(0.5,1.2,rng),filamentCount:14+Math.floor(rng()*16),ringCount:1+Math.floor(rng()*3)}}},
            transform:{position:[0,1.5,-2.5]}},
          {as:'sigils',at:[0.06,0.65],effect:{level:'effect',palette,duration:2.0,loop:false,seed:seed+7,
            render:{kind:'blk-runic-ring',params:{radius:numRange(1.0,2.2,rng),stackCount:1+Math.floor(rng()*4),tiltX:90}}},
            transform:{position:[0,1.5,-2.1]}},
          {as:'lance',at:[0.24,0.94],effect:{level:'effect',palette,duration:dur*0.75,loop:false,seed:seed+13,
            render:{kind:'blk-beam-tube',params:{length:len,radius:rad,helixCount:helices,intensity:numRange(1.5,3.2,rng)}}},
            transform:{position:[0,1.5,-2.2]}},
          {as:'sparks',at:[0.3,0.92],effect:{level:'effect',palette,duration:1.5,loop:false,seed:seed+17,
            render:rng()<0.5?{kind:'blk-spark-burst',params:{count:40+Math.floor(rng()*80),speed:numRange(4,10,rng)}}:{kind:'blk-shockwave-ring',params:{maxRadius:numRange(2.2,5.0,rng)}}},
            transform:{position:[0,1.5,2.4]}}
        ]
      }
    }
  },
  {
    id:'gram-ward-dome',
    level:'composition',
    type:'barrier',role:'defense',archetype:'shield-barrier',
    elements:['Light','Ice','Water','Arcane','Nature'],
    nouns:['Aegis Sanctum','Prism Bastion','Runic Ward','Glacial Bulwark','Crystal Dome'],
    build({seed,palette,rng}){
      const dur=numRange(3.0,4.5,rng)
      const isWater=rng()<0.42
      const rad=numRange(1.3,2.5,rng)
      return {
        format:'eteru-vfx/1',level:'composition',name:'',description:'',
        palette,duration:dur,loop:false,seed,
        layers:[
          {as:'shield',at:[0,1],effect:{level:'effect',palette,duration:dur,loop:false,seed:seed+5,
            render:{kind:isWater?'blk-water-barrier':'blk-hex-barrier',
              params:isWater?{radius:rad,flowSpeed:numRange(0.7,2.2,rng)}:{radius:rad,hexScale:Math.round(numRange(4,12,rng)),stress:numRange(0.2,0.85,rng),breach:rng()<0.35}}},
            transform:{position:[0,1.3,0]}},
          {as:'ring',at:[0.05,0.95],effect:{level:'effect',palette,duration:dur,loop:false,seed:seed+9,
            render:{kind:'blk-runic-ring',params:{radius:rad*1.15,stackCount:1+Math.floor(rng()*2),glyphDensity:8+Math.floor(rng()*12)}}},
            transform:{position:[0,0.08,0]}},
          {as:'halo',at:[0.12,0.92],effect:{level:'effect',palette,duration:dur*0.85,loop:false,seed:seed+14,
            render:rng()<0.5?{kind:'blk-aura-halo',params:{radius:rad*0.75,height:numRange(1.8,3.2,rng)}}:{kind:'blk-ember-stream',params:{count:36,radius:rad*0.9}}},
            transform:{position:[0,0.1,0]}}
        ]
      }
    }
  },
  {
    id:'gram-elemental-burst',
    level:'composition',
    type:'explosion',role:'attack',archetype:'burst-explosion',
    elements:['Fire','Earth','Shadow','Storm','Water'],
    nouns:['Cataclysm Flare','Magma Eruption','Gale Plume','Crater Surge','Volcanic Surge'],
    build({seed,palette,rng}){
      const dur=numRange(2.2,3.6,rng)
      const rad=numRange(1.2,3.0,rng)
      return {
        format:'eteru-vfx/1',level:'composition',name:'',description:'',
        palette,duration:dur,loop:false,seed,
        layers:[
          {as:'burst',at:[0,0.5],effect:{level:'effect',palette,duration:1.3,loop:false,seed:seed+2,
            render:rng()<0.5?{kind:'blk-crater-burst',params:{radius:rad,sparkCount:32+Math.floor(rng()*48)}}:{kind:'blk-impact-flash',params:{size:rad,rays:6+Math.floor(rng()*8)}}},
            transform:{position:[0,0.3,0]}},
          {as:'debris',at:[0.08,0.88],effect:{level:'effect',palette,duration:dur*0.8,loop:false,seed:seed+8,
            render:rng()<0.5?{kind:'blk-fracture-debris',params:{count:16+Math.floor(rng()*32),blastSpeed:numRange(3,8,rng)}}:{kind:'blk-water-splash',params:{radius:rad,dropletCount:16+Math.floor(rng()*24)}}},
            transform:{position:[0,0.2,0]}},
          {as:'plume',at:[0.15,1],effect:{level:'effect',palette,duration:dur,loop:false,seed:seed+15,
            render:{kind:'blk-volume-plume',params:{radius:rad*0.8,rise:numRange(1.6,4.2,rng),puffCount:12+Math.floor(rng()*18)}}},
            transform:{position:[0,0.4,0]}}
        ]
      }
    }
  },
  {
    id:'gram-rift-singularity',
    level:'composition',
    type:'vortex',role:'movement',archetype:'vortex-gravity',
    elements:['Shadow','Arcane','Storm','Ice'],
    nouns:['Horizon Rift','Astral Gate','Void Well','Gravity Seal','Abyssal Core'],
    build({seed,palette,rng}){
      const dur=numRange(2.8,4.2,rng)
      const usePortal=rng()<0.45
      return {
        format:'eteru-vfx/1',level:'composition',name:'',description:'',
        palette,duration:dur,loop:false,seed,
        layers:[
          {as:'core',at:[0,1],effect:{level:'effect',palette,duration:dur,loop:false,seed:seed+4,
            render:{kind:usePortal?'blk-portal-gate':'blk-vortex-singularity',
              params:usePortal?{radius:numRange(1.2,2.4,rng),swirlSpeed:numRange(0.8,2.8,rng)}:{coreRadius:numRange(0.35,0.9,rng),haloRadius:numRange(1.6,3.4,rng),wispCount:24+Math.floor(rng()*48)}}},
            transform:{position:[0,1.6,0]}},
          {as:'lightning',at:[0.2,0.88],effect:{level:'effect',palette,duration:1.8,loop:false,seed:seed+12,
            render:rng()<0.5?{kind:'blk-arc-lightning',params:{branches:3+Math.floor(rng()*7),jaggedness:numRange(0.3,1.1,rng)}}:{kind:'blk-ice-ribbons',params:{ribbonCount:3+Math.floor(rng()*5),spearCount:8}}},
            transform:{position:[0,1.5,0]}}
        ]
      }
    }
  },
  {
    id:'gram-solo-block',
    level:'effect',
    type:'aura',role:'support',archetype:'aura-trail',
    elements:ELEMENTS,
    nouns:['Essence Core','Echo Matrix','Prismatic Sigil','Harmonic Shell','Pulse Relic'],
    build({seed,palette,rng}){
      const kinds=Object.keys(BLOCK_BY_ID).filter(k=>!k.endsWith('-post-cue')&&!k.endsWith('-light-pulse'))
      const kind=pick(kinds,rng)
      const meta=BLOCK_BY_ID[kind]
      const params={}
      for(const [k,spec] of Object.entries<import('../../src/core/parameterTypes.js').ParameterSpec>(meta.params||{})){
        if(spec.type==='number'&&spec.minimum!=null&&spec.maximum!=null&&k!=='tiltX'&&k!=='tiltZ'&&k!=='pitch'&&k!=='yaw'){
          params[k]=numRange(spec.minimum*0.5+spec.default*0.5,spec.maximum*0.45+spec.default*0.55,rng)
        }else if(spec.type==='integer'&&spec.minimum!=null&&spec.maximum!=null){
          params[k]=Math.round(numRange(spec.minimum,Math.min(spec.maximum,Math.max(spec.minimum,spec.default*1.5)),rng,0))
        }
      }
      return {
        format:'eteru-vfx/1',level:'effect',name:'',description:'',
        palette,duration:meta.duration??2.5,loop:false,seed,
        render:{kind,params}
      }
    }
  },
  {
    id:'gram-prismatic-bloom',
    level:'composition',
    type:'aura',role:'ambient',archetype:'aura-trail',
    elements:['Light','Air','Arcane','Ice','Shadow'],
    nouns:['Astral Weave','Prism Lotus','Einstein Halo','Crystal Crown','Helix Sanctuary'],
    build({seed,palette,rng}){
      const dur=numRange(3.2,5.0,rng)
      const coreKind=pick(['blk-aurora-weave','blk-astral-bloom','blk-solar-lensing','blk-rune-shell'],rng)
      const coreParams=coreKind==='blk-aurora-weave'?{radius:numRange(1.4,3.0,rng),height:numRange(1.4,2.4,rng),iridescence:numRange(0.6,1.6,rng)}
        :coreKind==='blk-astral-bloom'?{radius:numRange(1.4,2.8,rng),petals:6+Math.floor(rng()*7),cupDepth:numRange(0.4,1.2,rng)}
        :coreKind==='blk-solar-lensing'?{coreRadius:numRange(0.5,1.1,rng),ringRadius:numRange(1.8,3.6,rng),dopplerBoost:numRange(0.8,2.2,rng)}
        :{shape:pick(['dome','cone','torus'],rng),radius:numRange(1.2,2.4,rng),glyphScale:numRange(5,14,rng)}
      const accent=rng()<0.5?{kind:'blk-orbital-helix',params:{radius:numRange(1.0,2.2,rng),turns:numRange(1.2,3.0,rng)}}
        :{kind:'blk-crystal-vein',params:{radius:numRange(1.2,2.4,rng),spireCount:6+Math.floor(rng()*10)}}
      return {
        format:'eteru-vfx/1',level:'composition',name:'',description:'',
        palette,duration:dur,loop:false,seed,
        layers:[
          {as:'prismatic',at:[0,1],effect:{level:'effect',palette,duration:dur,loop:false,seed:seed+5,render:{kind:coreKind,params:coreParams}}},
          {as:'accent',at:[0.08,0.94],effect:{level:'effect',palette,duration:dur*0.88,loop:false,seed:seed+13,render:accent}}
        ]
      }
    }
  }
]

const PREFIXES=['Crimson','Azure','Sovereign','Obsidian','Solar','Frostbound','Twilight','Verdant','Thunder','Starforged','Abyssal','Radiant','Ember','Gilded','Phantom','Runic','Celestial','Molten','Glacial','Astral','Vortex','Crystal','Prism','Tempest']
const TIERS=['Alpha','Omega','II','III','Peak','Core','Flux','Echo','Prime','Drift']

export function buildCandidateName(grammar,element,seed,rng){
  const prefix=PREFIXES[(seed+Math.floor(rng()*PREFIXES.length))%PREFIXES.length]
  const noun=pick(grammar.nouns,rng)
  const tier=TIERS[Math.floor(seed/7+rng()*TIERS.length)%TIERS.length]
  const suf=grammar.level==='scene'?'Duel':grammar.level==='composition'?'Combo':'Node'
  return `${prefix} ${element} ${noun} ${tier} ${suf}`.replace(/\s+/g,' ').trim()
}

export function generateCandidate({seed=90001,idx=0,grammarId=null,forceElement=null,forcePalette=null}={}){
  const rng=mulberry32(seed+idx*7919)
  const pool=grammarId?GRAMMARS.filter(g=>g.id===grammarId):GRAMMARS
  const grammar=pool.length?pick(pool,rng):GRAMMARS[0]
  const element=forceElement||pick(grammar.elements,rng)
  const palette=forcePalette||pickPalette(element,rng)
  const doc=grammar.build({seed:seed+idx,element,palette,rng,idx})
  const name=buildCandidateName(grammar,element,seed+idx,rng)
  const primaryKind=doc.render?.kind||doc.layers?.[0]?.effect?.render?.kind||doc.actors?.[1]?.effect?.render?.kind||'blk-aura-halo'
  const blockMeta=BLOCK_BY_ID[primaryKind]
  doc.name=name
  doc.taxonomy={
    type:blockMeta?.type??grammar.type,
    role:blockMeta?.role??grammar.role,
    element,
    scale:doc.level==='scene'?'epic':doc.level==='composition'?'epic':'medium',
    playback:doc.loop?'loop':'once',
    collection:'Generated Grammar',
    family:`${grammar.id}:${primaryKind}:${element.toLowerCase()}`,
    tags:['generated',grammar.id,element.toLowerCase(),primaryKind,doc.level]
  }
  doc.description=`Generated ${doc.taxonomy.scale} ${element.toLowerCase()} ${doc.taxonomy.type} built from ${grammar.id} using ${primaryKind}.`
  return {doc,grammarId:grammar.id,primaryKind,element}
}
