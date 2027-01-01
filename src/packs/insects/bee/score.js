// Seconds from the opening bud. The hind tarsi are the last points of contact.
export const land=2.48,press=4.78,lift=5.28,home=10.4
export const disc=1.48
export const honeybee={
  form:'honeybee',short:'Honeybee · Pollen Baskets',element:'Nature',
  colors:['#281022','#ffa11e','#ffef9f'],
  name:'A honeybee settles on a cornflower and combs pollen into the baskets on her hind legs. She pushes off, trailing a few grains as the stem springs back.',
  keywords:'apis mellifera honey bee worker corbicula pollen basket bee pollinator nectar cornflower pszczola miodna pylek koszyczki chaber',
  duration:home,hit:lift,point:[0,disc,0],previewAt:5.86,echoes:[[land,.58,[0,disc,0],'wave']],
  phases:[[0,'Bloom'],[.84,'Rise'],[land,'Gather'],[press,'Charge'],[lift,'Impact'],[5.72,'Flight'],[8.91,'Dissolve']],
  seed:{count:[11,16],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.28,mirror:1,
  overview:[[.5,4.27,8.35],[0,2.09,0],40],
  camera:[
    [0,[-1.2,2.93,6.45],[0,1.56,0],39],
    [.15,[.25,4.54,8.05],[-.41,2.65,0],43],
    [.206,[1.12,3.97,7.75],[-.28,2.77,0],42],
    [.253,[1.52,3.72,7.09],[0,2.31,0],41],
    [.385,[2.23,2.7,4.85],[0,1.82,0],37],
    [.459,[1.44,2.9,6.84],[0,2.11,0],42],
    [.505,[.68,2.82,7.26],[0,2.26,0],43],
    [.552,[.97,3.44,7.52],[.26,3.14,.36],43],
    [.60,[1.35,3.75,7.28],[.37,3.16,.45],43],
    [.695,[-.78,4.16,7.37],[-.27,3.02,.57],44],
    [.767,[-1.32,4.59,7.22],[-.42,3.04,.47],43],
    [.84,[-1.61,3.73,7.13],[.15,3.03,.53],43],
    [.91,[-1.14,4.24,8.52],[0,2.87,0],43],
    [1,[-1.2,2.93,6.45],[0,1.56,0],39]
  ]
}
