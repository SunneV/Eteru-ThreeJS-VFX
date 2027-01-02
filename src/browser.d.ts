// Optional browser APIs are probed by the runtime. Hosts do not need to
// provide them for the editor and its tests to run.
interface Navigator {
  readonly deviceMemory?:number
  readonly connection?:{readonly saveData?:boolean}
  readonly standalone?:boolean
}
interface ScreenOrientation {
  lock?(mode:'portrait'|'landscape'):Promise<void>
}
interface Document {
  readonly prerendering?:boolean
}
