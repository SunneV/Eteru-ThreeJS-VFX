import {study} from '../catalogue.js'

export const bed=1.49,lift=5.45,land=8.65,end=12.8
export const earwig=study({
  id:5211,form:'earwig',short:'European Earwig · Hinged Silk',duration:end,hit:lift,
  point:[0,bed,0],colors:['#21121d','#ab4321','#ffd693'],previewAt:4.83,count:[18,31],
  name:'A male earwig hooks the folded wings with his forceps and spreads two translucent fans. After a banking flight he lands on cork and the fans spring back under short wing cases.',
  keywords:'forficula auricularia earwig dermaptera forceps fan origami bark skorek pospolity wachlarz szczypce kora',
  echoes:[[2.34,.34,[-2.25,bed+.46,0],'wave'],[land,.64,[-.54,bed,0],'wave']],
  phases:[[0,'Bloom'],[.56,'Rise'],[2.23,'Gather'],[3.32,'Charge'],[lift,'Impact'],[5.89,'Flight'],
    [land,'Gather'],[10.31,'Rise'],[11.99,'Dissolve']]
},[
  [.79,[-1.42,4.52,6.45],[-1.08,1.88,0],37],
  [1.73,[.72,4.129,5.91],[-.37,1.83,.07],37],
  [2.41,[-2.88,4.58,4.97],[-.71,1.89,0],37],
  [3.28,[-2.15,3.97,5.21],[-.46,2.1,0],36],
  [3.78,[-1.81,5.4,5.21],[-.48,2.29,0],37],
  [4.51,[.62,7.92,3.64],[-.51,2.16,0],41],
  [5.26,[2.42,7.19,4.46],[-.42,2.18,0],41],
  [5.87,[2.19,5.56,6.87],[.28,3.17,.23],41],
  [6.68,[1.45,6.39,7.17],[.86,3.31,.48],40],
  [7.31,[-.36,6.36,7.09],[.13,3.64,.17],39],
  [7.94,[-1.83,6.14,6.39],[-1.07,3.18,-.36],40],
  [8.52,[-2.47,6.43,5.73],[-.89,2.27,.05],40],
  [9.18,[-2.84,7.32,4.69],[-.87,2.03,0],39],
  [9.96,[-2.82,4.59,5.29],[-.87,1.94,.04],37],
  [10.86,[.81,4.15,5.78],[-.39,1.89,.06],37],
  [11.77,[2.36,4.83,5.27],[.26,1.87,.05],37]
])
