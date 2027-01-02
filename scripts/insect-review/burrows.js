export const pages={
  earwig:{
    title:'Skorek pospolity',label:'Skorek',latin:'Forficula auricularia',mass:'Ciężar skorka',
    focus:{label:'Wachlarze',at:2.84},
    story:'Skorek podwija odwłok i zaczepia szczypcami o skrzydła. Dwa wachlarze prostują się tuż przed lotem. Po lądowaniu na korze sprężyste żyłki składają błony pod krótkimi pokrywami.',
    phases:[[0,'Na korze'],[.56,'Chodzenie'],[2.22,'Szczypce'],[2.74,'Otwarcie pokryw'],
      [3.35,'Podważenie skrzydeł'],[4.13,'Rozpinanie wachlarzy'],[5.45,'Wybicie'],[6.28,'Nawrót'],
      [8.65,'Lądowanie'],[8.94,'Składanie'],[10.29,'Marsz'],[11.95,'Odejście']],
    motions:[['Start',4.72],['Lądowanie',8.12],['Lot',5.49],['Chodzenie',.67]],
    moments:[['Szczypce',2.13],['Pokrywy',2.71],['Chwyt skrzydła',3.13],['Wachlarze',4.02],['Skręt',6.32],['Fałdy',8.84]]
  },
  leafcutter:{
    title:'Mrówka grzybiarka',label:'Grzybiarka',latin:'Atta cephalotes',mass:'Ciężar liścia',
    focus:{label:'Żagiel',at:5.22},
    story:'Grzybiarka wbija jedną żuwaczkę w brzeg liścia i drugą wycina łuk. Kiedy unosi odcięty płat, mniejsza robotnica chwyta się jego powierzchni i jedzie z nią w stronę ogonka.',
    phases:[[0,'Na blaszce liścia'],[.47,'Podejście'],[1.24,'Pierwsze nacięcie'],[2.12,'Cięcie po łuku'],
      [5.6,'Ostatnie włókno'],[6.1,'Dźwignięcie'],[6.74,'Obrót'],[7.94,'Marsz z liściem'],
      [10.41,'Kołysanie liścia'],[12.64,'Odejście']],
    motions:[['Cięcie',1.04],['Podnoszenie',5.31],['Obrót',6.42],['Marsz',7.83]],
    moments:[['Żuwaczki',.91],['Łuk cięcia',2.45],['Ostatnie włókno',5.22],
      ['Żagiel',5.94],['Pasażerka',8.49],['Kołysanie',10.64]]
  },
  scarab:{
    title:'Skarabeusz metaliczny',label:'Skarabeusz',latin:'Scarabaeus nigroaeneus',mass:'Ciężar kuli',
    focus:{label:'Obrót',at:6.68},
    story:'Skarabeusz cofa się, przetaczając kulę czterema odnóżami. Kiedy kula grzęźnie w piasku, chrząszcz wspina się na szczyt i obraca z krótkimi przystankami. Potem schodzi i znów rusza wstecz.',
    phases:[[0,'Na piasku'],[.46,'Toczenie'],[3.79,'Zatrzymanie'],[4.2,'Zapadnięcie'],
      [4.71,'Wspinaczka'],[6.85,'Na szczycie'],[6.93,'Obrót orientacyjny'],[9.35,'Zejście'],
      [11.45,'Wyjście z koleiny'],[13.03,'Odejście']],
    motions:[['Toczenie',.61],['Wspinaczka',4.38],['Obrót',6.82],['Zejście',9.21]],
    moments:[['Przednie golenie',1.14],['Chwyt kuli',2.52],['Piasek',4.02],['Wspinaczka',5.31],
      ['Rozglądanie',7.23],['Koleina',11.34]]
  },
  molecricket:{
    title:'Turkuć podjadek',label:'Turkuć',latin:'Gryllotalpa gryllotalpa',mass:'Opór gruntu',
    focus:{label:'Łopaty',at:5.86},
    story:'Turkuć wbija w ziemię obie przednie łapy i rozgarnia grunt na boki. Pod korzeniem natrafia na zbitą bryłę. Mocne pchnięcie uwalnia przejście, a z krawędzi korytarza osypują się grudki ziemi.',
    phases:[[0,'Na ziemi'],[.42,'Podejście'],[1.68,'Rozstawienie łap'],[2.09,'Kopanie'],[4.84,'Korzeń'],
      [5.51,'Naparcie'],[6.35,'Przebicie'],[6.66,'Osuwisko'],[7.25,'Drążenie'],[11.56,'Wyjście'],
      [12.87,'Odejście']],
    motions:[['Podejście',.54],['Kopanie',1.72],['Przebicie',5.51],['Wyjście',10.91]],
    moments:[['Czułki',.98],['Zęby łopat',1.89],['Rozgarnianie',3.24],['Ugięcie korzenia',5.17],
      ['Bryła ziemi',6.21],['Ściany tunelu',8.15]]
  }
}

export const tracks={
  earwig:[
    [0,1,0,0,0],[.74,.81,-.19,0,0],[1.45,.64,.141,-.11,.03],[2.28,.535,-.99,.02,0],
    [2.94,.694,-.407,.105,0],[3.36,.645,-.19,.162,.042],[3.94,.815,-.171,.116,0],
    [4.61,.934,-.085,.014,0],[5.49,.91,0,.074,0],[6.88,.831,0,.118,0],
    [8.4,.907,-.076,.038,0],[9.11,.851,-.095,.128,0],[9.67,.616,-.041,.039,.08],
    [10.48,.742,.04,-.051,0],[11.52,.613,.235,.047,.061],[12.8,1,0,0,0]
  ],
  leafcutter:[
    [0,1,0,0,0],[.69,.776,.061,.084,.093],[1.23,.511,-.213,-.171,.507],
    [2.67,.66,-.074,-.173,.392],[3.96,.713,.162,-.083,.419],[5.49,.565,.071,-.335,.493],
    [6.11,.646,.028,.098,.31],[6.68,.896,.076,.114,.238],[7.74,.84,.042,.024,0],
    [8.98,.554,-.094,.504,0],[10.07,.786,.024,.004,0],[11.74,.883,.04,.063,0],[13.4,1,0,0,0]
  ],
  scarab:[
    [0,1,0,0,0],[.73,.912,.071,0,0],[1.49,.526,.862,-.391,.332],
    [2.83,.613,.276,.106,.319],[4.19,.759,-.117,-.114,.01],[5.16,.717,.343,.193,.038],
    [6.25,.735,.138,.451,.08],[6.88,.678,.051,.451,.011],[7.62,.625,.007,.381,0],
    [8.57,.601,-.076,.311,0],[9.33,.717,.113,.336,.02],[10.47,.828,.194,.157,.069],
    [11.58,.714,-.072,-.084,.019],[12.68,.846,.012,.127,.053],[13.8,1,0,0,0]
  ],
  molecricket:[
    [0,1,0,0,0],[.76,.853,.089,0,0],[1.51,.577,.681,-.077,.104],
    [2.28,.596,.448,-.113,.292],[3.77,.664,.537,-.097,.162],[4.71,.686,.179,.046,.048],
    [5.63,.67,.349,.029,.127],[6.38,.627,.363,.026,.13],[7.11,.769,.292,.083,.101],
    [8.641,.673,.445,-.022,.094],[10.23,.743,.213,-.013,.011],[11.74,.683,.361,-.047,.048],
    [12.72,.87,.129,.033,.011],[13.6,1,0,0,0]
  ]
}
