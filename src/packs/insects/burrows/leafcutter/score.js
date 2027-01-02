import {study} from '../catalogue.js'

export const bed=1.51,bite=1.24,free=5.6,lift=6.1,end=13.4
export const leafcutter=study({
  id:5214,form:'leafcutter',short:'Leafcutter Ant · A Passenger on a Leaf',duration:end,hit:lift,
  point:[1.28,bed,1.72],colors:['#231120','#aa3915','#ffbf67'],previewAt:9.11,count:[31,48],
  name:'A leafcutter ant cuts a crescent with her serrated mandibles and braces to raise it. A smaller worker rides the swaying fragment as the carrier crosses the leaf.',
  keywords:'atta cephalotes leafcutter hymenoptera ant minim rider cutting leaf mandibles grzybiarka mrowka lisc pasazerka zuwaczki',
  echoes:[[bite,.33,[-1.28,bed,1.72],'wave'],[free,.723,[1.28,bed,1.72],'wave']],
  phases:[[0,'Bloom'],[.47,'Rise'],[bite,'Gather'],[free,'Charge'],[lift,'Impact'],[7.24,'Rise'],
    [11.96,'Gather'],[12.64,'Dissolve']]
},[
  [.79,[-3.13,5.84,5.21],[-1.64,1.94,.76],36],
  [1.73,[-1.36,6.12,4.59],[-1.03,1.78,1.09],36],
  [2.77,[-1.82,7.77,3.21],[-.65,1.89,.52],37],
  [3.91,[.48,7.54,2.95],[.34,1.92,.39],37],
  [5.24,[2.97,5.43,4.87],[1.28,1.86,.94],36],
  [5.83,[3.32,4.08,5.21],[1.36,1.84,1.27],35],
  [6.69,[4.47,3.68,6.28],[1.18,2.68,.874],40],
  [7.89,[.47,3.49,6.07],[1.35,2.91,-.091],39],
  [9.07,[-1.24,3.69,5.57],[.12,2.89,-.396],39],
  [10.79,[-3.48,3.22,5.73],[-1.56,2.79,-.39],39],
  [11.86,[-4.53,4.17,5.95],[-2.42,2.68,-.46],42],
  [12.51,[-4.2,5.71,6.08],[-2.56,2.38,-.53],44]
])
