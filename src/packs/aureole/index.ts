import {aureole as baseAureole,legacyAureole as baseLegacy} from '../../shared/aureole/index.js'
import {collisionPoints,firstHit,secondHit} from './catalog.js'
const timing={collisionPoints,firstHit,secondHit}
export function legacyAureole(group,r){return baseLegacy(group,r,timing)}
export function aureole(group,r){return baseAureole(group,r,timing)}
