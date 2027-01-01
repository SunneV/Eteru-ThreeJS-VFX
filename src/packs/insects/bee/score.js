import {bed as disc} from '../../../shared/meadow/level.js'

// Seconds from the opening bud. The hind tarsi are the last points of contact.
export const land=2.48,press=5.98,lift=6.48,home=11.6
export {disc}
export const honeybee={
  form:'honeybee',short:'Honeybee · Pollen Baskets',element:'Nature',
  colors:['#281022','#ffa11e','#ffef9f'],
  name:'A honeybee settles on a cornflower and combs pollen into the baskets on her hind legs. She pushes off, trailing a few grains as the stem springs back.',
  keywords:'apis mellifera honey bee worker corbicula pollen basket bee pollinator nectar cornflower pszczola miodna pylek koszyczki chaber',
  duration:home,hit:lift,point:[0,disc,0],previewAt:7.06,echoes:[[land,.58,[0,disc,0],'wave']],
  phases:[[0,'Bloom'],[.84,'Rise'],[land,'Gather'],[press,'Charge'],[lift,'Impact'],[6.92,'Flight'],[10.11,'Dissolve']],
  seed:{count:[11,16],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.28,mirror:1,
  overview:[[.5,4.27,8.35],[0,2.09,0],40],
  camera:[
    [0,[-1.2,2.93,6.45],[0,1.56,0],39],
    [.094,[-.16,4.62,8.31],[-.78,2.977,0],44],
    [.1345,[.25,4.54,8.05],[-.41,2.842,0],43],
    [.1847,[1.12,3.97,7.75],[-.28,2.77,0],42],
    [.2268,[1.52,3.72,7.09],[0,2.31,0],41],
    [.307,[1.76,3.54,6.12],[-.06,2.1,0],39],
    [.4486,[2.23,2.7,4.85],[0,1.82,0],37],
    [.5150,[1.44,2.9,6.84],[0,2.11,0],42],
    [.5562,[.68,2.82,7.26],[0,2.26,0],43],
    [.5983,[.97,3.44,7.52],[.26,3.14,.36],43],
    [.6414,[1.35,3.75,7.81],[.43,3.268,.45],45],
    [.7266,[-.78,4.21,8.07],[-.27,3.281,.57],45.5],
    [.7911,[-1.32,4.71,7.79],[-.42,3.361,.47],45.7],
    [.8566,[-1.61,3.73,7.41],[.15,3.188,.53],44],
    [.9193,[-1.14,4.24,8.52],[0,3.073,0],43],
    [1,[-1.2,2.93,6.45],[0,1.56,0],39]
  ]
}
