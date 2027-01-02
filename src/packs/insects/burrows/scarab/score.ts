import {study} from '../catalogue.js'

export const bed=1.147,sink=4.2,summit=6.85,descent=9.35,end=13.8
export const scarab=study({
  id:5215,form:'scarab',short:'Dung Beetle · Celestial Compass',duration:end,hit:sink,
  point:[-.687,bed,0],colors:['#070c19','#196865','#ffbe65'],previewAt:7.39,count:[62,96],
  name:'A metallic dung beetle rolls a ball backwards until its weight opens a rut in the sand. The beetle climbs onto the ball, pauses to find its bearing and sets it moving again.',
  keywords:'scarabaeus kheper nigroaeneus scarab beetle dung roller sand celestial dance metallic skarabeusz zuk obrot kula piasek',
  echoes:[[2.81,.238,[.083,bed,0],'wave'],[11.53,.614,[-.67,bed,0],'wave']],
  phases:[[0,'Bloom'],[.46,'Rise'],[3.79,'Gather'],[sink,'Impact'],[4.82,'Rise'],
    [summit,'Gather'],[descent,'Charge'],[11.53,'Rise'],[13.03,'Dissolve']]
},[
  [.75,[3.81,3.54,6.17],[2.12,2.01,.01],37],
  [1.71,[4.31,4.73,5.39],[1.68,2.01,.01],36],
  [3.11,[2.82,3.23,5.24],[.57,2.01,0],36],
  [4.23,[1.87,2.64,5.1],[.19,1.956,.02],36],
  [4.89,[1.73,3.16,5.33],[.17,2.12,.03],37],
  [5.92,[2.82,3.87,5.13],[-.186,2.67,.02],37],
  [6.79,[2.34,5.67,5.24],[-.688,3.08,.12],38],
  [7.82,[.42,6.48,3.63],[-.688,3.25,.012],35],
  [8.82,[-2.86,5.22,5.19],[-.688,3.08,.02],37],
  [9.44,[-1.85,4.66,5.42],[-.586,3.14,.02],37],
  [10.68,[1.73,3.52,5.96],[.12,2.43,.04],38],
  [11.69,[2.36,3.15,5.5],[.01,1.99,.03],37],
  [12.93,[-.49,3.45,5.97],[-1.14,2.01,.02],37]
])
