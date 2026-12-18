import {defineKind,definePack} from '../../core/registry.js'
import {vaultContacts} from './contacts.js'
import {vaultCatalog} from './catalog.js'

export default definePack({key:'vault',label:'Relic Vault',search:{collection:true,reference:['Relic Vault','Relics · Seals & Blades','vault seal blade'],theme:['sieges',0]},catalog:vaultCatalog,
  kinds:[defineKind({kind:'vault',score:{layered:true},contacts:vaultContacts})]})
