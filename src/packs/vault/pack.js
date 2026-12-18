import {defineKind,definePack} from '../../core/registry.js'
import {vaultContacts} from './contacts.js'
import {vaultCatalog} from './catalog.js'

const prismMarks=[[0,'Condensation'],[1.26/5.2,'Impact'],[1.72/5.2,'Crown'],[1.9/5.2,'Dispersion'],[3.26/5.2,'Volley'],[.75,'Burst']]
const prismScoreMarks=[[0,'Condensation'],[1.26/5.2,'Contact'],[1.72/5.2,'Crown'],[1.9/5.2,'Splitting'],[3.26/5.2,'Volley'],[.75,'Blast']]

export default definePack({key:'vault',label:'Relic Vault',search:{collection:true,reference:['Relic Vault','Relics · Seals & Blades','vault seal blade'],theme:['sieges',0]},catalog:vaultCatalog,
  kinds:[defineKind({kind:'vault',marks:s=>s.markStyle==='vault-prism'?prismMarks:null,
    score:{layered:true,marks:s=>s.markStyle==='vault-prism'?prismScoreMarks:null,direct:(s,i,key)=>s.note?.[key]},
    search:{taxonomy:{type:'seal',role:'support',archetype:'rune-seal'},classify:e=>e.influence==='Blade Arsenal'?{type:'slash',role:'attack',archetype:'slash-blade'}:null},
    contacts:vaultContacts})]})
