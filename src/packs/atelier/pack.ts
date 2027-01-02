import {defineKind,definePack} from '../../core/registry.js'
import {hint,select} from '../../core/controls.js'
import {atelierCatalog} from './catalog.js'

export default definePack({
  key:'atelier',
  label:'Atelier Arcana',
  search:{fresh:true},
  catalog:atelierCatalog,
  kinds:[
    defineKind({
      kind:'atelier',
      params:{
        variant:{type:'integer',minimum:0,maximum:3,default:0,description:'Signature Arcana study variant.'},
        weaveSpan:{type:'number',minimum:0.4,maximum:2.2,default:1,description:'Spatial radius multiplier across rings, roots, or cage.'},
        harmonicDrive:{type:'number',minimum:0.3,maximum:2.5,default:1,description:'Harmonic oscillation, pulse rate, or magnetic spike gain.'},
        contacts:{type:'array',description:'Authored physical contact cues.'}
      },
      controls:{
        measure:'field',
        lead:[
          select(
            'atelierID',
            'Study',
            (s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind==='atelier').map(e=>[e.id,ui.names(e)[0]])),
            s=>s.id
          ),
          hint((s,ui)=>ui.names(s)[1])
        ]
      },
      loopMarks:false,
      search:{
        families:['spells','elements'],
        tags:'atelier loom thread needle time astrolabe stasis mycelium spore bioluminescent ferrofluid magnetic forge',
        taxonomy:{type:'seal',role:'attack',archetype:'rune-seal'}
      },
      interface:{
        inputs:{
          weaveSpan:{type:'number',min:0.4,max:2.2,default:1,bind:['render.params.weaveSpan']},
          harmonicDrive:{type:'number',min:0.3,max:2.5,default:1,bind:['render.params.harmonicDrive']}
        },
        anchors:{origin:[0,0,0],core:[0,1.4,0],impact:[0,0.1,0]},
        events:['contact','cut','wave','blast'],
        actions:['start','stop','fade']
      }
    })
  ]
})
