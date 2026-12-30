import {choreographedPack} from '../../core/choreography/catalog.js'
import {definePack} from '../../core/registry.js'
import {records} from './list.js'
import {stormRecord} from './storm/score.js'

const title='Butterflies'
const flights=choreographedPack({key:'butterflies',title,first:5092,records,
  tags:'butterflies butterfly lepidoptera moth motyle'})
// All of them at once are a kind of their own on the same shelf.
const storm=choreographedPack({key:'butterflystorm',cat:'butterflies',title,first:5108,records:[stormRecord],
  tags:'butterflies butterfly swarm motyle'})
export default definePack({key:'butterflies',label:title,search:flights.search,
  catalog:()=>[...flights.catalog(),...storm.catalog()],kinds:[...flights.kinds,...storm.kinds]})
