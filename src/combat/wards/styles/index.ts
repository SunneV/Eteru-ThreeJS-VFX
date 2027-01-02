import {keyOfId} from '../../../catalog/collection.js'
import {createLetters} from '../runes.js'
import {stream} from '../../plan.js'
import {createSheet,outlines} from './films.js'
import {createPieces} from './pieces.js'
import {pieceSets,recipeOf} from './table.js'

const outlineIndex=name=>Math.max(0,outlines.indexOf(name))

// Every catalogue barrier is a sheet, a set of solid pieces, or both. The
// catalogue id gives it its own layout, the seed of the fight varies it.
export function createStyle(root,uniforms,entry,{seed,compact}){
  const {sheet,outline='disc',lean=0,grain=0,pieces,letters}=recipeOf(entry,keyOfId(entry.id))
  const mixed=(entry.id*7919+seed*131)>>>0,rng=stream(mixed,340)
  uniforms.seed.value=(mixed%9973)/97
  uniforms.form={value:{x:outlineIndex(outline),y:lean+(rng()-.5)*.22,z:grain,w:rng()*6.28,isVector4:true}}
  const made=[]
  if(sheet)made.push(createSheet(root,uniforms,sheet,outline))
  if(pieces)made.push(createPieces(root,uniforms,{...pieceSets[pieces.set??pieces],...pieces},{seed:mixed,compact}))
  if(letters){
    const n=letters===true?1:letters
    made.push(createLetters(root,uniforms,{seed:mixed,rings:Array.from({length:n},(_,i)=>({
      radius:.94-.20*i,count:18+Math.floor(rng()*12)-4*i,size:.07+.03*rng()-.008*i,gaps:.12+.2*rng(),speed:(i%2?-1:1)*(.15+.2*rng()),depth:.04+.05*i
    }))}))
  }
  return made
}
