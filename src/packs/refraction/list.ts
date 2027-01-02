import {records as optics} from './optics/list.js'
import {records as cuts} from './cuts/list.js'
import {records as elements} from './elements/list.js'
import {records as matter} from './matter/list.js'

export const records=[...optics,...cuts,...elements,...matter]
export const recordOf=s=>records[s.variant]??records[0]
