export const collection=[
  ['Kwiaty',['Chaber bławatek','cornflower']],
  ['Liście',['Liść po deszczu','dewleaf']]
]

export const pages={
  cornflower:{
    label:'Chaber',marks:['Słabszy','Według seeda','Silniejszy'],compare:'Porównaj podmuchy',
    latin:'Centaurea cyanus',mass:'Siła podmuchu',
    story:'Podmuch przygina łodygę. Gdy chaber się prostuje, ze środka unosi się złoty pyłek. Kolejny podmuch porywa trzy płatki.',
    phases:[[0,'Rozkwit'],[1.43,'Kołysanie'],[3.66,'Podmuch'],[4.34,'Odbicie'],[4.76,'Lot pyłku'],[6.15,'Kołysanie'],[7.16,'Lot płatków'],[8.83,'Opadanie']],
    motions:[['Rozkwit',0],['Podmuch',3.31],['Lot pyłku',4.26],['Opadanie',6.93]],
    moments:[['Płatki',.31],['Ugięcie',3.76],['Odbicie',4.23],['Pyłek',4.49],['Lot płatków',7.12],['Obrót płatka',8.21]]
  },
  dewleaf:{
    label:'Liść',marks:['Lżejsza','Według seeda','Cięższa'],compare:'Porównaj krople',
    latin:'Krople na blaszce liściowej',mass:'Ciężar kropli',
    story:'Dwie krople łączą się na nerwie liścia. Blaszka ugina się i wyrzuca rosę, a woda spływa do samego końca liścia.',
    phases:[[0,'Rozwinięcie'],[1.47,'Pierwsza kropla'],[2.14,'Ugięcie'],[3.35,'Ulewa'],[4.06,'Uderzenie'],[4.21,'Odprysk'],[4.73,'Spływanie'],[6.724,'Oderwanie kropli'],[7.93,'Zwijanie']],
    motions:[['Rozwinięcie',0],['Krople',1.33],['Uderzenie',3.45],['Odbicie',4.04]],
    moments:[['Zgięcie',1.98],['Deszcz',3.69],['Korona wody',4.02],['Rosa',4.25],['Spływanie',5.08],['Oderwanie',6.47]]
  }
}
