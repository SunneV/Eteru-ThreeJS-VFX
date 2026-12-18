import {defineKind,definePack} from '../../core/registry.js'
import {cueContacts,hasArrival} from '../../shared/cueContacts.js'
import {tempestCatalog} from './catalog.js'

const contacts=cueContacts({quiet:[3902,3909,3911,3917,3929,3961,3962,3963,3965,3966,3970,3974,3977,3985,3996],
  lead:(s,cues,direction,mass)=>{if(cues.some(([key])=>hasArrival(key)))direction(.43,'blast',mass*.36,.21,s.tilt||0)}})

export default definePack({key:'tempest',label:'High Sorcery',search:{collection:true,reference:['High Sorcery','Storms · Elemental Craft','storms elemental magic'],theme:['arcane',2]},catalog:tempestCatalog,
  kinds:[defineKind({kind:'tempest',search:{taxonomy:{type:'wind',role:'attack',archetype:'weather-sky'}},contacts})]})
