import {label} from '../i18n/runtime.js'

// Localize a unit symbol for display and keep its original spacing.
// Documents, exports and calculations always use the canonical symbol.
export const unit=text=>{
  const symbol=text.trim()
  return symbol?text.replace(symbol,()=>label('common',symbol)):text
}
