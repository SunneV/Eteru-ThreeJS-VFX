import * as api from '../src/api/index.js'
import {mistControls} from '../src/combat/mistSettings.js'
import {classes} from '../src/combat/space/classes.js'
import {spaceFields,spaceWeapons,spaceResponses,spaceRange,limits,tactics,entries} from '../src/combat/space/plan.js'
import {wingMotions} from '../src/combat/plan.js'
import {libraryTool} from './library.mjs'
import {ratingsTool} from './ratings.mjs'
import {authorTools} from './author.mjs'
import {renderTools} from './renderTools.mjs'

const refSchema={description:'Effect reference: scene-fx:<scene>/<actor> (scene variant), 4767, "#4767", "fx:4767", "key:<pack>:<slug>" (published) or "draft:<name>", "comp:<name>", "scene:<name>" (workspace drafts).',
  anyOf:[{type:'integer',minimum:1},{type:'string'}]}
const docSchema={type:'object',description:'An eteru-vfx/1 document (see vfx_schema). Use either ref or doc.'}
const settingsSchema={type:'object',description:'Editor settings applied on top of the preset, e.g. {"style":"toon","mood":"none","density":1.3}. See vfx_schema of "settings".'}
const choice=values=>({type:'string',enum:Object.keys(values)})
const spaceChoice=items=>({type:'integer',enum:items.map(item=>item.id),
  description:items.map(item=>item.id+' '+item.short).join(', ')})
const spaceWing={type:'array',maxItems:limits.attackers[1]-1,items:choice(classes),
  description:'Escort classes after the lead ship in formation order.'}
const spaceArms={type:'array',maxItems:limits.attackers[1]-1,items:spaceChoice(spaceWeapons),
  description:'Weapon IDs for the escort ships, one per wing slot. The lead ship uses weaponId or counterWeaponId.'}
export const combatSchema={type:'object',additionalProperties:false,
  description:'Use type space for opposing fleets. Pick lead ships with attacker and defender, then leftWing and rightWing for escorts. Choose returnFire, salvos, tactic and an entry effect. Use belt to dodge asteroids, raid for a fighter swarm against one dreadnought, pincer for a diving attack from above and below, or eclipse for a carrier and a dreadnought exchanging fire. For duels use a single ship per side. Camera side holds the wide shot. Cinema follows the attack.',
  properties:{
  attacker:choice(classes),defender:choice(classes),leftWing:spaceWing,rightWing:spaceWing,
  leftArms:spaceArms,rightArms:spaceArms,returnFire:{type:'boolean'},
  counterWeaponId:spaceChoice(spaceWeapons),counterFieldId:spaceChoice(spaceFields),
  entry:{type:'string',enum:entries},tactic:{type:'string',enum:tactics},
  ...Object.fromEntries(Object.entries(limits).map(([key,[minimum,maximum]])=>[key,{type:'integer',minimum,maximum}])),
  veil:{type:'integer',minimum:0,maximum:100,description:'How well the shields hide between hits. 100, the default, leaves a breath of light until a shot wakes the whole field. 0 keeps them in view.'},
  spread:{type:'integer',minimum:0,maximum:100,description:'Space salvo dispersion as a percentage of the shield. Use 0 for a concentrated strike or 100 for maximum separation.'},
  weaponId:spaceChoice(spaceWeapons),fieldId:spaceChoice(spaceFields),compact:{type:'boolean'},
  response:{type:'string',enum:spaceResponses,description:'The shield absorbs the shot, recovers after impact, breaks to let the shot hit the hull, or assembles and disperses.'},
  wingMotion:choice(wingMotions),
  wingPitch:{type:'integer',minimum:0,maximum:60},
  type:choice({...api.attacks,space:true}),variant:choice(Object.assign({},...Object.values(api.variants))),power:choice(api.powers),behavior:choice(api.behaviors),brainSeed:{type:'integer',minimum:0,maximum:2147483647},motion:choice(api.movements),wave:choice(api.waves),
  durability:choice({hits:1,hp:1}),wardHp:{type:'integer',minimum:50,maximum:1500},
  shell:choice({hex:1,glass:1,prism:1,tide:1}),barrierId:{type:'integer',minimum:0,maximum:999999},
  fractureMs:{type:'integer',minimum:350,maximum:3000},
  ...Object.fromEntries(Object.entries(mistControls).map(([key,{min,max}])=>[key,{type:'integer',minimum:min,maximum:max}])),
  mist:{type:'boolean'},camera:choice({cinema:1,side:1}),protector:{type:'integer',minimum:0,maximum:api.maxOpponents},fortitude:{type:'integer',minimum:1,maximum:40},
  distance:{type:'integer',minimum:api.arenaRange.min,maximum:Math.max(api.arenaRange.max,spaceRange.max),description:'Initial formation distance in metres. Space Combat uses '+spaceRange.min+' to '+spaceRange.max+'.'},
  enemies:{type:'integer',minimum:1,maximum:api.maxOpponents},count:{type:'integer',minimum:1,maximum:6},
  shots:{type:'integer',minimum:1,maximum:api.maxShots},aim:choice(api.patterns),focus:{type:'integer',minimum:0,maximum:api.maxOpponents-1},
  defenses:{type:'array',items:choice(api.reactions),maxItems:api.maxOpponents},impact:choice(api.impacts),
  force:{type:'integer',minimum:30,maximum:180},skin:choice(api.elements),seed:{type:'integer',minimum:0,maximum:2147483647},
  colors:{type:'array',items:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},maxItems:6}
}}
const actionOptions={
  weapon:choice(api.EQUIPMENT_LABELS),distance:{type:'number',minimum:4,maximum:24,default:api.DEFAULT_DISTANCE},
  scenario:choice({auto:'Auto',...api.SCENARIOS})
}
const filtersSchema={type:'object',additionalProperties:false,description:'All optional and case-insensitive.',properties:{
  weapon:actionOptions.weapon,...Object.fromEntries(Object.entries(api.CONTEXT_FILTERS).map(([k,v])=>[k,choice(v)])),
  action:{type:'string',enum:Object.keys(api.ACTION_LABELS),description:'How this effect is used in combat or in the world.'},
  kind:{type:'string',description:'Renderer kind, e.g. "kiln", "babylon", "volley" (vfx_schema of "kinds" lists them).'},
  type:{type:'string',description:'Effect type: '+'projectile volley beam slash explosion barrier aura buff heal portal rift seal trail footstep weather wind water-flow splash fire smoke lightning growth crystal debris ground-mark environment …'},
  role:{type:'string',enum:['attack','defense','support','movement','environment','ambient','feedback']},
  element:{type:'string',description:'Fire, Water, Ice, Lightning, Earth, Wind, Light, Shadow, Arcane, Nature, …'},
  scale:{type:'string',enum:['small','medium','epic']},playback:{type:'string',enum:['once','loop','still']},
  level:{type:'string',enum:['effect','composition']},collection:{type:'string',description:'Series, e.g. "Astral Arsenal".'},
  family:{type:'string',description:'List every variant of one family (from a search result).'},
  theme:{type:'string',enum:['blades','sieges','arcane','elements','shadows','heroes']},
  technique:{type:'string',enum:['defense','ranged','cuts','beams','impact','portals','seals','aura','flow','motion','heat','growth','other']},
  cue:{type:'string',enum:['any','multi','impact','cut','wave','quake','blast','splash'],description:'Has a timed contact of this type.'}}}
const layerSchema={type:'object',description:'One layer. Give use (a reference), kind (a renderer kind; mod kinds become stacked mod layers) or effect (an inline effect document).',
  properties:{as:{type:'string',description:'Layer name (letters, digits, - and _); defaults from the kind or reference.'},
    use:refSchema,kind:{type:'string'},params:{type:'object',description:'Renderer params for an inline kind layer.'},
    effect:{type:'object'},at:{type:'array',items:{type:'number'},description:'[a, b] fractions of the parent duration.'},
    with:{type:'object',description:'Child inputs, e.g. {"palette":"$palette"}.'},transform:{type:'object'},anchor:{type:'string'},
    colorRole:{type:'string'},beatAnchor:{type:'string'},array:{type:'object'},motion:{type:'object'},envelope:{type:'object'},
    speed:{type:'number'},mod:{type:'boolean',description:'Force (true) or prevent (false) a stacked mod layer.'}}}
const target={type:'string',enum:Object.keys(api.targets)}

export const tools=[
  {name:'vfx_search',title:'Search effects',annotations:{readOnlyHint:true,openWorldHint:false},
    description:`Find effects in the published catalog (${api.catalogSize()} presets) or in workspace drafts. Use scope attacks for Fantasy Combat or fleets for Space Combat. Both return combat configurations accepted by vfx_preview and vfx_video. Search for a ship class, a tactic or a weapon in fleets. Use scope scene-effects for timed scene variants. Search names, descriptions, elements and series or filter by type, kind, family and element. Returns one result per variant family unless filters.family is set. Entries include ref, name, kind, type, element, duration and palette.`,
    inputSchema:{type:'object',additionalProperties:false,properties:{
      query:{type:'string',description:'Words, e.g. "fire orb", or "#4767" for one ID.'},filters:filtersSchema,
      scope:{type:'string',enum:['catalog','drafts','all','scene-effects','attacks','fleets'],default:'catalog'},
      limit:{type:'integer',minimum:1,maximum:100,default:20},cursor:{type:'string',description:'"next" from the previous page.'}}}},
  {name:'vfx_get',title:'Get an effect document',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Fetch an eteru-vfx/1 document: header (name, palette, duration, taxonomy), the renderer kind and params (effect) or layers (composition). resolve=true inlines references and adds derived phases and contact events. settings=true also returns the full editor state used for exports.',
    inputSchema:{type:'object',additionalProperties:false,required:['ref'],properties:{ref:refSchema,
      ...actionOptions,
      actor:{type:'string',enum:Object.keys(api.PREVIEW_MODES),default:'auto',description:'Preview choreography for a published preset.'},
      resolve:{type:'boolean',default:false},settings:{type:'boolean',default:false}}}},
  {name:'vfx_schema',title:'Document and parameter schema',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'JSON Schema of documents ("document", "effect", "composition", "scene"), of the editor "settings", the list of renderer "kinds", or the params of one kind (e.g. "babylon") with types, enums and ranges. x-range tells where a range comes from: editor (enforced), observed (from presets) or unknown.',
    inputSchema:{type:'object',additionalProperties:false,properties:{of:{type:'string',default:'document'}}}},
  {name:'vfx_validate',title:'Validate a document',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Check a document against the schema, the params of its renderer kinds and its references, then try to resolve it. Reports errors with JSON Pointer paths, lint warnings, and whether it can be played and exported now.',
    inputSchema:{type:'object',additionalProperties:false,properties:{ref:refSchema,doc:docSchema}}},
  {name:'vfx_edit',title:'Edit a document',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Apply a patch and validate the result. patch is an RFC 7396 merge patch object, e.g. {"palette":["#1b0b3a","#ff5a1f","#fff2b0"]} or {"render":{"params":{"size":1.3}}}, or an RFC 6902 array, e.g. [{"op":"replace","path":"/layers/0/effect/render/params/size","value":1.3}]. Editing a published effect makes a draft (no id, origin "fx:<id>"). save_as stores the result as draft:<name>; editing draft:<name> saves back to it.',
    inputSchema:{type:'object',additionalProperties:false,required:['patch'],properties:{ref:refSchema,doc:docSchema,
      revision:{type:'string',description:'For ref "editor:active", pass the revision from vfx_editor to propose a change for review without modifying the browser project.'},
      patch:{anyOf:[{type:'object'},{type:'array',items:{type:'object'}}]},save_as:{type:'string'}}}},
  {name:'vfx_editor',title:'Read shared editor project',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Read the project shared in local Live, selected layer, playhead, revision and Auto apply status (allowHandles). Use this revision with editor:active and read back the result.',
    inputSchema:{type:'object',additionalProperties:false,properties:{}}},
  {name:'vfx_compose',title:'Compose effects',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Build a composition (layers of components) or a scene (actors + links + outcome) from references, native blk-* blocks, actors and inputs, validate and resolve it, save it as draft:<name> and send a proposal to Live for review.',
    inputSchema:{type:'object',additionalProperties:false,required:['name'],properties:{
      level:{type:'string',enum:['composition','scene'],default:'composition'},name:{type:'string'},description:{type:'string'},
      duration:{type:'number'},loop:{type:'boolean'},colorDirector:{type:'object'},beats:{type:'array',items:{type:'object'}},
      timeWarp:{type:'array',items:{type:'object'}},postFx:{type:'array',items:{type:'object'}},
      palette:{type:'array',items:{type:'string'},description:'Three "#rrggbb" colours; default from the first layer.'},
      layers:{type:'array',items:layerSchema},actors:{type:'array',items:{type:'object'},description:'Scene actors {as, use, position, spawn, with, at}.'},
      links:{type:'array',items:{type:'object'},description:'Scene links {on:"<actor>.<event>", do:"<actor>.<action>", with}.'},
      outcome:{type:'object'},camera:{type:'object'},inputs:{type:'object'},anchors:{type:'object'},
      save_as:{type:'string',description:'Draft name; defaults to the name.'}}}},
  {name:'vfx_preview',title:'Preview frames',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Use combat for a fantasy attack or a space duel with a force field and ship weapons, or give ref or doc. Render a few frames of an effect with the editor renderer in a headless browser and return one PNG strip. First call starts the browser (a few seconds).',
    inputSchema:{type:'object',additionalProperties:false,properties:{ref:refSchema,doc:docSchema,settings:settingsSchema,
      ...actionOptions,combat:combatSchema,
      actor:{type:'string',enum:Object.keys(api.PREVIEW_MODES),default:'off',description:'Choose auto to use the same action as the studio.'},
      frames:{type:'integer',minimum:1,maximum:8,default:4},size:{type:'integer',minimum:96,maximum:512,default:256},
      times:{type:'array',items:{type:'number',minimum:0},minItems:1,maxItems:8,description:'Seconds from the start. Combat times must fit the take. Defaults to evenly spaced frames.'},
      transparent:{type:'boolean',default:false}}}},
  {name:'vfx_export',title:'Export an effect',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Export to any target (vfx_engines lists them): threejs-module, json-project, index-js, bevy (0.20 WESL), bevy-018 (WGSL), godot, unity, unreal, all-engines, roblox (.rbxmx + Luau, options.robloxMode "2d" or "3d"), png, png-alpha, spritesheet, gif, atelier-bevy. Flipbook targets bake a flipbook atlas with the editor renderer and write the ZIP plus its unpacked files. Writes into the workspace and returns file paths and a summary; small text files are also returned inline.',
    inputSchema:{type:'object',additionalProperties:false,required:['target'],properties:{ref:refSchema,doc:docSchema,target,
      settings:settingsSchema,options:{type:'object',description:'Target options from vfx_engines, e.g. {"size":256,"columns":8,"loop":true} for engines, {"robloxMode":"3d"} for a Roblox mesh, {"width":480,"fps":15} for gif, {"time":2.5} for png.'},
      folder:{type:'string',description:'Export folder name in the workspace; default <name>-<target>.'},
      inline:{type:'boolean',default:true,description:'Return small text files inline.'}}}},
  {name:'vfx_engines',title:'Export targets',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'List export targets with engine versions, shader languages, output files and options.',
    inputSchema:{type:'object',additionalProperties:false,properties:{}}},
  {name:'vfx_capabilities',title:'Studio & runtime capabilities',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'List native blocks, actor sockets, equipment, action filters, scenarios, motion clips, stages, export targets and live sync status.',
    inputSchema:{type:'object',additionalProperties:false,properties:{}}},
  {name:'vfx_storyboard_render',title:'Render labeled storyboard',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Render a labeled horizontal or grid multi-timestamp PNG storyboard of any preset, composition, or scene using the editor renderer.',
    inputSchema:{type:'object',additionalProperties:false,properties:{
      ref:refSchema,doc:docSchema,settings:settingsSchema,
      frames:{type:'integer',minimum:1,maximum:16,default:6},
      columns:{type:'integer',minimum:1,maximum:8,description:'Grid columns (default horizontal strip up to 6, or 4 for larger grids).'},
      size:{type:'integer',minimum:96,maximum:512,default:256},
      times:{type:'array',items:{type:'number',minimum:0},maxItems:16,description:'Timestamps in seconds (or 0..1 when normalized=true).'},
      normalized:{type:'boolean',default:false,description:'Interpret times as normalized 0..1 fractions of duration.'},
      labels:{type:'boolean',default:true,description:'Draw crisp timestamp labels onto each tile.'},
      transparent:{type:'boolean',default:false}}}},
  libraryTool,ratingsTool,...authorTools,...renderTools(combatSchema),
  {name:'vfx_playback',title:'Control the shared playhead',
    description:'Play, pause, restart or seek the current shared Creative timeline in seconds. Requires Auto apply, a current revision and a local editor.',
    annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    inputSchema:{type:'object',additionalProperties:false,required:['revision','action'],properties:{
      revision:{type:'string'},action:{enum:['play','pause','restart','seek']},time:{type:'number',minimum:0}
    }}}
]
