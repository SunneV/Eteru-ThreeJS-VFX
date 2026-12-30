import {species} from '../species.js'
import {entries as north} from './families/north/list.js'
import {entries as forest} from './families/broadleaf/list.js'
import {entries as tropics} from './families/tropics/list.js'
import {entries as shrubs} from './families/shrubs/list.js'
import {entries as cliffs} from './families/cliffs/list.js'
import {entries as ancients} from './families/ancients/list.js'

// Append new records. Both the public ID and the grove variant survive a save.
export const entries=[...north,...forest,...tropics,...shrubs,...ancients,...cliffs].map((plant,i)=>({
  ...plant,variant:species.length+i
}))
