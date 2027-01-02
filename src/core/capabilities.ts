// A factory can produce a single effect, a composition or a scene. A capability
// that only some variants implement stays optional on all the other variants.
type KeysOf<T>=T extends unknown?keyof T:never
export type Capabilities<T,All=T>=T extends unknown
  ? T & Partial<Record<Exclude<KeysOf<All>,keyof T>,never>>
  : never
export type VariantValue<T>=Capabilities<T[keyof T]>
export type VariantFactory<F extends (...args:never[])=>unknown>=
  (...args:Parameters<F>)=>Capabilities<ReturnType<F>>
