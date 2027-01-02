import * as T from 'three'
import {drydock} from './drydock.js'
import {classes} from './classes.js'
import {living} from './fleets/living.js'
import {prism} from './fleets/prism.js'
import {frigate} from './caldera.js'
import {arbalest} from './foundry.js'
import {manta} from './manta.js'
import {carrier} from './carrier.js'
import {eclipse} from './eclipse.js'
import {capital} from './capital.js'
import {exhaust} from './engines.js'
import {styles} from './styles.js'
import {solar} from './fleets/solar.js'
import {forge} from './fleets/forge.js'
import {interceptor} from './shrike.js'

const builders={shrike:interceptor,caldera:frigate,arbalest,manta,...capital,...carrier,eclipse,...solar,...forge,...living,...prism}

export function buildShip(parent,key,compact,rig?){
  const group=new T.Group()
  group.name=classes[key].name
  parent.add(group)
  const {scale,style,mass,radii}=classes[key],{jet,flame}=styles[style]
  const dock=drydock(group,group.name,jet,scale,style,rig)
  const {hearths=[],decks=99,...body}=builders[key](dock,compact)
  if(body.trim){
    const {hullSize,decks:reach,cabin,hearths:fires}=body.trim
    hullSize.value.set(...radii)
    reach.value=decks*scale
    if(mass<1.3)cabin.value.w=0
    hearths.forEach((row,i)=>fires.value[i].fromArray(row).multiplyScalar(scale))
  }
  if(rig)body.rig=rig
  return {...body,group,thrust:exhaust(jet,flame)}
}
