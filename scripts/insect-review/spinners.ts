export const pages={
  webspinner:{
    title:'Nogoprządka',label:'Nogoprządka',latin:'Antipaluria urichi',mass:'Ciężar nogoprządki',
    focus:{label:'Przędza',at:4.29},
    story:'Spójrz na szerokie stopy przednich nóg. Samica prowadzi z nich jedwab od kory nad własny grzbiet. Kiedy dach jest gotowy, błyskawicznie cofa się pod splot.',
    phases:[[0,'Na korze'],[.76,'Pierwsze kroki'],[1.69,'Pierwsza nić'],[3.06,'Nad grzbietem'],
      [4.98,'Krzyżowanie nici'],[6.7,'Naciąg'],[7.24,'Kolejne warstwy'],[9.11,'Odwrót'],[11.7,'Pod dachem'],[12.53,'Wygaszenie']],
    motions:[['Kroki',.58],['Przędzenie',1.57],['Napinanie',6.26],['Odwrót',8.91]],
    moments:[['Czułki',.96],['Stopa',1.85],['Łuk',3.17],['Splot',4.72],['Naciąg',6.42],['Tunel',9.87]]
  },
  glowworm:{
    title:'Świecąca larwa z Nowej Zelandii',label:'Świecąca larwa',latin:'Arachnocampa luminosa',mass:'Ciężar zdobyczy',
    focus:{label:'Połów',at:5.09},
    story:'Chłodne światło na końcu odwłoka przyciąga muszkę. Jedna z nici napręża się pod jej ciężarem. Larwa chwyta jedwab żuwaczkami i w sześciu pociągnięciach podnosi zdobycz.',
    phases:[[0,'Sklepienie jaskini'],[1.31,'Światło'],[2.38,'Przylot muszki'],[4.66,'Podejście'],
      [5.55,'Chwyt'],[5.98,'Wahnięcie'],[6.73,'Podciąganie'],[11.88,'Przy żuwaczkach'],[12.86,'Wygaszenie']],
    motions:[['Wabienie',.72],['Przylot',2.32],['Uderzenie',5.04],['Podciąganie',6.58]],
    moments:[['Światło',1.04],['Krople',2.87],['Nić',5.31],['Wahadło',5.62],['Pierwszy chwyt',6.86],['Żuwaczki',10.48]]
  }
}

export const tracks={
  webspinner:[
    [0,1,0,0,0],[.96,.586,.656,.033,.071],[1.84,.591,.583,-.028,.168],
    [3.04,.593,.663,.086,.117],[4.12,.644,.578,.076,.056],[5.29,.617,.626,.08,.113],
    [6.054,.562,.632,.039,.159],[6.71,.602,.743,-.066,.194],[7.54,.668,.606,.013,.162],
    [8.78,.758,.537,.07,.07],[9.36,.786,.383,-.029,.064],[10.23,.559,.606,.016,.028],
    [11.013,.607,.567,.016,.079],[12.35,.735,-.159,.008,.018],[13.2,1,0,0,0]
  ],
  glowworm:[
    [0,1,0,0,0],[1.17,.54,-.997,.527,-.091],[1.92,.574,-.681,.503,-.071],
    [2.91,.713,.616,-.248,.367],[3.77,.483,-.237,-.771,.696],[4.36,.493,-.61,-.409,.69],
    [5.043,.527,.072,-1.28,.586],[5.49,.483,.521,-1.219,.249],[5.962,.506,.805,-1.238,.082],
    [6.54,.497,.548,-1.202,.244],[7.144,.59,.634,-.947,.314],[7.74,.673,.786,-.792,.284],
    [8.62,.663,.782,-.422,.24],[9.57,.553,.633,-.29,.314],[10.48,.446,.559,-.115,.337],
    [11.29,.344,.716,.11,.318],[11.991,.366,.77,.145,.176],[12.92,.726,.39,.296,.091],[13.7,1,0,0,0]
  ]
}
