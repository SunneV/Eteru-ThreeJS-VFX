import {bed} from '../../shared/meadow/level.js'

export const stemHeight=bed+.57
export const bloom={
  id:5192,form:'cornflower',short:'Cornflower · Pollen on the Wind',element:'Nature',
  colors:['#130f28','#eb9321','#fff495'],
  name:'A cornflower opens its fluted petals and bows under a gust. As the stem straightens, golden pollen streams from the florets and the petal tips keep trembling.',
  keywords:'cornflower knapweed centaurea cyanus pollen blossom flower chaber blawatek kwiat pylki',
  duration:9.6,hit:4.34,point:[0,stemHeight,0],previewAt:4.92,echoes:[[1.42,.51,[0,stemHeight,0],'wave']],
  phases:[[0,'Bloom'],[1.43,'Rise'],[2.62,'Gather'],[3.41,'Charge'],[4.34,'Impact'],[5.01,'Flight'],[8.17,'Dissolve']],
  seed:{count:[11,16],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.28,mirror:1,
  overview:[[.72,4.87,6.43],[0,1.26,0],42],
  camera:[
    [0,[-1.42,3.8,6.4],[0,1.22,0],40],
    [.15,[.55,2.11,6.33],[0,1.68,0],42],
    [.31,[2.19,7.79,2.77],[0,1.87,0],41],
    [.44,[3.17,2.41,5.63],[0,1.44,0],42],
    [.527,[1.54,3.16,6.27],[.25,2.15,0],41],
    [.698,[-1.05,4.23,6.52],[.35,2.26,0],44],
    [.814,[-2.63,5.43,5.81],[0,1.36,0],40],
    [1,[-1.42,3.8,6.4],[0,1.22,0],40]
  ]
}

export const dew={
  id:5193,form:'dewleaf',short:'Serrated Leaf · A Drop of Rain',element:'Nature',
  colors:['#081b24','#4baf52','#dcffae'],
  name:'Rain gathers along the toothed edges of a leaf until a heavy drop bows its midrib. The blade springs up, throwing beads of water into a fan of spray.',
  keywords:'leaf serrated foliage rain dew droplets garden blade lisc rosa deszcz krople',
  duration:9.2,hit:4.06,point:[.54,bed,0],previewAt:4.47,echoes:[[2.14,.42,[-.39,bed,.14],'wave']],
  phases:[[0,'Bloom'],[1.19,'Rise'],[2.14,'Gather'],[3.29,'Charge'],[4.06,'Impact'],[4.52,'Flight'],[7.93,'Dissolve']],
  seed:{count:[21,36],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.26,mirror:1,
  overview:[[.32,5.41,7.31],[0,1.43,0],43],
  camera:[
    [0,[-1.54,4.7,7.69],[0,1.15,0],39],
    [.199,[.45,6.83,5.02],[0,1.49,0],42],
    [.313,[2.45,4.75,5.26],[0,1.48,0],42],
    [.439,[1.72,3.85,5.58],[.39,1.72,0],43],
    [.556,[.26,3.76,6.61],[.09,1.8,0],45],
    [.722,[-1.56,4.61,6.51],[.17,1.44,0],42],
    [1,[-1.54,4.7,7.69],[0,1.15,0],39]
  ]
}
export const records=[bloom,dew]
