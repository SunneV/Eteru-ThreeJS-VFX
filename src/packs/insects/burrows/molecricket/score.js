import {study} from '../catalogue.js'

export const bed=1.207,hit=6.35,end=13.6
export const bowl=.024
export const floor=(x,z)=>bed+.051*Math.cos(1.371*x)-.068*x+bowl*z*z
export const molecricket=study({
  id:5217,form:'molecricket',short:'European Mole Cricket · Under the Roots',duration:end,hit,
  point:[.697,1.56,0],colors:['#21101a','#885032','#ffc773'],previewAt:6.62,count:[97,142],
  name:'A mole cricket drives its toothed forelegs into the soil and opens a passage with each outward sweep. A heavy clod gives way under a root, which springs back after the cricket squeezes through.',
  keywords:'gryllotalpa gryllotalpa european mole cricket orthoptera digging dactyls roots tunnel turkuc podjadek lopaty korzenie korytarz',
  echoes:[[2.14,.28,[-.17,1.64,.04],'wave'],[8.32,.427,[1.46,1.43,.04],'wave']],
  phases:[[0,'Bloom'],[.43,'Rise'],[1.68,'Gather'],[4.84,'Charge'],[hit,'Impact'],[7.06,'Rise'],
    [11.61,'Gather'],[12.84,'Dissolve']]
},[
  [.86,[-1.07,4.27,5.87],[-1.98,1.79,0],37],
  [1.71,[.113,4.26,5.79],[-1.19,1.76,.217],37],
  [2.67,[.964,3.98,5.47],[-.771,1.81,.16],38],
  [4.23,[-.201,3.19,5.84],[-.48,1.64,.211],37],
  [5.39,[.03,3.54,5.63],[-.083,1.64,.273],37],
  [6.24,[.407,3.53,5.27],[.214,1.66,.196],37],
  [6.86,[1.428,3.69,5.832],[.173,1.73,.26],38],
  [7.89,[.549,3.34,5.49],[.397,1.61,.189],37],
  [9.44,[.246,3.27,5.67],[.881,1.56,.116],37],
  [10.64,[2.187,3.369,5.84],[1.271,1.53,.168],37],
  [11.53,[3.827,3.217,5.313],[1.701,1.55,.09],37],
  [12.69,[4.27,3.89,5.83],[1.862,1.51,.02],38]
])
