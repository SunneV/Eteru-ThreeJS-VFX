// What the "?" of each view points at: [text key, selector, heading, icons].
// `icons` lists the unlabeled buttons to name; the names are their tooltips.
const spaces=root=>['spaces',root+' .wsTabs','common.workspaces']
const library=root=>['library',root+' .wsLibrary','common.library',root+' .wsLibrary>button']
const camera=['camera','#hud .cameraBar:not([hidden])','common.camera','#hud .cameraBar>button']
const play=['play','#score','liveTools.playback','#score .shuttle button']

export const guideViews={
  home:[
    ['homeCards','#dialog .workspaceCards','common.workspaces'],
    ['homeLanguage','#dialog .homeLanguages','common.changeLanguage'],
    ['homeLinks','#dialog .homeProfiles','navigation.creatorAndVersion']
  ],
  effects:[
    spaces('#hud'),library('#hud'),
    ['tools','#hud .tools','common.tools'],
    ['output','#hud .actions','common.export','#hud .actions button'],
    ['list','#rail','common.effects','#rail .railHeading button,#rail [aria-selected=true] .railQuickUse'],
    ['build','#hud #studioProBar','guide.buildTitle','#hud #studioProBar button'],
    ['seed','#hud .seedBar','common.seed','#hud .seedBar button'],
    camera,play,
    ['status','#hud .statusBar','guide.statusTitle']
  ],
  creative:[
    spaces('#hud'),library('#hud'),
    ['belt','#creativeToolbelt','creative.tools','#creativeToolbelt button'],
    ['shelf','#creativeShelf','creativeShelf.title'],
    ['inspector','#creativeInspector','creative.inspector','#creativeInspector .crLayerActions button'],
    ['output','#hud .actions','common.export','#hud .actions button'],
    ['modes','#hud #studioProBar','guide.buildTitle','#hud #studioProBar button'],
    camera,
    ['tracks','#score','timeline.tracks']
  ],
  combat:[
    spaces('#combatStudio'),library('#combatStudio'),
    ['fight','#combatStudio .cbTools','common.tools','#combatStudio .cbTools button'],
    ['fightPanel','#combatStudio aside','combat.build','#combatStudio .cbAttack,#combatStudio aside>nav button'],
    ['damage','#combatStudio .cbMeters','combat.damage'],
    ['fightTracks','#score','timeline.tracks','#score .shuttle button']
  ],
  scene:[
    spaces('#hud'),library('#hud'),
    ['looks','#hud .sceneLooks:not(.actorLooks)','common.style','#hud .sceneLooks:not(.actorLooks) button'],
    ['characters','#hud .actorLooks','common.characters'],
    camera,play
  ],
  library:[
    ['groups','#dialog .sections','filters.effectGroups'],
    ['search','#dialog .searchrow','filters.filters','#dialog .searchrow>button'],
    ['card','#dialog .listRow','common.effect']
  ],
  scenes:[
    ['search','#dialog .acTop','scenes.search'],
    ['groups','#dialog .acList','scenes.filter'],
    ['sceneCard','#dialog .scListCard','common.scene','#dialog .scListCard button']
  ],
  survival:[
    spaces('#survivalStudio'),
    ['heroes','#survivalStudio .svTeam','survivalMenu.chooseHero'],
    ['equipment','#survivalStudio .svEquipment','survivalMenu.equipment'],
    ['records','#survivalStudio .svHead','survival.settings'],
    ['start','#survivalStudio .svLaunch','survivalMenu.begin']
  ]
}

export function currentView({modal,survival,combat,creativeMode,scene}:{
  modal?:string,survival?:boolean,combat?:boolean,creativeMode?:boolean,scene?:boolean
}){
  if(modal)return {workspaces:'home',catalog:'library',scenes:'scenes'}[modal]??null
  return survival?'survival':combat?'combat':creativeMode?'creative':scene?'scene':'effects'
}
